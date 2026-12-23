/**
 * dot-2429 review vòng 29 (PharmacyWindow cửa sổ phát thuốc):
 * PharmacyWindow/Form.cshtml gốc bắt buộc Tên (yfckmc) + Mã
 * (yfckCode); px Thứ tự text, zt checkbox Hiệu lực mặc định tích.
 * Controller gốc submitForm chỉ kiểm OrganizeId/cơ sở y tế rồi ép
 * zt "true"->1 còn lại 0 lặng lẽ; HOSP.API
 * PharmacyWindow_SubmitForm chỉ RequireMedicalOrg(Org(r)) +
 * ForceIdentity + ApplyFlag zt, Ent overlay entity cũ khi sửa —
 * không Require trường nào, repo chỉ chặn trùng yfckCode cùng org
 * (mã null/rỗng không khớp equality). UI Next required Tên/Mã
 * nhưng gọi thẳng /api/base bỏ qua UI tạo được xt_yfck mồ côi
 * (tên/mã null), sửa explicit rỗng xóa tên/mã cũ, zt lạ thành 0
 * lặng lẽ (tắt hiệu lực mà người gọi không biết). BFF ép đúng
 * form gốc phía server (tiền lệ dot-2427/2428): tạo mới Tên/Mã
 * bắt buộc, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng
 * bị chặn; px nếu có số nguyên int32; zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ.
 * Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null
 * khi hợp lệ.
 */
const TEXT_FIELDS = [
  { name: 'yfckmc', label: 'Tên' },
  { name: 'yfckcode', label: 'Mã' },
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

export function validatePharmacyWindowSubmit(
  payload: Record<string, unknown>,
): string | null {
  const keyValue = payload.keyValue;
  if (
    keyValue !== undefined &&
    typeof keyValue !== 'string' &&
    !(typeof keyValue === 'number' && Number.isFinite(keyValue))
  ) {
    return 'Bản ghi cửa sổ phát thuốc không hợp lệ';
  }
  const isEdit =
    (typeof keyValue === 'string' && keyValue.trim() !== '') ||
    typeof keyValue === 'number';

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
