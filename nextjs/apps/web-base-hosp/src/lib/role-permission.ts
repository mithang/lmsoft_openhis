import { identityText } from './identity-text';
import { isConsistentPagedCounts } from './pagination';

/**
 * dot-2414 (review16, P0): cây quyền vai trò — logic thuần cho trang
 * vai-tro (form wizard 2 bước như Views/Role/Form.cshtml gốc) và
 * phan-quyen (cây RoleAuthorize_GetPermissionTree).
 *
 * Contract gốc: GetPermissionTree trả Node phẳng của menu zt=1 thuộc
 * tổ chức session {id=SysModule.Id, text=Name, value=Code,
 * parentId=ParentId, checkstate=Count(SysRoleAuthorize của roleId có
 * ItemId=Id), showcheck=true, hasChildren=true}; roleId rỗng (tạo
 * mới) -> checkstate 0 hết. Submit gửi permissionIds =
 * String(getCheckedNodes()) csv cùng entity vai trò; backend
 * (RoleApp + SysRoleDmnService, HOSP.API Role_SubmitForm PList
 * permissionIds) xóa toàn bộ SysRoleAuthorize của vai trò rồi insert
 * lại theo danh sách này. Hệ quả: payload thiếu permissionIds = xóa
 * sạch quyền khi sửa / không gán quyền khi tạo — payload builder tại
 * đây LUÔN kèm permissionIds (rỗng tường minh khi người dùng bỏ tích
 * hết), và client chặn lưu khi cây chưa tải thành công.
 *
 * Parser fail-closed như các cây dot-2411/dot-1501: dòng hỏng/trùng
 * id/checkstate không phải số nguyên >=0 -> ném lỗi, không trả cây
 * rỗng giả (lưu trên cây rỗng giả sẽ xóa quyền thật). Nút mồ côi
 * (cha bị lọc zt=0 khỏi cây) giữ ở cấp gốc để không mất quyền đã
 * gán; chu trình cha-con ném lỗi thay vì lặp vô hạn.
 */

export interface PermissionNode {
  id: string;
  text: string;
  /** SysModule.Code (Node.value gốc) — hiển thị phụ, permissionIds gửi id. */
  value: string;
  parentId: string;
}

export interface PermissionTree {
  nodes: PermissionNode[];
  /** id có checkstate>0 theo thứ tự backend — quyền hiện tại của vai trò. */
  checked: string[];
}

export interface FlatPermissionNode extends PermissionNode {
  depth: number;
  hasChildren: boolean;
}

function isCheckedState(v: unknown): boolean {
  return typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
}

export function permissionTreeFromRows(data: unknown): PermissionTree {
  if (!Array.isArray(data)) throw new Error('Dữ liệu cây quyền không hợp lệ');
  const nodes: PermissionNode[] = [];
  const checked: string[] = [];
  const seen = new Set<string>();
  for (const r of data) {
    if (!r || typeof r !== 'object' || Array.isArray(r))
      throw new Error('Dữ liệu cây quyền không hợp lệ');
    const row = r as Record<string, unknown>;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const text = typeof row.text === 'string' ? row.text.trim() : '';
    if (!id || !text || seen.has(id)) throw new Error('Dữ liệu cây quyền không hợp lệ');
    if (row.parentId != null && typeof row.parentId !== 'string')
      throw new Error('Dữ liệu cây quyền không hợp lệ');
    const parentId = typeof row.parentId === 'string' ? row.parentId.trim() : '';
    if (parentId === id) throw new Error('Dữ liệu cây quyền không hợp lệ');
    if (
      typeof row.checkstate !== 'number' ||
      !Number.isSafeInteger(row.checkstate) ||
      row.checkstate < 0
    )
      throw new Error('Dữ liệu cây quyền không hợp lệ');
    // dot-2472: value=SysModule.Code chuỗi/null gốc — số/bool/
    // object ép chuỗi thành mã giả hiển thị cạnh menu.
    if (row.value != null && typeof row.value !== 'string')
      throw new Error('Dữ liệu cây quyền không hợp lệ');
    seen.add(id);
    nodes.push({
      id,
      text,
      value: typeof row.value === 'string' ? row.value.trim() : '',
      parentId,
    });
    if (isCheckedState(row.checkstate)) checked.push(id);
  }
  return { nodes, checked };
}

