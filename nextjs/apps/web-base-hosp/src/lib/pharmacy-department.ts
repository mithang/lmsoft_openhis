/**
 * dot-2428 review vòng 28 (Tier A Khoa dược A408/A409/A131):
 * PharmacyDepartment/Form.cshtml gốc bắt buộc Tên (yfbmmc) + Mã
 * (yfbmCode) + Mã khoa tương ứng (ksCode) + Cấp khoa dược (yjbmjb
 * select 1/2) + Cờ ngoại trú/nội trú (mzzybz select 0/1/2/3) + Mã
 * đầu chữ (py); ynwbz/fybz/zt checkbox mặc định tích, px thứ tự.
 * Controller gốc submitForm chỉ kiểm OrganizeId/cơ sở y tế rồi ép
 * 3 cờ "true"->1 còn lại 0 lặng lẽ; HOSP.API
 * PharmacyDepartment_SubmitForm chỉ RequireMedicalOrg(Org(r)) +
 * ForceIdentity + ApplyFlag, Ent overlay entity cũ khi sửa — không
 * Require trường nào (yjbmjb là byte không nullable nên thiếu = 0
 * ngoài select gốc). UI Next required đủ 6 trường nhưng gọi thẳng
 * /api/base bỏ qua UI tạo được xt_yfbm mồ côi (tên/mã null, cấp 0,
 * mzzybz null), sửa explicit rỗng xóa tên/mã cũ, enum lạ lưu
 * nguyên, cờ lạ thành 0 lặng lẽ (tắt phát thuốc/trong viện/hiệu
 * lực mà người gọi không biết). BFF ép đúng form gốc phía server
 * (tiền lệ dot-2427 OpenMedicine): tạo mới 6 trường bắt buộc, sửa
 * vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng/enum ngoài
 * select bị chặn; px nếu có số nguyên int32; cờ nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ,
 * enum số nguyên hóa chuỗi như UI select gửi. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
const TEXT_FIELDS = [
  { name: 'yfbmmc', label: 'Tên khoa dược' },
  { name: 'yfbmcode', label: 'Mã khoa dược' },
  { name: 'kscode', label: 'Mã khoa' },
  { name: 'py', label: 'Mã đầu chữ' },
] as const;

const ENUM_FIELDS = [
  { name: 'yjbmjb', label: 'Cấp khoa dược', values: new Set(['1', '2']) },
  {
    name: 'mzzybz',
    label: 'Cờ ngoại trú/nội trú',
    values: new Set(['0', '1', '2', '3']),
  },
] as const;

const FLAG_FIELDS = [
  { name: 'zt', label: 'Trạng thái Hiệu lực' },
  { name: 'fybz', label: 'Cờ phát thuốc' },
  { name: 'ynwbz', label: 'Cờ trong/ngoài viện' },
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

export function validatePharmacyDepartmentSubmit(
  payload: Record<string, unknown>,
): string | null {
  const keyValue = payload.keyValue;
  if (
    keyValue !== undefined &&
    typeof keyValue !== 'string' &&
    !(typeof keyValue === 'number' && Number.isFinite(keyValue))
  ) {
    return 'Bản ghi khoa dược không hợp lệ';
  }
  const isEdit =
    (typeof keyValue === 'string' && keyValue.trim() !== '') ||
    typeof keyValue === 'number';

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên khoa dược';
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

  for (const field of ENUM_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng chọn ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      const text =
        typeof value === 'string'
          ? value.trim()
          : typeof value === 'number' && Number.isInteger(value)
            ? String(value)
            : '';
      if (!field.values.has(text)) {
        return `Vui lòng chọn ${field.label}`;
      }
      entity[key] = text;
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

  for (const field of FLAG_FIELDS) {
    for (const key of matchingKeys(entity, field.name)) {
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
      if (!valid) return `${field.label} không hợp lệ`;
      if (typeof value === 'string') entity[key] = value.trim();
    }
  }

  return null;
}
