/**
 * dot-2470 review vòng 58 slice 1 (ItemsData A386 Index/A387
 * Form view thật): non-Areas HOSP Views/ItemsData/Form gốc bắt
 * buộc Tổ chức (OrganizeId select, disabled khi sửa) + Tên
 * (Name) + Mã (Code), Thứ tự (px text), zt checkbox Hiệu lực
 * mặc định tích, Ghi chú (Description); submit ép
 * postData.ItemId = node cây loại đã chọn, Index chưa chọn
 * nút thì tìm/thêm/sửa đều chặn. Areas/Sys Form cùng
 * Tên/Mã/px/zt/Ghi chú (không Tổ chức), controller Areas ép
 * OrganizeId="*" còn non-Areas giữ OrganizeId form, cả hai
 * TopOrganizeId="*", zt "true"->"1" còn lại "0" lặng lẽ,
 * không kiểm required. HOSP.API ItemsData_SubmitForm
 * (BaseController.Sys2.cs) Ent overlay entity cũ khi sửa +
 * TopOrganizeId="*" + ApplyFlag zt + ForceIdentity(ScopeOrg:
 * orgScope="*" thì mục dùng chung, còn lại tổ chức phiên —
 * client không khai được OrganizeId/orgScope vì sanitize bỏ)
 * KHÔNG Require trường nào; SysItemsDetailRepo.SubmitForm chỉ
 * chặn trùng Code trong cùng ItemId — gọi thẳng /api/base tạo
 * Sys_ItemsDetail Tên/Mã/ItemId null (mục mồ côi không loại,
 * mất tra cứu từ điển mọi form dictCode), sửa explicit rỗng
 * xóa Tên/Mã/ItemId cũ, ParentId tự trỏ chính nó, px/zt/
 * Description lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ.
 * UI Next required Tên/Mã/ItemId nhưng gọi thẳng bỏ qua UI
 * được. BFF ép đúng form gốc phía server (tiền lệ
 * dot-2427..2469): tạo mới Tên + Mã + ItemId bắt buộc, sửa
 * vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng 400;
 * ParentId nếu có phải chuỗi và không bằng khóa sửa/entity.Id
 * (rỗng = vắng mặt: API không convert ""->null như ItemsType
 * nên không gửi chuỗi rỗng bẩn, sửa giữ cha cũ/tạo mới null);
 * Description nếu có phải chuỗi (rỗng = xóa chủ đích như
 * textarea gốc); px nếu có số nguyên int32 (rỗng = vắng mặt);
 * zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt);
 * AllowEdit là cột dẫn xuất OrganizeId!="*" của lưới VO,
 * không phải field ghi entity — bỏ khỏi payload. Khóa sửa
 * keyValue/id (Key(r) mặc định, ExtraToken không phân biệt
 * hoa/thường nên quét cả khóa khác case; hai khóa lệch nhau
 * = mơ hồ, chặn; keyword là param tìm, không phải khóa),
 * entity.Id nếu có phải khớp khóa sửa. Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ.
 *
 * Đọc liên quan cùng controller: GetGridJson gốc chỉ gọi sau
 * khi chọn nút cây (itemId=node.id), GetSelectJson luôn kèm
 * code loại từ điển (dictCode/optionsParams, "tsypbz" =
 * EnumYpsx), GetFormJson luôn kèm keyValue dòng đã chọn —
 * thiếu param backend trả toàn bộ mục org/rỗng giả/null giả
 * lặng lẽ nên BFF chặn 400 fail-closed đúng guard Index gốc,
 * trim param tại chỗ, khóa lệch nhau chặn.
 * Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null.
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

/** Khóa đơn trị từ các tên param gốc: vắng/rỗng -> null, lệch
 * dạng hoặc hai khóa khác nhau -> undefined (mơ hồ, chặn). */
function singleKey(
  payload: Record<string, unknown>,
  lowerNames: readonly string[],
): string | null | undefined {
  let found: string | null = null;
  for (const lowerName of lowerNames) {
    for (const key of matchingKeys(payload, lowerName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') return undefined;
      payload[key] = value.trim();
      if (found !== null && found !== value.trim()) return undefined;
      found = value.trim();
    }
  }
  return found;
}

export function validateItemsDataRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'ItemsData_GetGridJson') {
    const itemId = singleKey(payload, ['itemid']);
    if (!itemId) {
      return 'Vui lòng chọn nhóm từ điển lớn bên trái trước.';
    }
  } else if (action === 'ItemsData_GetSelectJson') {
    const code = singleKey(payload, ['code']);
    if (!code) return 'Vui lòng chọn loại từ điển';
  } else if (action === 'ItemsData_GetFormJson') {
    const key = singleKey(payload, ['keyvalue', 'id']);
    if (!key) return 'Bản ghi mục từ điển không hợp lệ';
  } else {
    return null;
  }
  for (const key of matchingKeys(payload, 'keyword')) {
    const value = payload[key];
    if (typeof value !== 'string') return 'Từ khóa tìm kiếm không hợp lệ';
    payload[key] = value.trim();
  }
  return null;
}

export function validateItemsDataSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = singleKey(payload, ['keyvalue', 'id']);
  if (editKey === undefined) return 'Bản ghi mục từ điển không hợp lệ';
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên và Mã mục từ điển';
  }

  // AllowEdit dẫn xuất từ OrganizeId ở lưới VO, entity ghi
  // không có cột này — không để client khai giả lên upstream.
  for (const key of matchingKeys(entity, 'allowedit')) {
    delete entity[key];
  }

  let entityId: string | null = null;
  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi mục từ điển không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi mục từ điển không hợp lệ';
    }
    entityId = value.trim();
  }

  for (const [lowerName, label] of [
    ['name', 'Tên'],
    ['code', 'Mã'],
    ['itemid', 'Loại từ điển (ItemId)'],
  ] as const) {
    const keys = matchingKeys(entity, lowerName);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${label}`;
    } else {
      for (const key of keys) {
        const value = entity[key];
        if (typeof value !== 'string' || value.trim() === '') {
          return `Vui lòng nhập ${label}`;
        }
        entity[key] = value.trim();
      }
    }
  }

  for (const key of matchingKeys(entity, 'parentid')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Mục cha không hợp lệ';
    }
    if (value.trim() === '') {
      delete entity[key];
      continue;
    }
    entity[key] = value.trim();
    // dot-2806 review145 X-22/X-23: ParentId FK cây key-check
    // như strict 'fk' (trước chỉ chặn tự-làm-cha).
    if (isBadKeyText(entity[key] as string)) {
      return 'Trường Mục cha không hợp lệ';
    }
    if (entity[key] === editKey || entity[key] === entityId) {
      return 'Mục cha không được là chính mục từ điển này';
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
