/**
 * dot-2448 review vòng 48 (ProductType A417 Index/A418 Form view
 * thật, batch B6 Sản phẩm): Areas/ProductManage/Views/ProductType/
 * Form.cshtml gốc Cấp trên (parentId select cây GetPatientTree
 * SelectJson, option rỗng "==Vui lòng chọn=="), Tên loại* (name)
 * bắt buộc, Ghi chú (remark), Thứ tự (px text), zt checkbox Hiệu
 * lực mặc định tích; Index tree-grid tìm Tên, Tạo mới/Sửa/Xóa.
 * Controller gốc zt "true"->"1" còn lại "0" lặng lẽ, không kiểm
 * required/tự-làm-cha. HOSP.API ProductType_SubmitForm
 * (BaseController.RehabProduct.cs) Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity, KHÔNG Require trường nào;
 * ProductTypeApp.SubmitForm tạo mới Insert thẳng (name null lọt
 * wz_type, parentId lệch dạng/tự trỏ chính nó tạo vòng cây làm
 * TreeFilter/select cây mất nút), sửa chép parentId/name/remark/
 * px/zt sang dbType (explicit rỗng xóa tên cũ, px/zt lệch dạng
 * lọt Ent/ApplyFlag thành "0" lặng lẽ). UI Next required Tên loại
 * nhưng gọi thẳng bỏ qua UI được, select Cấp trên còn chứa chính
 * bản ghi đang sửa (zt="1"). BFF ép đúng form gốc phía server
 * (tiền lệ dot-2427..2447): tạo mới Tên loại bắt buộc, sửa vắng
 * mặt giữ overlay cũ, explicit rỗng/lệch dạng 400; parentId nếu
 * có phải chuỗi (rỗng = về gốc như option rỗng gốc) và không được
 * bằng khóa sửa/entity.Id (tự-làm-cha); remark nếu có phải chuỗi
 * (rỗng = xóa chủ đích như form gốc); px nếu có số nguyên int32
 * (rỗng = vắng mặt); zt nếu có 1/0/true/false/on/off/bool (rỗng
 * = vắng mặt). Khóa sửa keyWord/keyValue/id (Key(r) ưu tiên
 * keyWord>keyValue>id, ExtraToken không phân biệt hoa/thường nên
 * quét cả khóa khác case; hai khóa lệch nhau = mơ hồ, chặn),
 * entity.Id nếu có phải khớp khóa sửa. Khóa entity khác hoa/
 * thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa
 * payload đã sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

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

export function validateProductTypeSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyword', 'keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi loại sản phẩm không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi loại sản phẩm không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên loại';
  }

  let entityId: string | null = null;
  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi loại sản phẩm không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi loại sản phẩm không hợp lệ';
    }
    entityId = value.trim();
  }

  const nameKeys = matchingKeys(entity, 'name');
  if (nameKeys.length === 0) {
    if (!isEdit) return 'Vui lòng nhập Tên loại';
  } else {
    for (const key of nameKeys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return 'Vui lòng nhập Tên loại';
      }
      entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'parentid')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Cấp trên không hợp lệ';
    }
    entity[key] = value.trim();
    // dot-2874 review156: parentId FK cây, key-check như audit
    // strict dot-2659 (rỗng = về gốc giữ nguyên); tự-làm-cha so
    // CI như audit strict dot-2650 (SQL CI cùng bản ghi).
    if (entity[key] !== '' && isBadKeyText(entity[key] as string)) {
      return 'Trường Cấp trên không hợp lệ';
    }
    if (
      entity[key] !== '' &&
      ((editKey !== null &&
        (entity[key] as string).toLowerCase() === editKey.toLowerCase()) ||
        (entityId !== null &&
          (entity[key] as string).toLowerCase() ===
            entityId.toLowerCase()))
    ) {
      return 'Cấp trên không được là chính loại sản phẩm này';
    }
  }

  for (const key of matchingKeys(entity, 'remark')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Ghi chú không hợp lệ';
    }
    entity[key] = value.trim();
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
