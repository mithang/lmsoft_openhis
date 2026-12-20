/**
 * dot-1625: tab Khoa phòng/Nhân sự Warehouse/Form gốc — cây
 * checkbox treeview (showcheck, GetDeptmentSelecotrTree/
 * GetStaffSelecotrTree, checkstate=1 khi đã có rel với kho),
 * AcceptClick gửi departmentIds/staffghs =
 * String(getCheckedNodes()) ("id1,id2", rỗng = "") kèm
 * SubmitForm. API WarehouseDeptTree/WarehouseStaffTree trả
 * đúng TreeViewJson gốc (mảng phẳng id/text/value/parentId/
 * checkstate), WarehouseSubmitRequest nhận chuỗi CSV đó.
 * Trước dot này Next sửa kho không gửi hai trường -> API
 * TokenToStringList null -> Assemble list rỗng ->
 * UpdateWarehouse Delete sạch rel_warehouseDept/
 * rel_warehouseUser của kho. Helper thuần để test/simulation
 * import thật, HerpViews chỉ render + gọi BFF.
 */
import { identityText } from './identity-text';

export interface CheckTreeConfig {
  /** Tên trường payload cấp trên (gốc: departmentIds/staffghs). */
  name: string;
  /** Nhãn tab gốc (Khoa phòng/Nhân sự). */
  label: string;
  /** Action đọc cây (WarehouseDeptTree/WarehouseStaffTree). */
  action: string;
}

export interface CheckTreeNode {
  id: string;
  text: string;
  parentId: string;
  depth: number;
  checked: boolean;
}

export interface CheckTreeState {
  nodes: CheckTreeNode[];
  checked: string[];
  /** Id bản ghi đã nạp cây cho ('' = thêm mới); khác editingId
   * hiện tại = cây của bản ghi khác, không được gửi. */
  loadedFor: string;
}

/**
 * Trải mảng TreeViewJson gốc thành node hiển thị: giữ thứ tự
 * backend, depth theo chuỗi parentId (cha thiếu/vòng lặp thì
 * dừng, không treo), checkstate=1 -> checked như treeview gốc.
 * Dòng thiếu id/trùng id bỏ (giữ dòng đầu), dữ liệu không phải
 * mảng -> [] (không bịa node).
 */
export function flattenCheckTree(data: unknown): CheckTreeNode[] {
  if (!Array.isArray(data)) return [];
  const byId = new Map<string, Record<string, unknown>>();
  const rows: Record<string, unknown>[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const r = row as Record<string, unknown>;
    // dot-2063: id rác (object/mảng/bool/Infinity) bỏ dòng — trước
    // đây '[object Object]'/'dept1' từ mảng thành id tick gửi CSV
    // departmentIds/staffghs ghi rel kho thật.
    const id = identityText(r.id);
    if (!id || byId.has(id)) continue;
    byId.set(id, r);
    rows.push(r);
  }
  const depthOf = (r: Record<string, unknown>): number => {
    let depth = 0;
    let parentId = identityText(r.parentId);
    const seen = new Set<string>([identityText(r.id)]);
    while (parentId && byId.has(parentId) && !seen.has(parentId)) {
      seen.add(parentId);
      depth += 1;
      const parent = byId.get(parentId) as Record<string, unknown>;
      parentId = identityText(parent.parentId);
    }
    return depth;
  };
  return rows.map((r) => {
    const id = identityText(r.id);
    const checkstate = identityText(r.checkstate);
    return {
      id,
      text: identityText(r.text) || id,
      parentId: identityText(r.parentId),
      depth: depthOf(r),
      // dot-2063: checkstate bool true/mảng [1] không còn tự tick
      // để gửi rel chưa từng chọn. dot-2093: identityText giữ chuỗi
      // "0x1"/"1e0"/"+1"/"1.0" rồi Number()===1 vẫn tick giả —
      // backend checkstate int 1/0 nên chỉ nguyên thập phân =1
      // ("1"/"01" như cũ).
      checked: /^0*1$/.test(checkstate),
    };
  });
}

export function initialCheckTreeState(
  data: unknown,
  loadedFor: string,
): CheckTreeState {
  const nodes = flattenCheckTree(data);
  return {
    nodes,
    checked: nodes.filter((n) => n.checked).map((n) => n.id),
    loadedFor,
  };
}

/**
 * Payload cấp trên đúng AcceptClick gốc: luôn gửi đủ khóa,
 * giá trị String(getCheckedNodes()) = CSV theo thứ tự node
 * trên cây, bỏ hết tick -> "" (gốc cũng gửi "" để xóa rel).
 * Chỉ gọi khi mọi cây đã nạp đúng bản ghi (guard dưới) —
 * chưa nạp mà gửi "" sẽ xóa sạch rel như lỗi trước dot này.
 */
export function buildCheckTreePayload(
  configs: CheckTreeConfig[],
  states: Record<string, CheckTreeState | undefined>,
): Record<string, string> {
  const payload: Record<string, string> = {};
  for (const cfg of configs) {
    const state = states[cfg.name];
    const checked = new Set(state?.checked ?? []);
    payload[cfg.name] = (state?.nodes ?? [])
      .filter((n) => checked.has(n.id))
      .map((n) => n.id)
      .join(',');
  }
  return payload;
}

/**
 * Nhãn cây chưa sẵn sàng gửi (chưa nạp/lỗi nạp/cây của bản
 * ghi khác); rỗng = gửi được. HerpViews chặn Lưu khi còn
 * nhãn, không gửi departmentIds/staffghs rỗng thay cây thật.
 */
export function checkTreesNotReady(
  configs: CheckTreeConfig[],
  states: Record<string, CheckTreeState | undefined>,
  editingId: string,
): string[] {
  return configs
    .filter((cfg) => states[cfg.name]?.loadedFor !== editingId)
    .map((cfg) => cfg.label);
}
