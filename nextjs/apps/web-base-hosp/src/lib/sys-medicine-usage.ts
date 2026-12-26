/**
 * dot-2434 review vòng 33 (SysMedicineUsage Cách dùng thuốc,
 * A313 Form/A316 Index PARTIAL + A317 SubmitForm; residual
 * review31/verify406): Areas PharmacyDrugStorage/Views/
 * SysMedicineUsage/Form.cshtml gốc bắt buộc Tên* (yfmc) + Mã*
 * (yfCode) + Mã đầu chữ* (py) + Loại thuốc* (yplx select
 * 1 Thuốc Tây/2 Thuốc Đông y); zt checkbox Hiệu lực mặc định
 * tích, không có px trên form. Controller gốc chỉ ép zt
 * "true"->"1" còn lại "0" lặng lẽ; HOSP.API
 * SysMedicineUsage_SubmitForm lấy khóa KeyInt(r,"yfId","keyValue")
 * (PInt ném lỗi khi lệch dạng), Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity — nhưng không Require
 * yfmc/yfCode/py/yplx; repo chỉ chặn trùng yfCode (mã null/rỗng
 * không khớp equality nên lọt). UI Next required đủ 4 trường
 * nhưng gọi thẳng /api/base bỏ qua UI tạo được xt_ypyf mồ côi
 * (tên/mã/py/loại null), sửa explicit rỗng xóa tên/mã cũ, yplx
 * lạ ghi thẳng, zt lạ thành "0" lặng lẽ. BFF ép đúng form gốc
 * phía server (tiền lệ dot-2427/28/29/2433): tạo mới 4 trường
 * bắt buộc + yplx chỉ 1/2, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; khóa sửa yfId/keyValue phải
 * số nguyên dương (repo chỉ sửa khi yfId>0, rỗng = tạo mới);
 * px nếu có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity
 * khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại
 * chỗ, yplx số 1/2 ép chuỗi như select gốc. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 *
 * dot-2489 review vòng 64 slice 1 (A313/A316): khóa sửa quét cả
 * khóa khác hoa/thường như ExtraToken của KeyInt gốc (trước chỉ
 * đúng hoa/thường nên {YFID:5,entity:{}} bị coi tạo mới ở BFF
 * nhưng API sửa overlay bản ghi 5 thay vì tạo mới), yfId/keyValue
 * lệch nhau = mơ hồ chặn, entity.yfId phải khớp khóa sửa và
 * không được có khi tạo mới (tiền lệ dot-2481); GetFormJson/
 * DeleteForm thiếu/lệch khóa chặn 400 thay vì null giả/xóa 0
 * dòng, GetGridJson keyword lệch dạng chặn thay vì chuỗi tìm rác.
 */
// dot-2742 review135 X-22: yfCode/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); yfmc tên có
// khoảng trắng và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'yfmc', label: 'Tên', key: false },
  { name: 'yfcode', label: 'Mã', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

/** Khóa yfId/keyValue mọi case: null = vắng (tạo mới), undefined = lệch. */
function editKeyOf(
  payload: Record<string, unknown>,
): number | null | undefined {
  let found: number | null = null;
  for (const keyName of ['yfid', 'keyvalue'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) return undefined;
      if (typeof value === 'string') payload[key] = value.trim();
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
    }
  }
  return found;
}

export function validateSysMedicineUsageRead(
  payload: Record<string, unknown>,
): string | null {
  const key = editKeyOf(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi cách dùng thuốc không hợp lệ';
  }
  return null;
}

export function validateSysMedicineUsageGrid(
  payload: Record<string, unknown>,
): string | null {
  for (const keyName of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      payload[key] = value.trim();
    }
  }
  return null;
}

export function validateSysMedicineUsageSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi cách dùng thuốc không hợp lệ';
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'yfid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi cách dùng thuốc không hợp lệ';
    }
    entity[key] = parsed;
  }

  for (const field of TEXT_FIELDS) {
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

  const yplxKeys = matchingKeys(entity, 'yplx');
  if (yplxKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Loại thuốc';
  }
  for (const key of yplxKeys) {
    const value = entity[key];
    const normalized =
      value === 1 || value === 2
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (normalized !== '1' && normalized !== '2') {
      return 'Vui lòng chọn Loại thuốc';
    }
    entity[key] = normalized;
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
