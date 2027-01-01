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
 */
export function normalizeSelectorTree(raw: unknown): SelectorNode[] {
  const bad = () => new Error('Dữ liệu cây người dùng trả về không đúng định dạng');
  if (!Array.isArray(raw)) throw bad();
  if (hasNonNullSecretField(raw)) throw bad();
  return raw.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad();
    const r = row as Record<string, unknown>;
    const checkstate = r.checkstate;
    return {
      id: pickId(r.id, r.Id) ?? '',
      parentId: pickId(r.parentId, r.ParentId),
      text: pickText(r.text, r.Text),
      value: pickId(r.value, r.Value),
      code: pickId(r.code, r.Code),
      checkstate:
        typeof checkstate === 'number' && Number.isSafeInteger(checkstate) ? checkstate : 0,
      showcheck: r.showcheck === true,
      isexpand: r.isexpand === true,
      hasChildren: r.hasChildren === true,
      ex3: pickId(r.ex3, r.Ex3),
    };
  });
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

/** Lựa chọn ban đầu từ checkstate vai trò (keyValue gốc). */
export function initialCheckedUserIds(flat: SelectorNode[]): string[] {
  return flat
    .filter((n) => n.showcheck && n.checkstate === 1 && n.id !== '')
    .map((n) => n.id);
}

/** Người dùng đã chọn (chỉ nút showcheck), giữ thứ tự cây gốc. */
export function selectedSelectorUsers(
  flat: SelectorNode[],
  checked: ReadonlySet<string>,
): SelectorNode[] {
  return flat.filter((n) => n.showcheck && n.id !== '' && checked.has(n.id));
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
  return selected.map((n) => n.value ?? n.id).join(',');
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
