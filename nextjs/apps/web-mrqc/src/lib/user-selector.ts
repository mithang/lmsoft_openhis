import { normalizeSearchText } from './browse-filter';
import { hasNonNullSecretField } from './strip-payload';

/**
 * Vòng 18 S1 — cây chọn người dùng (mục 32 SysUser/Selector +
 * 34 SysUser/GetSysUserSelectorTree).
 *
 * Gốc MRQC (Areas/SystemManage/Controllers/SysUserController.cs):
 * Selector() trả SysManageNotice vì MRQC không có view vendor;
 * GetSysUserSelectorTree(organizeId, keyValue, from, isShowEmpty,
 * isExpand, isContansChildOrg) chỉ dùng keyValue (mã vai trò ->
 * danh sách UserId thuộc vai trò) rồi gọi GetOrgUserTreeWithDept —
 * endpoint đó probe dot-56 trả data=null mọi biến thể (orgList rỗng
 * khi TopOrganizeId cấu hình lệch Sys_Organize) nên không dựng được
 * cây thật. Selector gốc CIS/SSO (Views/SysUser/Selector.cshtml)
 * dùng treeview showcheck + AcceptClick: callbackType=json trả mảng
 * đối tượng nút đã chọn, còn lại trả chuỗi UserId; single=true bắt
 * đúng một người.
 *
 * Next.js dùng endpoint sẵn có BaseAPI api/ssoadmin/
 * GetSysUserSelectorTree (SsoAdminController, logic gốc UserController
 * SSO): mảng phẳng TreeViewModel tổ chức > khoa > người dùng,
 * showcheck chỉ ở nút người dùng, checkstate=1 khi thuộc vai trò
 * keyValue (from=rolerelatioinuser), isShowEmpty/isExpand/
 * isContansChildOrg đúng nghĩa gốc. Không sửa backend; tổ chức lấy
 * từ phiên phía máy chủ, trình duyệt không khai được.
 */

export interface SelectorNode {
  id: string;
  parentId: string | null;
  text: string;
  /** UserId ở nút người dùng; mã khoa/tổ chức ở nút nhóm. */
  value: string | null;
  code: string | null;
  checkstate: number;
  showcheck: boolean;
  isexpand: boolean;
  hasChildren: boolean;
  /** OrganizeId của người dùng (Ex3 gốc). */
  ex3: string | null;
}

export interface SelectorTreeNode extends SelectorNode {
  children: SelectorTreeNode[];
}

const NON_FINITE_TEXT = /^[+-]?(Infinity|NaN)$/;

