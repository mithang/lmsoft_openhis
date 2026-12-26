/**
 * dot-2450 review vòng 50 (ItemsType A389 Index/A390 Form view
 * thật, batch B6 Từ điển): Areas/Sys/Views/ItemsType/Form.cshtml
 * gốc Cấp trên (ParentId select cây GetTreeSelectJson, option rỗng
 * "==Vui lòng chọn=="), Tên* (Name) + Mã* (Code) bắt buộc, Thứ tự
 * (px text), zt checkbox Hiệu lực mặc định tích, Ghi chú
 * (Description); Index tree-grid tìm Tên/Mã, Tạo mới/Sửa (không
 * Xóa). Controller gốc ParentId rỗng/"0" -> null, zt "true"->"1"
 * còn lại "0" lặng lẽ, không kiểm required/tự-làm-cha. HOSP.API
 * ItemsType_SubmitForm (BaseController.Sys2.cs) Ent overlay entity
 * cũ khi sửa + ParentId rỗng/"0"->null + ApplyFlag zt +
 * ForceIdentity, KHÔNG Require trường nào; SysItemsRepo.SubmitForm
 * chỉ chặn trùng Code, tạo mới Insert thẳng (Name/Code null lọt
 * Sys_Items, ParentId tự trỏ chính nó tạo vòng cây làm
 * TreeFilter/select mất nút), sửa Update toàn entity (explicit
 * rỗng xóa Tên/Mã cũ, px/zt lệch dạng lọt Ent/ApplyFlag thành "0"
 * lặng lẽ). UI Next required Tên/Mã nhưng gọi thẳng bỏ qua UI
 * được, select Cấp trên còn chứa chính bản ghi đang sửa (zt="1").
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427..2449): tạo
 * mới Tên + Mã bắt buộc, sửa vắng mặt giữ overlay cũ, explicit
 * rỗng/lệch dạng 400; ParentId nếu có phải chuỗi (rỗng/"0" = về
 * gốc như controller/API gốc) và không được bằng khóa sửa/
 * entity.Id (tự-làm-cha); Description nếu có phải chuỗi (rỗng =
 * xóa chủ đích như form gốc); px nếu có số nguyên int32 (rỗng =
 * vắng mặt); zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng
 * mặt). Khóa sửa keyWord/keyValue/id (Key(r) ưu tiên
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

export function validateItemsTypeSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyword', 'keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi loại từ điển không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi loại từ điển không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên và Mã loại từ điển';
  }

  let entityId: string | null = null;
  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi loại từ điển không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi loại từ điển không hợp lệ';
    }
    entityId = value.trim();
  }

  for (const [lowerName, label] of [
    ['name', 'Tên'],
    ['code', 'Mã'],
  ] as const) {
    const keys = matchingKeys(entity, lowerName);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${label} loại từ điển`;
    } else {
      for (const key of keys) {
        const value = entity[key];
        if (typeof value !== 'string' || value.trim() === '') {
          return `Vui lòng nhập ${label} loại từ điển`;
        }
        entity[key] = value.trim();
      }
    }
  }

  for (const key of matchingKeys(entity, 'parentid')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Cấp trên không hợp lệ';
    }
    entity[key] = value.trim();
    // dot-2806 review145 X-22/X-23: ParentId FK cây key-check
    // như strict 'fk' (rỗng/'0' về gốc giữ nguyên).
    if (
      entity[key] !== '' &&
      entity[key] !== '0' &&
      isBadKeyText(entity[key] as string)
    ) {
      return 'Trường Cấp trên không hợp lệ';
    }
    if (
      entity[key] !== '' &&
      entity[key] !== '0' &&
      (entity[key] === editKey || entity[key] === entityId)
    ) {
      return 'Cấp trên không được là chính loại từ điển này';
    }
  }

  for (const key of matchingKeys(entity, 'description')) {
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
