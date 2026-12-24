/**
 * dot-2449 review vòng 49 (ProductCrkfs A414 Index/A415 Form view
 * thật, batch B6 Sản phẩm còn lại): Areas/ProductManage/Views/
 * ProductCrkfs/Form.cshtml gốc Cờ* (crkbz select 0 Nhập kho/1 Xuất
 * kho, mặc định 0), Tên phương thức* (crkfsmc) bắt buộc, zt
 * checkbox Hiệu lực mặc định tích; Index cột Tên phương thức
 * nhập/xuất/Cờ xuất/nhập kho (formatter 1=Xuất kho còn lại Nhập
 * kho)/Hiệu lực/audit, tìm Tên, Tạo mới/Sửa/Xóa. Controller gốc
 * zt "true"->"1" còn lại "0" lặng lẽ, không kiểm required/crkbz.
 * HOSP.API ProductCrkfs_SubmitForm (BaseController.RehabProduct.cs)
 * Ent overlay entity cũ khi sửa + ApplyFlag zt + ForceIdentity,
 * KHÔNG Require trường nào; WzCrkfsApp.SubmitForm tạo mới Insert
 * thẳng (crkfsmc/crkbz null lọt wz_crkfs, crkbz lạ "9" hiển thị
 * Nhập kho lặng lẽ ở Index), sửa chép crkbz/crkfsmc/zt sang
 * dbCrkfs (explicit rỗng xóa tên cũ, crkbz/zt lệch dạng lọt Ent/
 * ApplyFlag thành "0" lặng lẽ). UI Next required Tên phương thức
 * + crkbz select mặc định "0" nhưng gọi thẳng bỏ qua UI được. BFF
 * ép đúng form gốc phía server (tiền lệ dot-2427..2448): tạo mới
 * Tên phương thức + Cờ xuất/nhập kho (0/1) bắt buộc, sửa vắng mặt
 * giữ overlay cũ, explicit rỗng/lệch dạng 400; zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyWord/keyValue/id (Key(r) ưu tiên keyWord>keyValue>id,
 * ExtraToken không phân biệt hoa/thường nên quét cả khóa khác
 * case; hai khóa lệch nhau = mơ hồ, chặn), entity.Id nếu có phải
 * khớp khóa sửa. Khóa entity khác hoa/thường vẫn nhận như Ent/
 * Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize và
 * trả lỗi tiếng Việt hoặc null khi hợp lệ.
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

export function validateProductCrkfsSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyword', 'keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi phương thức nhập/xuất không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi phương thức nhập/xuất không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên phương thức';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi phương thức nhập/xuất không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi phương thức nhập/xuất không hợp lệ';
    }
  }

  const nameKeys = matchingKeys(entity, 'crkfsmc');
  if (nameKeys.length === 0) {
    if (!isEdit) return 'Vui lòng nhập Tên phương thức';
  } else {
    for (const key of nameKeys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return 'Vui lòng nhập Tên phương thức';
      }
      entity[key] = value.trim();
    }
  }

  const crkbzKeys = matchingKeys(entity, 'crkbz');
  if (crkbzKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Cờ xuất/nhập kho';
  }
  for (const key of crkbzKeys) {
    const value = entity[key];
    const normalized =
      value === 0 || value === 1
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (normalized !== '0' && normalized !== '1') {
      return 'Vui lòng chọn Cờ xuất/nhập kho';
    }
    entity[key] = normalized;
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
