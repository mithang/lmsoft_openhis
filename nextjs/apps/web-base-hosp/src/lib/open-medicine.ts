/**
 * dot-2427 review vòng 27 (Tier A OpenMedicine A126/A128/A130):
 * OpenMadicineForm.cshtml gốc bắt buộc Mã khoa dược (yfbmCode) +
 * Mã nhóm thu phí lớn (dlCode), px thứ tự, zt checkbox Hiệu lực;
 * controller gốc OpenMedicineSubmitForm chỉ kiểm OrganizeId/cơ sở
 * y tế, HOSP.API PharmacyDepartment_OpenMedicineSubmitForm chỉ
 * RequireMedicalOrg(Org(r)) + ForceIdentity rồi repo.submitForm —
 * không Require hai mã. UI Next required hai select nhưng gọi
 * thẳng /api/base bỏ qua UI tạo được dòng xt_yfbm_yp mồ côi
 * (mã null/rỗng/đệm trắng không khớp lưới join), sửa explicit rỗng
 * xóa mã cũ, px lệch dạng/zt lạ bị ApplyFlag lặng lẽ thành 0.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2396 mật khẩu):
 * tạo mới hai mã bắt buộc chuỗi không trắng; sửa vắng mặt mã giữ
 * overlay Ent giá trị cũ, explicit rỗng/không phải chuỗi bị chặn;
 * px nếu có phải số nguyên int32 (chuỗi số nguyên ép số, rỗng =
 * vắng mặt như fieldSubmitValue UI); zt nếu có phải 1/0/true/false
 * (rỗng = vắng mặt, ApplyFlag mặc định 1 khi tạo/giữ cũ khi sửa).
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft backend,
 * mã được trim tại chỗ trước upstream. Hàm sửa payload đã
 * sanitize (null đã bị sanitize bỏ = vắng mặt) và trả lỗi tiếng
 * Việt hoặc null khi hợp lệ.
 */
const CODE_FIELDS = [
  { name: 'yfbmcode', label: 'Mã khoa dược' },
  { name: 'dlcode', label: 'Mã nhóm thu phí lớn' },
] as const;

const ZT_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Các khóa entity khớp tên trường không phân biệt hoa/thường. */
function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

export function validateOpenMedicineSubmit(
  payload: Record<string, unknown>,
): string | null {
  const keyValue = payload.keyValue;
  if (
    keyValue !== undefined &&
    typeof keyValue !== 'string' &&
    !(typeof keyValue === 'number' && Number.isFinite(keyValue))
  ) {
    return 'Bản ghi khoa dược mở không hợp lệ';
  }
  const isEdit =
    (typeof keyValue === 'string' && keyValue.trim() !== '') ||
    typeof keyValue === 'number';

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã khoa dược và Mã nhóm thu phí lớn';
  }

  for (const field of CODE_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      // Sửa vắng mặt: Ent overlay giữ mã cũ. Tạo mới: bắt buộc.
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
        ZT_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}