function pickId(...values: unknown[]): string | null {
  for (const v of values) {
    if (typeof v === 'string') {
      const t = v.trim();
      if (t !== '' && !NON_FINITE_TEXT.test(t)) return t;
    } else if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return null;
}

function pickText(...values: unknown[]): string {
  for (const v of values) {
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return '';
}

/**
 * Chuẩn hóa mảng phẳng TreeViewModel, fail-closed: payload không phải
 * mảng, dòng không phải đối tượng hoặc chứa trường bí mật non-null
 * đều ném lỗi để BFF trả 502 tường minh, không cây rỗng giả. Mảng
 * rỗng thật (tổ chức chưa có khoa/người dùng) giữ nguyên.
 *
 * Vòng 19 S3 rà lại: spec backend SsoAdminController.
 * GetSysUserSelectorTree — nút người dùng showcheck=true, id=StaffId,
 * value=UserId, code=UserCode, checkstate int 0/1; nút khoa/tổ chức
 * showcheck=false. Trước đây nút người dùng thiếu id/value vẫn qua:
 * checkbox tích vào khóa '' không bao giờ vào tập đã chọn, hoặc kết
 * quả trả StaffId thay UserId (sai danh tính). checkstate chuỗi/số
 * khác 0/1 và cờ showcheck/isexpand/hasChildren sai kiểu cũng bị
 * nuốt thành 0/false (người thuộc vai trò mất dấu chọn sẵn, nút
 * người dùng thành nút nhóm không tích được). Nay các lệch spec đó
 * ném lỗi; text rỗng vẫn giữ (UI hiện "Chưa có tên", không phải
 * danh tính). Cùng StaffId xuất hiện ở hai tổ chức/khoa (tổ chức
 * con) là hợp lệ khi cùng UserId — khử trùng ở tập đã chọn; cùng
 * StaffId mà khác UserId là xung đột danh tính, ném lỗi.
 */
export function normalizeSelectorTree(raw: unknown): SelectorNode[] {
  const bad = () => new Error('Dữ liệu cây người dùng trả về không đúng định dạng');
  if (!Array.isArray(raw)) throw bad();
  if (hasNonNullSecretField(raw)) throw bad();
  const flag = (v: unknown): boolean => {
    if (v === undefined || v === null) return false;
    if (typeof v !== 'boolean') throw bad();
    return v;
  };
  const nodes = raw.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad();
    const r = row as Record<string, unknown>;
    const checkstate = r.checkstate;
    if (
      checkstate !== undefined && checkstate !== null &&
      checkstate !== 0 && checkstate !== 1
    ) throw bad();
    const node: SelectorNode = {
      id: pickId(r.id, r.Id) ?? '',
      parentId: pickId(r.parentId, r.ParentId),
      text: pickText(r.text, r.Text),
      value: pickId(r.value, r.Value),
      code: pickId(r.code, r.Code),
      checkstate: checkstate === 1 ? 1 : 0,
      showcheck: flag(r.showcheck),
      isexpand: flag(r.isexpand),
      hasChildren: flag(r.hasChildren),
      ex3: pickId(r.ex3, r.Ex3),
    };
    if (node.showcheck && (!node.id || !node.value)) throw bad();
    return node;
  });
  const userIdByStaffId = new Map<string, string>();
  for (const n of nodes) {
    if (!n.showcheck) continue;
    const prev = userIdByStaffId.get(n.id);
    if (prev !== undefined && prev !== n.value) throw bad();
    userIdByStaffId.set(n.id, n.value as string);
  }
  return nodes;
}

/**
 * Vòng 19 S3: phía client, BFF /api/sso-admin ok:true luôn trả
 * data=SelectorNode[] (normalizeSelectorTree phía server) kèm
 * count=data.length. Trước đây client set trần json.data: dòng rác
 * (thiếu trường, checkstate lạ, nút người dùng thiếu UserId) lọt vào
 * cây thành lựa chọn sai danh tính hoặc vỡ render. Lệch shape ->
 * null để caller hiện lỗi tường minh; [] thật (count 0) giữ nguyên.
 */
export function selectorNodesOf(data: unknown, count: unknown): SelectorNode[] | null {
  if (hasNonNullSecretField(data)) return null;
  if (!Array.isArray(data)) return null;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count !== data.length) {
    return null;
  }
  const nullableText = (v: unknown): string | null | undefined =>
    v === null ? null : typeof v === 'string' && v.trim() ? v.trim() : undefined;
  const userIdByStaffId = new Map<string, string>();
  const out: SelectorNode[] = [];
  for (const r of data) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    const row = r as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.text !== 'string') return null;
    const parentId = nullableText(row.parentId);
    const value = nullableText(row.value);
    const code = nullableText(row.code);
    const ex3 = nullableText(row.ex3);
    if (parentId === undefined || value === undefined || code === undefined || ex3 === undefined) {
      return null;
    }
    if (row.checkstate !== 0 && row.checkstate !== 1) return null;
    if (
      typeof row.showcheck !== 'boolean' ||
      typeof row.isexpand !== 'boolean' ||
      typeof row.hasChildren !== 'boolean'
    ) return null;
    const node: SelectorNode = {
      id: row.id.trim(),
      parentId,
      text: row.text.trim(),
      value,
      code,
      checkstate: row.checkstate,
      showcheck: row.showcheck,
      isexpand: row.isexpand,
      hasChildren: row.hasChildren,
      ex3,
    };
    if (node.showcheck) {
      if (!node.id || !node.value) return null;
      const prev = userIdByStaffId.get(node.id);
      if (prev !== undefined && prev !== node.value) return null;
      userIdByStaffId.set(node.id, node.value);
    }
    out.push(node);
  }
  return out;
}

