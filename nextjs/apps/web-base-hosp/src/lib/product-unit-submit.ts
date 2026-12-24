/**
 * dot-2447 review vòng 47 (ProductUnit A420 Index/A421 Form view
 * thật, batch B6 master-data nhỏ): Areas/ProductManage/Views/
 * ProductUnit/Form.cshtml gốc bắt buộc Tên đơn vị* (name), Ghi chú
 * (remark) tùy chọn, zt checkbox Hiệu lực mặc định tích; Index
 * tìm Tên, Tạo mới/Sửa/Xóa. Controller gốc zt "true"->"1" còn lại
 * "0" lặng lẽ, không kiểm required. HOSP.API
 * ProductUnit_SubmitForm (BaseController.RehabProduct.cs) Ent
 * overlay entity cũ khi sửa + ApplyFlag zt + ForceIdentity, KHÔNG
 * Require trường nào; WzUnitApp.SubmitForm tạo mới Insert thẳng
 * (name null lọt wz_unit, mất tra cứu đơn vị vật tư), sửa chép
 * name/remark/zt sang dbUnit (explicit rỗng xóa tên cũ, zt lạ
 * thành "0" lặng lẽ, remark lệch dạng lọt Ent). UI Next required
 * Tên đơn vị nhưng gọi thẳng bỏ qua UI được. BFF ép đúng form gốc
 * phía server (tiền lệ dot-2427..2446): tạo mới Tên đơn vị bắt
 * buộc, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng 400;
 * remark nếu có phải chuỗi (rỗng = xóa chủ đích như form gốc);
 * zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa
 * sửa keyWord/keyValue/id (Key(r) ưu tiên keyWord>keyValue>id,
 * ExtraToken không phân biệt hoa/thường nên quét cả khóa khác
 * case; hai khóa lệch nhau = mơ hồ, chặn), entity.Id nếu có phải
 * khớp khóa sửa. Khóa entity khác hoa/thường vẫn nhận như
 * Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize
 * và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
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

export function validateProductUnitSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyword', 'keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi đơn vị sản phẩm không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi đơn vị sản phẩm không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên đơn vị';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi đơn vị sản phẩm không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi đơn vị sản phẩm không hợp lệ';
    }
  }

  const nameKeys = matchingKeys(entity, 'name');
  if (nameKeys.length === 0) {
    if (!isEdit) return 'Vui lòng nhập Tên đơn vị';
  } else {
    for (const key of nameKeys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return 'Vui lòng nhập Tên đơn vị';
      }
      entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'remark')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Ghi chú không hợp lệ';
    }
    entity[key] = value.trim();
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
