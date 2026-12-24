/**
 * dot-2427 review vòng 27 (Tier A OpenMedicine A128/A129/A130):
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
 * mã được trim tại chỗ trước upstream.
 * dot-2460 review vòng 54 (A128 Form/A129 Index/A130 SubmitForm,
 * tiền lệ khóa chuỗi dot-2454): backend Key(r) = P(r,"keyValue",
 * "id") đọc Extra không phân biệt hoa/thường + property keyValue
 * bind cả KEYVALUE, nhưng validator cũ chỉ đọc đúng
 * payload.keyValue và nhận khóa số là sửa — sửa qua id/KEYVALUE
 * bị 400 oan như tạo mới, keyValue số bị P ép chuỗi khóa lạ
 * FindEntity không thấy rồi repo Update 0 dòng ack giả, hai khóa
 * lệch nhau/entity.Id lệch khóa sửa (UI sửa gửi entity.Id =
 * editingId, tạo mới không gửi Id, PK tạo mới do repo sinh Guid)
 * và khóa entity trùng khác case lệch giá trị (Ent overlay lấy
 * giá trị cuối lặng lẽ) đều lọt. Nay khóa sửa quét keyValue/id
 * không phân biệt hoa/thường, phải chuỗi không trắng (trắng =
 * tạo mới như P bỏ qua trắng) và khớp nhau, trim tại chỗ;
 * entity.Id nếu có phải khớp khóa sửa và cấm khi tạo mới; trùng
 * khóa khác case phải khớp giá trị đã chuẩn hóa. Hàm sửa payload
 * đã sanitize (null đã bị sanitize bỏ = vắng mặt) và trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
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
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi khoa dược mở không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi khoa dược mở không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã khoa dược và Mã nhóm thu phí lớn';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi khoa dược mở không hợp lệ';
    }
    entity[key] = value.trim();
  }

  for (const field of CODE_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      // Sửa vắng mặt: Ent overlay giữ mã cũ. Tạo mới: bắt buộc.
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    let seen: string | null = null;
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      if (seen !== null && seen !== value.trim()) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seen = value.trim();
      entity[key] = value.trim();
    }
  }

  let seenPx: number | null = null;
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
    if (seenPx !== null && seenPx !== px) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    seenPx = px;
    entity[key] = px;
  }

  let seenZt: string | null = null;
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
    const normalized =
      value === true || value === 1 ||
      (typeof value === 'string' &&
        ['1', 'true', 'on'].includes(value.trim().toLowerCase()))
        ? '1'
        : '0';
    if (seenZt !== null && seenZt !== normalized) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    seenZt = normalized;
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}
