/**
 * dot-2452 review vòng 52 (SysWardRoom A494 Index/A495 Form,
 * Views/SysWardRoom gốc): Form Tổ chức* (OrganizeId select cây
 * tổ chức), Khu bệnh* (bqCode select SysWardBed/
 * GetWardBindSelect theo tổ chức), Số phòng* (bfNo), Mã phòng*
 * (bfCode, focus tạo mới tự sinh qua HOME/GetNewFieldUniqueValue
 * — nhóm blocked, chưa mở nên nhập tay như hiện tại), Khoa
 * (ksCode select Department/GetTreeSelectJson
 * treeidFieldName=Code), Ghi chú (bz), Thứ tự (px text), Trạng
 * thái zt checkbox Hiệu lực mặc định tích; Index tìm Số phòng/
 * Mã phòng/Mã khu bệnh, Tạo mới/Sửa (không Xóa), cột Số phòng/
 * Mã phòng/Khu bệnh (bqmc)/Khoa (ksmc)/Ghi chú/Hiệu lực/audit/
 * Thứ tự. Controller gốc chỉ ép zt "true"->"1" còn lại "0" lặng
 * lẽ, không kiểm required. HOSP.API SysWardRoom_SubmitForm
 * (BaseController.Settlement.cs) KeyInt(keyValue/id) + Ent
 * overlay entity cũ khi sửa + ApplyFlag zt + ForceIdentity
 * (OrganizeId từ envelope phiên; sanitize BFF bỏ OrganizeId
 * client khai nên select Tổ chức gốc được thay bằng org phiên —
 * residual đã ghi), KHÔNG Require trường nào; SysWardRoomRepo
 * chỉ chặn trùng bfCode trong cùng OrganizeId (null/rỗng không
 * khớp equality nên lọt), tạo mới Insert thẳng (bqCode/bfNo/
 * bfCode null lọt xt_bf, phòng mất khu/số/mã tra cứu), sửa
 * Update toàn entity (explicit rỗng xóa Khu bệnh/Số phòng/Mã
 * phòng cũ, ksCode/bz/px/zt lệch dạng lọt Ent/ApplyFlag thành
 * "0" lặng lẽ, keyValue<=0 rơi nhánh tạo mới của repo nhưng
 * ApplyFlag/ForceIdentity coi là sửa). UI Next required Khu
 * bệnh/Số phòng/Mã phòng nhưng gọi thẳng bỏ qua UI được.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427..2451):
 * tạo mới Khu bệnh + Số phòng + Mã phòng bắt buộc, sửa vắng mặt
 * giữ overlay cũ, explicit rỗng/lệch dạng 400; ksCode/bz nếu có
 * phải chuỗi (rỗng = xóa chủ đích như form gốc); px nếu có số
 * nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (KeyInt ưu tiên keyValue, ExtraToken không phân
 * biệt hoa/thường nên quét cả khóa khác case; hai khóa lệch
 * nhau = mơ hồ, chặn), phải số nguyên dương int32 (chuỗi số
 * hoặc số JSON như PInt gốc), entity.bfId nếu có phải khớp
 * khóa sửa và không được có khi tạo mới (UI sửa gửi bfId =
 * editingId). Khóa entity khác hoa/thường vẫn nhận như Ent/
 * Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize
 * và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
// dot-2861 review154 X-22/X-23: bqCode/bfCode/ksCode là mã
// FK/duy nhất (select khu/khoa thật, bfCode duy nhất theo
// OrganizeId ở repo gốc) nên key-check isBadKeyText như họ
// Ward bqcode dot-2728; bfNo Số phòng + bz Ghi chú là text
// hiển thị giữ khoảng trắng, ksCode rỗng = xóa chủ đích.
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'bqcode', label: 'Khu bệnh', key: true },
  { name: 'bfno', label: 'Số phòng', key: false },
  { name: 'bfcode', label: 'Mã phòng', key: true },
] as const;

const OPTIONAL_STRING_FIELDS = [
  { name: 'kscode', label: 'Khoa', key: true },
  { name: 'bz', label: 'Ghi chú', key: false },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Số nguyên dương int32 từ chuỗi số/số JSON như PInt gốc, else null. */
function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

export function validateSysWardRoomSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return 'Bản ghi phòng bệnh không hợp lệ';
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi phòng bệnh không hợp lệ';
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Khu bệnh';
  }

  for (const key of matchingKeys(entity, 'bfid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi phòng bệnh không hợp lệ';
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
      if (
        typeof value !== 'string' ||
        value.trim() === '' ||
        (field.key && isBadKeyText(value.trim()))
      ) {
        return `Vui lòng nhập ${field.label}`;
      }
      entity[key] = value.trim();
    }
  }

  for (const field of OPTIONAL_STRING_FIELDS) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (
        typeof value !== 'string' ||
        (field.key && value.trim() !== '' && isBadKeyText(value.trim()))
      ) {
        return `Trường ${field.label} không hợp lệ`;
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