/** Thứ tự hiển thị cha->con (giữ thứ tự backend trong từng cấp). */
export function flattenPermissionTree(nodes: PermissionNode[]): FlatPermissionNode[] {
  const ids = new Set(nodes.map((n) => n.id));
  const children = new Map<string, PermissionNode[]>();
  const roots: PermissionNode[] = [];
  for (const n of nodes) {
    if (n.parentId && ids.has(n.parentId)) {
      const list = children.get(n.parentId) ?? [];
      list.push(n);
      children.set(n.parentId, list);
    } else {
      roots.push(n);
    }
  }
  const out: FlatPermissionNode[] = [];
  const visited = new Set<string>();
  const walk = (node: PermissionNode, depth: number) => {
    if (visited.has(node.id)) throw new Error('Cây quyền có chu trình cha-con');
    visited.add(node.id);
    const kids = children.get(node.id) ?? [];
    out.push({ ...node, depth, hasChildren: kids.length > 0 });
    for (const kid of kids) walk(kid, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  // Nút không tới được từ gốc nào = nằm trong chu trình tách rời.
  if (visited.size !== nodes.length) throw new Error('Cây quyền có chu trình cha-con');
  return out;
}

/**
 * Tích/bỏ tích một nút: tích -> tích cả con cháu + tổ tiên (menu cha
 * không được gán thì menu con không hiện); bỏ tích -> bỏ cả con cháu,
 * giữ tổ tiên/anh em. Trả id theo thứ tự cây phẳng backend.
 */
export function togglePermission(
  nodes: PermissionNode[],
  checked: Iterable<string>,
  id: string,
  on: boolean,
): string[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const next = new Set([...checked].filter((c) => byId.has(c)));
  if (!byId.has(id)) return nodes.filter((n) => next.has(n.id)).map((n) => n.id);
  const children = new Map<string, string[]>();
  for (const n of nodes) {
    if (n.parentId && byId.has(n.parentId)) {
      const list = children.get(n.parentId) ?? [];
      list.push(n.id);
      children.set(n.parentId, list);
    }
  }
  const stack = [id];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const cur = stack.pop() as string;
    if (seen.has(cur)) continue;
    seen.add(cur);
    if (on) next.add(cur);
    else next.delete(cur);
    for (const kid of children.get(cur) ?? []) stack.push(kid);
  }
  if (on) {
    let parentId = byId.get(id)?.parentId ?? '';
    const guard = new Set<string>();
    while (parentId && byId.has(parentId) && !guard.has(parentId)) {
      guard.add(parentId);
      next.add(parentId);
      parentId = byId.get(parentId)?.parentId ?? '';
    }
  }
  return nodes.filter((n) => next.has(n.id)).map((n) => n.id);
}

export interface RoleFormValues {
  Name: string;
  Code: string;
  px: string;
  zt: boolean;
  Description: string;
}

export interface RoleSubmitPayload {
  keyValue?: string;
  entity: Record<string, string>;
  permissionIds: string;
}

/**
 * Payload Role_SubmitForm: entity như form gốc (zt checkbox gửi
 * "true"/"false" để backend chuẩn hóa "1"/"0" như RoleController
 * gốc; px rỗng bỏ khỏi entity để sửa giữ giá trị cũ qua Ent merge)
 * + permissionIds csv theo thứ tự cây, chỉ id còn trong cây.
 */
export function buildRoleSubmitPayload(
  form: RoleFormValues,
  nodes: PermissionNode[],
  checked: Iterable<string>,
  keyValue?: string,
): RoleSubmitPayload {
  const checkedSet = new Set(checked);
  const permissionIds = nodes
    .filter((n) => checkedSet.has(n.id))
    .map((n) => n.id)
    .join(',');
  const entity: Record<string, string> = {
    Name: form.Name.trim(),
    Code: form.Code.trim(),
    zt: form.zt ? 'true' : 'false',
    Description: form.Description.trim(),
  };
  const px = form.px.trim();
  if (px) entity.px = px;
  const payload: RoleSubmitPayload = { entity, permissionIds };
  const key = keyValue?.trim();
  if (key) {
    payload.keyValue = key;
    entity.Id = key;
  }
  return payload;
}

export interface RoleFormData extends RoleFormValues {
  id: string;
  /** OrganizeId gốc; '*' = vai trò hệ thống, form gốc khóa Name/Code. */
  organizeId: string;
  /** dot-2852 (A436): audit 4 của Views/Role/Details.cshtml. */
  CreatorCode: string;
  CreateTime: string;
  LastModifierCode: string;
  LastModifyTime: string;
}

/** Role_GetFormJson (SysRoleEntity) -> giá trị form; hỏng -> ném. */
export function roleFormFromData(data: unknown): RoleFormData {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Dữ liệu vai trò không hợp lệ');
  const row = data as Record<string, unknown>;
  const id = identityText(row.Id);
  if (!id) throw new Error('Dữ liệu vai trò không hợp lệ');
  // dot-2472: zt Sys_Role gốc '1'/'0' (null/trắng = chưa hiệu
  // lực như checkbox gốc không tích); giá trị lạ/sai kiểu ném lỗi
  // thay vì lặng lẽ thành ngừng hiệu lực rồi lưu ghi đè '0'.
  if (
    row.zt != null &&
    row.zt !== '' &&
    row.zt !== '1' &&
    row.zt !== '0'
  )
    throw new Error('Dữ liệu vai trò không hợp lệ');
  return {
    id,
    organizeId: identityText(row.OrganizeId),
    Name: identityText(row.Name),
    Code: identityText(row.Code),
    px: identityText(row.px),
    zt: row.zt === '1',
    Description: identityText(row.Description),
    CreatorCode: identityText(row.CreatorCode),
    CreateTime: identityText(row.CreateTime),
    LastModifierCode: identityText(row.LastModifierCode),
    LastModifyTime: identityText(row.LastModifyTime),
  };
}

export interface RoleRow {
  Id: string;
  /** Tổ chức của vai trò ('*' = vai trò hệ thống) — dot-2419 gate gán người dùng. */
  OrganizeId: string;
  Name: string;
  Code: string;
  Description: string;
  zt: string;
  px: string;
  CreatorCode: string;
  CreateTime: string;
  LastModifierCode: string;
  LastModifyTime: string;
}

/**
 * Role_GetGridJson paged {rows,total,page,records}: Pagination
 * gốc total = tổng số TRANG, records = tổng bản ghi (Lib
 * Pagination.cs) — dot-2472: trước đây lấy total làm tổng vai
 * trò nên 8 vai trò hiện "Tổng 1" và cảnh báo cắt danh sách
 * 500 ở phan-quyen không bao giờ bật. Nay total trả về =
 * records, totalPages = total gốc; records/total/page lệch
 * spec (thiếu/sai kiểu/records < rows.length/records=0 khác
 * total=0) hoặc trùng Id (PK Sys_Role) -> ném thay fallback
 * rows.length giả.
 */
export function roleRowsFromData(data: unknown): {
  rows: RoleRow[];
  total: number;
  totalPages: number;
} {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Dữ liệu danh sách vai trò không hợp lệ');
  const obj = data as Record<string, unknown>;
  if (!Array.isArray(obj.rows)) throw new Error('Dữ liệu danh sách vai trò không hợp lệ');
  const seen = new Set<string>();
  const rows: RoleRow[] = obj.rows.map((r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r))
      throw new Error('Dữ liệu danh sách vai trò không hợp lệ');
    const row = r as Record<string, unknown>;
    const Id = identityText(row.Id);
    if (!Id || seen.has(Id)) throw new Error('Dữ liệu danh sách vai trò không hợp lệ');
    seen.add(Id);
    return {
      Id,
      OrganizeId: identityText(row.OrganizeId),
      Name: identityText(row.Name),
      Code: identityText(row.Code),
      Description: identityText(row.Description),
      zt: identityText(row.zt),
      px: identityText(row.px),
      CreatorCode: identityText(row.CreatorCode),
      CreateTime: identityText(row.CreateTime),
      LastModifierCode: identityText(row.LastModifierCode),
      LastModifyTime: identityText(row.LastModifyTime),
    };
  });
  // dot-2554 (review85 X-36): bất biến producer chung dot-2533.
  if (!isConsistentPagedCounts(rows.length, obj.total, obj.page, obj.records))
    throw new Error('Dữ liệu danh sách vai trò không hợp lệ');
  return { rows, total: obj.records as number, totalPages: obj.total as number };
}

