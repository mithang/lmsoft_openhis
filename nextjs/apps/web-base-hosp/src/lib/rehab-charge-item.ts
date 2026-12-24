/**
 * dot-2463 review vòng 55 slice 3 (RehabChargeItem hạng mục phí
 * phục hồi, A174 Form PARTIAL + A178 SubmitForm):
 * RehabChargeItem/Form.cshtml gốc bắt buộc Tổ chức (OrganizeId
 * select cây con) + Tên (Name) + Mã (Code) + Mã đầu chữ (py) +
 * Phương thức tính phí (CollectionMethod select enum
 * EnumCollectionMethod Service=1 Số lần dịch vụ / Time=2 Thời
 * lượng — Index gốc formatter 0=Thời lượng là lệch enum, form
 * gửi 1/2) + Phân loại (sfflCode select GetsfflBindSelect);
 * px Thứ tự text, zt checkbox Hiệu lực mặc định tích.
 * Controller gốc SubmitForm chỉ ép zt "true"->1 còn lại 0 lặng
 * lẽ; HOSP.API RehabChargeItem_SubmitForm lấy khóa
 * Key(r,"sfxmId","keyValue"), Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity(entity, Org(r)) — OrganizeId do
 * envelope phiên ép nên client không khai được (sanitize bỏ),
 * nhưng không Require trường nào, repo chỉ chặn trùng Code
 * (mã null/rỗng không khớp equality). UI Next required đủ nhưng
 * gọi thẳng /api/base bỏ qua UI tạo được kf_sfxm mồ côi
 * (tên/mã/py/phân loại null, CollectionMethod 0), sửa explicit
 * rỗng xóa tên/mã/phân loại cũ, CollectionMethod lạ ghi thẳng,
 * zt lạ thành 0 lặng lẽ. BFF ép đúng form gốc phía server
 * (tiền lệ dot-2433 RehabChargeClassification): tạo mới 4 text
 * + CollectionMethod 1/2 bắt buộc, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; px nếu có số nguyên int32;
 * zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt).
 * Khóa sửa nhận cả sfxmId lẫn keyValue như Key gốc, lệch dạng
 * bị chặn. Khóa entity khác hoa/thường vẫn nhận như
 * Ent/Newtonsoft, chuỗi trim tại chỗ, CollectionMethod số 1/2
 * ép chuỗi như select gốc. Hàm sửa payload đã sanitize và trả
 * lỗi tiếng Việt hoặc null khi hợp lệ.
 */
const TEXT_FIELDS = [
  { name: 'name', label: 'Tên' },
  { name: 'code', label: 'Mã' },
  { name: 'py', label: 'Mã đầu chữ' },
  { name: 'sfflcode', label: 'Phân loại' },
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

export function validateRehabChargeItemSubmit(
  payload: Record<string, unknown>,
): string | null {
  let isEdit = false;
  for (const keyName of ['sfxmId', 'keyValue'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (
      typeof value !== 'string' &&
      !(typeof value === 'number' && Number.isFinite(value))
    ) {
      return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
    }
    if (typeof value === 'number' || value.trim() !== '') isEdit = true;
  }

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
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
      entity[key] = value.trim();
    }
  }

  const cmKeys = matchingKeys(entity, 'collectionmethod');
  if (cmKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Phương thức tính phí';
  }
  for (const key of cmKeys) {
    const value = entity[key];
    const cm =
      typeof value === 'number'
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (cm !== '1' && cm !== '2') {
      return 'Vui lòng chọn Phương thức tính phí';
    }
    entity[key] = cm;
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
