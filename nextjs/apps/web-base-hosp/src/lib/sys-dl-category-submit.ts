/**
 * dot-2480 review vòng 61 slice 1 (SysAgriInsuranceChargeCategory
 * A443 Index/A444 Form + SysMedicalRecordChargeCategory A462
 * Index/A463 Form, Views gốc thật cả hai họ; Details A445/A464
 * route kế thừa chờ user ký, không đụng): Form gốc Tổ chức*
 * (OrganizeId select cây tổ chức) + Tên* (dlmc) + Mã* (dlCode)
 * + Mã đầu chữ* (py, keyup dlmc tự suy toShouPin) + riêng Agri
 * Cờ ngoại trú/nội trú* (mzzybz select 0 Chung/1 Ngoại trú/2
 * Nội trú) + Thứ tự (px text) + Trạng thái zt checkbox Hiệu
 * lực mặc định tích; Index chỉ Tạo mới/Sửa, tìm Tên/Mã/Mã đầu
 * chữ. Controller gốc ép zt "true"->"1" còn lại "0", không kiểm
 * required. HOSP.API *_SubmitForm (BaseController.Settlement.cs)
 * KeyInt(keyValue/id) + Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + RequireMedicalOrg + ForceIdentity (OrganizeId
 * từ envelope phiên; sanitize BFF bỏ OrganizeId client khai nên
 * select Tổ chức gốc được thay bằng org phiên — residual),
 * KHÔNG Require trường nào; repo chỉ chặn trùng dlCode trong
 * cùng OrganizeId (null/rỗng không khớp equality nên lọt) —
 * gọi thẳng /api/base tạo xt_nbsfdl/xt_basfdl Tên/Mã/Mã đầu chữ
 * null, mzzybz lạ hiển thị Nội trú lặng lẽ (formatter Index gốc
 * else), sửa explicit rỗng xóa cũ, px/zt lệch dạng lọt Ent/
 * ApplyFlag thành "0" lặng lẽ, keyValue<=0 rơi nhánh tạo mới
 * của repo nhưng ApplyFlag/ForceIdentity coi là sửa. UI Next
 * required nhưng gọi thẳng bỏ qua UI được. BFF ép đúng form gốc
 * phía server (tiền lệ dot-2427..2472): tạo mới Tên/Mã/Mã đầu
 * chữ (+ mzzybz 0/1/2 với Agri) bắt buộc, sửa vắng mặt giữ
 * overlay cũ, explicit rỗng/lệch dạng 400; px nếu có số nguyên
 * int32 (rỗng = vắng mặt); zt nếu có 1/0/true/false/on/off/
 * bool (rỗng = vắng mặt). Khóa sửa keyValue/id (KeyInt ưu tiên
 * keyValue, ExtraToken không phân biệt hoa/thường nên quét cả
 * khóa khác case; hai khóa lệch nhau = mơ hồ, chặn), phải số
 * nguyên dương int32, entity.dlId nếu có phải khớp khóa sửa và
 * không được có khi tạo mới (UI sửa gửi dlId = editingId).
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft,
 * chuỗi trim tại chỗ. Hàm sửa payload đã sanitize và trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
 * dot-2736 review134 X-22: dlCode/py mã rác (whitespace nội bộ/
 * phẩy/ẩn/bidi/fullwidth/hỏng) fail-closed isBadKeyText (tier1
 * py khai 'text' nên lọt); dlmc tên có khoảng trắng giữ nguyên.
 */
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'dlmc', label: 'Tên', key: false },
  { name: 'dlcode', label: 'Mã', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const MZZYBZ_VALUES = new Set(['0', '1', '2']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Số nguyên dương int32 từ chuỗi số/số JSON như KeyInt gốc, else null. */
function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

function validateDlCategorySubmit(
  payload: Record<string, unknown>,
  recordLabel: string,
  withMzzybz: boolean,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return `Bản ghi ${recordLabel} không hợp lệ`;
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return `Bản ghi ${recordLabel} không hợp lệ`;
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'dlid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    entity[key] = parsed;
  }

  for (const field of REQUIRED_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }

  if (withMzzybz) {
    const keys = matchingKeys(entity, 'mzzybz');
    if (keys.length === 0) {
      if (!isEdit) return 'Vui lòng nhập Cờ ngoại trú/nội trú';
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || !MZZYBZ_VALUES.has(value.trim())) {
        return 'Trường Cờ ngoại trú/nội trú không hợp lệ';
      }
      entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const px =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(px) || px < -2147483648 || px > 2147483647) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    entity[key] = px;
  }

  for (const key of matchingKeys(entity, 'zt')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const valid =
      typeof value === 'boolean' ||
      value === 1 ||
      value === 0 ||
      (typeof value === 'string' &&
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}

export function validateSysAgriInsuranceChargeCategorySubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateDlCategorySubmit(payload, 'phân loại BH nông nghiệp', true);
}

export function validateSysMedicalRecordChargeCategorySubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateDlCategorySubmit(payload, 'phân loại phí bệnh án', false);
}
