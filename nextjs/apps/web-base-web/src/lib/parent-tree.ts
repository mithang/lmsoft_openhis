/**
 * dot-1485 — cây chọn cấp cha (ParentId) cho 5 khối BaseWeb còn nhập tay
 * "(mã)": co-so + co-so/chi-tiet (Organize), khoa (Department),
 * nhom-thu-phi (ChargeCategory), sys-items (ItemsType).
 *
 * Bằng chứng gốc .NET (form bindSelect, ParentId là <select>):
 * - Organize (HOSP.Web non-Areas Views/Organize/Form): select required,
 *   url /Organize/GetChildTreeSelectJson. API Organize_GetChildTreeSelectJson
 *   Node(Id, Name, Id, ParentId) scope org session; Organize_SubmitForm
 *   bắt buộc ParentId và chặn tự chọn chính mình. (Bản Areas/Base Web ẩn
 *   ParentId, nhưng API dùng cho Next theo bản non-Areas — comment đầu
 *   BaseController.Sys.cs.)
 * - Department/Form: select tùy chọn theo OrganizeId,
 *   /Department/GetTreeSelectJson?treeidFieldName=Id&organizeId=... API
 *   Department_GetTreeSelectJson scope Org(session) như list khoa, mặc
 *   định treeidFieldName=Code (sai định dạng ParentId) nên phải truyền
 *   Id → Node(Id, Name, Id, ParentId).
 * - ChargeCategory/Form: select tùy chọn theo OrganizeId,
 *   /ChargeCategory/GetTreeSelectJson?treeidFieldName=dlId&organizeId=...
 *   API ScopeOrg(session) như list, Node(dlId, dlmc, dlId, ParentId);
 *   ParentId là int? (0/rỗng = gốc) nhưng payload vẫn gửi chuỗi dlId
 *   như ô nhập tay cũ.
 * - ItemsType/Form (Base Web): select tùy chọn
 *   /ItemsType/GetTreeSelectJson → Node(Id, Name, Id, ParentId);
 *   SubmitForm chuẩn hóa ''/'0' thành null.
 * Cả 4 action đã có trong BASE_READ_ACTIONS (allowlist BFF), param
 * treeidFieldName được BFF forward. Node phẳng {id, text, value,
 * parentId} với id == value == giá trị ParentId gửi lên; không hardcode
 * GUID, nhãn không bao giờ là GUID thô.
 */

import { parseTreeNodeRows } from './tree-node-schema';

export interface ParentOption {
  /** Id thật từ DB (GUID hoặc dlId dạng chuỗi) — giá trị ParentId gửi lên. */
  value: string;
  /** Nhãn select có thụt cấp theo cây: "— Tên". */
  label: string;
  name: string;
  parentId: string;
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
 * Node phẳng {id,text,value,parentId} → options theo thứ tự cây (cha
 * trước con, giữ thứ tự gốc trong cùng cấp).
 *
 * Vòng 51 S1: nối parseTreeNodeRows (vòng 50 S4) đúng đề xuất
 * docs/round50-s4-workflow.md — payload lệch spec (không phải mảng,
 * dòng không phải bản ghi, thiếu id, field sai kiểu, trùng id khác
 * tên/mã/cha) ném Error('Dữ liệu cây lựa chọn không hợp lệ') thay
 * fail-soft []/bỏ dòng im lặng; [] thật vẫn trả []. Caller duy nhất
 * BaseCrudClient.loadParentTree đã có try/catch sẵn: lỗi -> options
 * [] + trạng thái 'error' + nút tải lại, không rơi về nhập GUID tay,
 * nên không sửa BaseCrudClient. Trùng id giống hệt gộp còn một
 * (schema); parentId 0/'0'/null/thiếu chuẩn hóa '' (gốc) ở schema;
 * parentId trỏ node không tồn tại/tự trỏ/chu trình → coi như gốc,
 * không mất node, không lặp vô hạn. Fallback hiển thị giữ như cũ:
 * tên rỗng hiện "Chưa đặt tên" thay vì GUID thô.
 */
export function parseParentTree(data: unknown): ParentOption[] {
  interface Node { id: string; name: string; parentId: string }
  const nodes: Node[] = parseTreeNodeRows(data).map((row) => ({
    id: row.id,
    name: row.name || 'Chưa đặt tên',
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
  const out: ParentOption[] = [];
  const seen = new Set<string>();
  const walk = (node: Node, depth: number) => {
    if (seen.has(node.id)) return;
    seen.add(node.id);
    out.push({
      value: node.id,
      label: `${'— '.repeat(depth)}${node.name}`,
      name: node.name,
      parentId: node.parentId,
      depth,
    });
    for (const child of children.get(node.id) ?? []) walk(child, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  // Node còn lại chỉ có thể nằm trong chu trình parentId: đưa lên gốc
  // theo thứ tự gốc thay vì giấu mất cấp cha thật.
  for (const node of nodes) if (!seen.has(node.id)) walk(node, 0);
  return out;
}

/**
 * Khi sửa, loại chính bản ghi và toàn bộ cấp dưới khỏi lựa chọn cấp cha
 * (chọn chúng tạo chu trình; backend Organize/Department/ChargeCategory
 * cũng chặn tự chọn chính mình). Thêm mới (selfId rỗng) giữ nguyên cây.
 */
export function excludeSelfAndDescendants(
  options: readonly ParentOption[],
  selfId: unknown,
): ParentOption[] {
  const self = clean(selfId);
  if (!self) return [...options];
  const excluded = new Set<string>([self]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const o of options) {
      if (!excluded.has(o.value) && excluded.has(o.parentId)) {
        excluded.add(o.value);
        grew = true;
      }
    }
  }
  return options.filter((o) => !excluded.has(o.value));
}

/**
 * dot-1496 — người dùng chọn rỗng để xóa cấp cha khi SỬA bản ghi đang có
 * cha (field tùy chọn: Department/ChargeCategory/ItemsType). Payload cũ
 * bỏ hẳn ParentId rỗng, mà backend Ent overlay giữ giá trị cũ khi field
 * vắng mặt nên cha không bị xóa thật; chỉ null tường minh mới xóa (comment
 * Ent trong BaseController.cs). Không gửi '' thay null: Department lưu ''
 * sẽ lệch các chỗ kiểm ParentId == null (cây khoa ở UserStaff), còn
 * ChargeCategory ParentId là int? nên '' không có chứng minh bind an
 * toàn; ItemsType thì chuẩn hóa cả null/''/'0' thành null. Tạo mới, field
 * bắt buộc (Organize — backend chặn ParentId rỗng), cha cũ đã rỗng/'0'
 * (gốc) hoặc vẫn còn chọn cha đều không phải xóa cha: payload giữ nguyên
 * như trước, không đổi create hợp lệ.
 */
export function isParentCleared(
  editingId: unknown,
  required: boolean | undefined,
  initial: unknown,
  current: unknown,
): boolean {
  if (!clean(editingId) || required) return false;
  const before = clean(initial);
  if (!before || before === '0') return false;
  return clean(current) === '';
}

export function isKnownParent(options: readonly ParentOption[], id: unknown): boolean {
  const s = clean(id);
  return s !== '' && s !== '0' && options.some((o) => o.value === s);
}

/** Hiển thị cột ParentId: tên cấp cha; lạ không hiện GUID thô; rỗng/0 → —. */
export function parentDisplayLabel(options: readonly ParentOption[], id: unknown): string {
  const s = clean(id);
  if (!s || s === '0') return '—';
  const found = options.find((o) => o.value === s);
  if (!found) return 'Cấp cha không còn trong cây';
  return found.name;
}