/** Dựng cây từ mảng phẳng parentId; nút mồ côi/trùng id thành nút gốc. */
export function buildSelectorTree(flat: SelectorNode[]): SelectorTreeNode[] {
  const nodes = flat.map((n) => ({ ...n, children: [] as SelectorTreeNode[] }));
  const byId = new Map<string, SelectorTreeNode>();
  for (const n of nodes) if (n.id !== '' && !byId.has(n.id)) byId.set(n.id, n);
  const roots: SelectorTreeNode[] = [];
  for (const n of nodes) {
    const parent = n.parentId ? byId.get(n.parentId) : undefined;
    if (parent && parent !== n) parent.children.push(n);
    else roots.push(n);
  }
  return roots;
}

/** Lựa chọn ban đầu từ checkstate vai trò (keyValue gốc). Vòng 19
 * S3: cùng nhân viên ở hai tổ chức/khoa chỉ tính một lần. */
export function initialCheckedUserIds(flat: SelectorNode[]): string[] {
  return [...new Set(
    flat
      .filter((n) => n.showcheck && n.checkstate === 1 && n.id !== '' && n.value)
      .map((n) => n.id),
  )];
}

/** Người dùng đã chọn (chỉ nút showcheck có UserId), giữ thứ tự cây
 * gốc, khử trùng cùng nhân viên xuất hiện nhiều nút (vòng 19 S3:
 * trước đây kết quả nhân đôi UserId và khóa React trùng). */
export function selectedSelectorUsers(
  flat: SelectorNode[],
  checked: ReadonlySet<string>,
): SelectorNode[] {
  const seen = new Set<string>();
  return flat.filter((n) => {
    if (!n.showcheck || n.id === '' || !n.value || !checked.has(n.id)) return false;
    if (seen.has(n.id)) return false;
    seen.add(n.id);
    return true;
  });
}

/** AcceptClick gốc: single=true bắt đúng một người dùng. */
export function selectorAcceptError(selectedCount: number, single: boolean): string | null {
  if (single && selectedCount !== 1) return 'Chỉ được chọn đúng một người dùng.';
  return null;
}

/**
 * Kết quả xác nhận như callback gốc: callbackType=json -> mảng đối
 * tượng; còn lại -> chuỗi UserId nối dấu phẩy (getCheckedValues gốc).
 */
export function selectorResultText(
  flat: SelectorNode[],
  checked: ReadonlySet<string>,
  callbackType: 'json' | 'values',
): string {
  const selected = selectedSelectorUsers(flat, checked);
  if (callbackType === 'json') {
    return JSON.stringify(
      selected.map((n) => ({
        id: n.id,
        value: n.value,
        text: n.text,
        code: n.code,
        organizeId: n.ex3,
      })),
      null,
      2,
    );
  }
  // Vòng 19 S3: không lùi về id (StaffId) khi thiếu value (UserId)
  // — selectedSelectorUsers đã loại nút thiếu UserId, trả StaffId
  // dưới nhãn mã người dùng là sai danh tính.
  return selected.map((n) => n.value).join(',');
}

/** Lọc cây theo từ khóa (không dấu), giữ nút tổ tiên của nút khớp. */
export function filterSelectorTree(
  tree: SelectorTreeNode[],
  keyword: string,
): SelectorTreeNode[] {
  const q = normalizeSearchText(keyword).trim();
  if (q === '') return tree;
  const walk = (nodes: SelectorTreeNode[]): SelectorTreeNode[] => {
    const out: SelectorTreeNode[] = [];
    for (const n of nodes) {
      const children = walk(n.children);
      const hit =
        normalizeSearchText(n.text).includes(q) ||
        normalizeSearchText(n.code ?? '').includes(q);
      if (hit || children.length > 0) out.push({ ...n, children });
    }
    return out;
  };
  return walk(tree);
}
