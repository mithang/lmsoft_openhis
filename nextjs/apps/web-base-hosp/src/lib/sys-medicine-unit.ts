/**
 * dot-2436 review vòng 35 (SysMedicineUnit Đơn vị thuốc,
 * A308 GetFormJson/A309 GetGridJson/A310 GetListSelectJson/
 * A311 SubmitForm): Areas PharmacyDrugStorage/Views/
 * SysMedicineUnit/Form.cshtml gốc bắt buộc Tên* (ypdwmc) + Mã*
 * (ypdwCode), px Thứ tự tùy chọn, zt checkbox Hiệu lực mặc định
 * tích; HOSP.API SysMedicineUnit_SubmitForm lấy khóa KeyInt(r)
 * (keyValue/id, PInt ném lỗi khi lệch dạng), Ent overlay entity cũ
 * khi sửa, ApplyFlag zt, chỉ Require ypdwCode — không Require
 * ypdwmc; repo submitForm chỉ chặn trùng ypdwCode/ypdwmc. UI Next
 * required đủ Tên/Mã nhưng gọi thẳng /api/base bỏ qua UI tạo được
 * xt_ypdw ypdwmc null/rỗng (GetValidList lọc/tìm theo ypdwmc nên
 * đơn vị mất khỏi selector đơn vị của danh mục thuốc), sửa
 * explicit rỗng xóa Tên/Mã cũ, zt lạ thành "0" lặng lẽ, px lệch
 * dạng lọt tới Ent. BFF ép đúng form gốc phía server (tiền lệ
 * dot-2427/28/29/2433/2434/2435): tạo mới 2 trường bắt buộc, sửa
 * vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng bị chặn; khóa
 * sửa keyValue/id phải số nguyên dương (repo chỉ sửa khi
 * keyValue>0, rỗng = tạo mới; entity.ypdwId không phải khóa API);
 * px nếu có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ.
 * Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null khi
 * hợp lệ.
 */
const TEXT_FIELDS = [
  { name: 'ypdwmc', label: 'Tên' },
  { name: 'ypdwcode', label: 'Mã' },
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

export function validateSysMedicineUnitSubmit(
  payload: Record<string, unknown>,
): string | null {
  let isEdit = false;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const key =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(key) || key <= 0 || key > 2147483647) {
      return 'Bản ghi đơn vị thuốc không hợp lệ';
    }
    isEdit = true;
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