/**
 * dot-2587 review96 (A437/A438 RoleAuthorize Index/Form kế thừa,
 * không view gốc): GetPermissionTree gốc nhận roleId chuỗi,
 * rỗng/vắng = cây chưa gán (tạo mới vai trò). API P(r,"roleId")
 * đọc Extra không phân biệt hoa/thường và ép mảng->csv, bool->
 * true/false, object->chuỗi JSON — roleId lệch dạng hoặc
 * RoleId/roleId lệch nhau thành roleId rác, GetValidList trả
 * rỗng nên cây checkstate 0 giả; lưu trên cây giả qua
 * Role_SubmitForm xóa sạch quyền thật. BFF ép fail-closed:
 * roleId mọi case phải chuỗi, lệch nhau chặn, nhất quán chuẩn
 * hóa một khóa roleId (rỗng giữ vắng như gốc).
 */
export function validateRoleAuthorizeTreeRead(
  payload: Record<string, unknown>,
): string | null {
  // dot-2593 review98: gốc chỉ nhận roleId — param lạ
  // (keyword/OrganizeId client khai) cắt thay vì chuyển
  // upstream, roleId cap 200 như khóa sửa vai trò.
  let roleId = '';
  for (const key of Object.keys(payload)) {
    if (key.toLowerCase() !== 'roleid') {
      delete payload[key];
      continue;
    }
    const value = payload[key];
    if (value === undefined) {
      delete payload[key];
      continue;
    }
    if (typeof value !== 'string') return 'Vai trò không hợp lệ';
    const text = value.trim();
    if (text.length > 200) return 'Vai trò không hợp lệ';
    if (text !== '') {
      if (roleId !== '' && roleId !== text) return 'Vai trò không hợp lệ';
      roleId = text;
    }
    delete payload[key];
  }
  if (roleId !== '') payload.roleId = roleId;
  return null;
}
