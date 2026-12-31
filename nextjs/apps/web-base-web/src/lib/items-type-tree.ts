/**
 * dot-1444 — cây chọn loại từ điển (ItemsType) cho 4 config ItemsData
 * (residual dot-1399: ItemId nhập tay required).
 *
 * Bằng chứng gốc .NET Base Web ItemsData/Index.cshtml: cây trái nạp
 * /ItemsType/GetTreeJson; tìm/thêm/sửa đều bắt buộc có node đang chọn
 * ("Vui lòng chọn nhóm từ điển lớn bên trái trước."), grid không tự tải
 * khi chưa chọn (không có mặc định "Tất cả"); postData itemId =
 * getCurrentNode().id và Form.cshtml luôn postData["ItemId"] = itemId.
 * Backend parity ItemsType_GetTreeJson (BaseController.Sys2, đã trong
 * allowlist BASE_READ_ACTIONS, dot-1433 dùng cho typeLabel):
 * Node(item.Id, item.Name, item.Code, item.ParentId) →
 * node phẳng {id=Sys_Items.Id, text=Name, value=Code, parentId}.
 * ItemsData_GetGridJson đọc P(r,"itemId") → GetCommonList(itemId, keyword)
 * lọc t.ItemId == itemId. ItemId là Id theo DB nên không hardcode GUID.
 */

import { parseTreeNodeRows } from './tree-node-schema';

export interface ItemsTypeOption {
  /** Sys_Items.Id thật từ DB — giá trị gửi itemId/ItemId. */
  value: string;
  /** Nhãn select có thụt cấp theo cây: "— Tên (Code)". */
  label: string;
  name: string;
  code: string;
  depth: number;
}

function clean(v: unknown): string {
  // dot-2052: id tra cứu/hiển thị object/bool/không hữu hạn -> ''
  // thay '[object Object]'/'true'/'Infinity'; chuỗi trim/số hữu hạn
  // giữ nguyên. Payload cây nay qua parseTreeNodeRows fail-closed
  // (vòng 51 S1), không còn clean() ép field sai kiểu thành ''.
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/**
 * Node phẳng {id,text,value,parentId} → options theo thứ tự cây
 * (cha trước con, giữ thứ tự gốc trong cùng cấp).
 *
 * Vòng 51 S1: nối parseTreeNodeRows (vòng 50 S4) đúng đề xuất
 * docs/round50-s4-workflow.md — payload lệch spec (không phải mảng,
 * dòng không phải bản ghi, thiếu id, field sai kiểu, trùng id khác
 * tên/mã/cha) ném Error('Dữ liệu cây lựa chọn không hợp lệ') thay
 * fail-soft []/bỏ dòng im lặng; [] thật vẫn trả []. Caller duy nhất
 * BaseCrudClient.loadTree đã có try/catch sẵn: lỗi -> options [] +
 * trạng thái 'error' + nút tải lại, không rơi về nhập GUID tay, nên
 * không sửa BaseCrudClient. Trùng id giống hệt gộp còn một (schema);
 * parentId trỏ node không tồn tại/tự trỏ/chu trình → coi như gốc,
 * không mất node, không lặp vô hạn. Fallback hiển thị giữ như cũ:
 * tên rỗng lùi mã (value/Code/code) rồi id.
 */
export function parseItemsTypeTree(data: unknown): ItemsTypeOption[] {
  interface Node { id: string; name: string; code: string; parentId: string }
  const nodes: Node[] = parseTreeNodeRows(data).map((row) => ({
    id: row.id,
    name: row.name || row.value || row.id,
    code: row.value,
    parentId: row.parentId,
  }));
  const byId = new Map<string, Node>(nodes.map((node) => [node.id, node]));
  const children = new Map<string, Node[]>();
  const roots: Node[] = [];
  for (const node of nodes) {
    const parent = node.parentId && node.parentId !== node.id ? byId.get(node.parentId) : undefined;
    if (parent) {
      const list = children.get(parent.id) ?? [];
      list.push(node);
      children.set(parent.id, list);
    } else {
      roots.push(node);
    }
  }
  const out: ItemsTypeOption[] = [];
  const seen = new Set<string>();
  const walk = (node: Node, depth: number) => {
    if (seen.has(node.id)) return;
    seen.add(node.id);
    const base = node.code && node.code !== node.name ? `${node.name} (${node.code})` : node.name;
    out.push({
      value: node.id,
      label: `${'— '.repeat(depth)}${base}`,
      name: node.name,
      code: node.code,
      depth,
    });
    for (const child of children.get(node.id) ?? []) walk(child, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  // Node còn lại chỉ có thể nằm trong chu trình parentId: đưa lên gốc
  // theo thứ tự gốc thay vì giấu mất loại thật.
  for (const node of nodes) if (!seen.has(node.id)) walk(node, 0);
  return out;
}

export function isKnownItemsType(options: readonly ItemsTypeOption[], id: unknown): boolean {
  const s = clean(id);
  return s !== '' && options.some((o) => o.value === s);
}

/** Hiển thị cột ItemId: "Tên (Code)" khi tra được; lạ/rỗng không hiện GUID thô. */
export function itemsTypeDisplayLabel(options: readonly ItemsTypeOption[], id: unknown): string {
  const s = clean(id);
  if (!s) return '—';
  const found = options.find((o) => o.value === s);
  if (!found) return 'Loại không còn trong cây';
  return found.code && found.code !== found.name ? `${found.name} (${found.code})` : found.name;
}
