/**
 * dot-2419 (review vòng 19, A203/X-27/D4): người dùng của vai trò —
 * đối chiếu Web MVC gốc Views/Role/Index.cshtml btn_users +
 * Views/User/Selector.cshtml + RoleController.submitRoleUser +
 * HOSP.API BaseController.Role_SubmitRoleUser /
 * User_GetSysUserSelectorTree (BaseController.UserStaff.cs):
 * - btn_users mở User/Selector?from=rolerelatioinuser
 *   &callbackType=json&keyValue=roleId&isShowEmpty=true
 *   &isContansChildOrg=false&organizeId=<cơ sở đang chọn>; cây
 *   GetSysUserSelectorTree cơ sở > khoa > người dùng, nút người dùng
 *   showcheck, id=StaffId, text=Name, value=UserId, Code=UserCode,
 *   Ex3=OrganizeId của cơ sở chứa nhân viên, checkstate=1 khi
 *   Sys_UserRole đã gán vai trò này cho đúng UserId+cơ sở.
 *   organizeId client khai bị BFF cấm (BASE_FORBIDDEN_FIELDS),
 *   backend lấy tổ chức phiên như mặc định gốc GetAuthOrganizeId —
 *   không gửi organizeId từ client.
 * - Callback gốc POST /Role/submitRoleUser?roleId
 *   {userList:[{First:UserId, Second:OrganizeId}]}; domain
 *   UserRoleAuthDmnService.submitRoleUser kiểm từng
 *   Second == role.OrganizeId ("người dùng và vai trò không tương
 *   ứng cơ sở"), xóa hết Sys_UserRole của vai trò rồi chèn lại —
 *   userList rỗng là xóa hết người dùng của vai trò.
 * Trước dot-2419 trang vai trò bắt nhập tay mã người dùng csv qua
 * nhánh userIds của API (Second tự đặt = tổ chức phiên): không thấy
 * người đang gán, lưu thay toàn bộ bằng mã gõ tay, không xóa hết
 * được, vai trò khác cơ sở phiên luôn bị backend chặn. File này là
 * logic thuần + gọi BFF cho panel cây chọn, test mock fetch/fixture;
 * ghi chỉ khi người dùng bấm lưu trên cây đã nạp thành công.
 */

export interface RoleUserOption {
  /** Khóa ổn định UserId+cơ sở (cùng người có thể ở nhiều cơ sở). */
  key: string;
  userId: string;
  orgId: string;
  name: string;
  /** Mã nhân viên (Code gốc), có thể rỗng. */
  code: string;
  /** Chuỗi cha hiển thị "Cơ sở > Khoa". */
  group: string;
}

export interface RoleUserSelection {
  options: RoleUserOption[];
  selected: string[];
}

/** Phần tử userList gốc FirstSecond: First=UserId, Second=OrganizeId. */
export interface RoleUserEntry {
  First: string;
  Second: string;
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type RoleUsersFetch = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

const MALFORMED = 'Dữ liệu cây người dùng trả về không đúng định dạng, chưa thể hiển thị/lưu';
const NO_ROLE = 'Vui lòng chọn một bản ghi vai trò';

/** identity từ dữ liệu gốc: chỉ chuỗi (trim) / số hữu hạn, còn lại ''. */
function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

interface TreeNode {
  id: string;
  text: string;
  value: string;
  parentId: string;
  code: string;
  ex3: string;
  showcheck: boolean;
  checkstate: number;
}

/**
 * Rows Node cây selector gốc -> option checkbox + tập đang gán.
 * Fail-closed: data không mảng, dòng thiếu id/text, showcheck không
 * bool, checkstate không phải số nguyên >=0, node cha
 * (showcheck=false) mang checkstate>0, người dùng thiếu
 * value=UserId hoặc Ex3=OrganizeId, trùng UserId+cơ sở, cha không
 * tồn tại/không phải node cha/vòng lặp cha đều ném lỗi thay vì hiện
 * thiếu giả — lưu từ trạng thái thiếu sẽ xóa gán thật (domain xóa
 * hết Sys_UserRole của vai trò rồi chèn lại theo userList gửi).
 * Mảng rỗng hợp lệ như gốc, UI khóa nút lưu riêng vì không phân
 * biệt được với dữ liệu thiếu.
 */
export function roleUserSelectionFromTreeRows(data: unknown): RoleUserSelection {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const nodes: TreeNode[] = [];
  const byId = new Map<string, TreeNode>();
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const id = identityText(r.id);
    const text = identityText(r.text);
    if (!id || !text) throw new Error(MALFORMED);
    if (typeof r.showcheck !== 'boolean') throw new Error(MALFORMED);
    if (
      typeof r.checkstate !== 'number' ||
      !Number.isSafeInteger(r.checkstate) ||
      r.checkstate < 0
    ) {
      throw new Error(MALFORMED);
    }
    for (const f of ['value', 'parentId', 'Code', 'Ex3'] as const) {
      if (r[f] != null && typeof r[f] !== 'string') throw new Error(MALFORMED);
    }
    if (!r.showcheck && r.checkstate > 0) throw new Error(MALFORMED);
    const node: TreeNode = {
      id,
      text,
      value: identityText(r.value),
      parentId: identityText(r.parentId),
      code: identityText(r.Code),
      ex3: identityText(r.Ex3),
      showcheck: r.showcheck,
      checkstate: r.checkstate,
    };
    // id node cha phải duy nhất để dựng chuỗi cha; id người dùng
    // (StaffId) có thể lặp giữa cơ sở nên chỉ khóa node cha.
    if (!node.showcheck) {
      if (byId.has(id)) throw new Error(MALFORMED);
      byId.set(id, node);
    }
    nodes.push(node);
  }

  const groupOf = (node: TreeNode): string => {
    const parts: string[] = [];
    let parentId = node.parentId;
    const seen = new Set<string>();
    while (parentId) {
      const parent = byId.get(parentId);
      if (!parent || seen.has(parent.id)) throw new Error(MALFORMED);
      seen.add(parent.id);
      parts.unshift(parent.text);
      parentId = parent.parentId;
    }
    if (parts.length === 0) throw new Error(MALFORMED);
    return parts.join(' > ');
  };

  const options: RoleUserOption[] = [];
  const selected: string[] = [];
  const seenKeys = new Set<string>();
  for (const node of nodes) {
    if (!node.showcheck) continue;
    if (!node.value || !node.ex3) throw new Error(MALFORMED);
    const key = `${node.ex3}\u0000${node.value}`;
    if (seenKeys.has(key)) throw new Error(MALFORMED);
    seenKeys.add(key);
    options.push({
      key,
      userId: node.value,
      orgId: node.ex3,
      name: node.text,
      code: node.code,
      group: groupOf(node),
    });
    if (node.checkstate > 0) selected.push(key);
  }
  return { options, selected };
}

/**
 * userList như callback gốc: quét theo thứ tự hiển thị (option),
 * bỏ khóa lạ/trùng; rỗng = [] (xóa hết người dùng của vai trò).
 */
export function buildRoleUserList(
  options: RoleUserOption[],
  selected: Iterable<string>,
): RoleUserEntry[] {
  const picked = new Set<string>();
  for (const raw of selected) {
    if (raw) picked.add(raw);
  }
  return options
    .filter((o) => picked.has(o.key))
    .map((o) => ({ First: o.userId, Second: o.orgId }));
}

/**
 * Vai trò hệ thống OrganizeId='*' (lưới Role_GetGridJson kèm khi
 * phiên top + root/admin): domain kiểm Second == role.OrganizeId
 * nên người dùng cây cơ sở (Second=cơ sở thật) không bao giờ khớp
 * '*', còn lưu rỗng sẽ xóa hết gán của vai trò hệ thống — khóa
 * panel fail-closed thay vì để lưu mù. Thiếu OrganizeId trên dòng
 * lưới cũng khóa (không xác định được phạm vi vai trò).
 */
export function roleUsersBlockReason(roleOrganizeId: string): string | null {
  const org = roleOrganizeId.trim();
  if (org === '*') {
    return 'Vai trò hệ thống (tổ chức *) không gán người dùng theo cơ sở được: hệ thống gốc kiểm cơ sở của người dùng phải khớp tổ chức của vai trò. Chưa mở gán tại đây để tránh xóa gán hiện tại.';
  }
  if (!org) {
    return 'Không xác định được tổ chức của vai trò từ danh sách, chưa thể gán người dùng an toàn. Vui lòng tải lại danh sách vai trò.';
  }
  return null;
}

/** Bỏ hết người đang gán là ghi xóa toàn bộ — hỏi xác nhận trước khi lưu. */
export function needsClearRoleUsersConfirm(
  initial: string[],
  selected: string[],
): boolean {
  return initial.length > 0 && selected.length === 0;
}

async function bffData(
  fetchFn: RoleUsersFetch,
  input: string,
  init?: Parameters<RoleUsersFetch>[1],
): Promise<unknown> {
  const res = await fetchFn(input, init);
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return json.data;
}

function requireRoleId(roleId: string): string {
  const id = roleId.trim();
  if (!id) throw new Error(NO_ROLE);
  return id;
}

export async function fetchRoleUsers(
  fetchFn: RoleUsersFetch,
  roleId: string,
): Promise<RoleUserSelection> {
  const id = requireRoleId(roleId);
  // Đúng param btn_users gốc trừ organizeId (BFF cấm client khai,
  // backend lấy tổ chức phiên): chỉ cơ sở hiện tại, hiện khoa trống.
  const qs = new URLSearchParams({
    action: 'User_GetSysUserSelectorTree',
    from: 'rolerelatioinuser',
    keyValue: id,
    isShowEmpty: 'true',
    isContansChildOrg: 'false',
  });
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return roleUserSelectionFromTreeRows(data);
}

/**
 * Lưu đúng payload gốc {roleId, userList:[{First,Second}]};
 * userList rỗng = xóa hết. Chỉ gọi khi người dùng bấm lưu trên cây
 * đã nạp thành công; trả userList đã gửi để UI đối chiếu.
 */
export async function saveRoleUsers(
  fetchFn: RoleUsersFetch,
  roleId: string,
  options: RoleUserOption[],
  selected: Iterable<string>,
): Promise<RoleUserEntry[]> {
  const id = requireRoleId(roleId);
  const userList = buildRoleUserList(options, selected);
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action: 'Role_SubmitRoleUser', roleId: id, userList }),
  });
  return userList;
}

const BAD_CALLBACK =
  'Kết quả chọn người dùng không đúng định dạng, chưa lưu để tránh xóa gán hiện tại. Vui lòng chọn lại.';

/**
 * dot-2528 (review77 slice1): callbackType=json của
 * UserSelectorDialog (CheckedUser[]) -> userList gốc
 * [{First:UserId, Second:OrganizeId}] như userStaffTreeCallback.
 * Validate fail-closed trước khi ghi (domain xóa hết rồi chèn
 * lại): không phải mảng (vd csv), phần tử hỏng, UserId/
 * OrganizeId trắng, OrganizeId khác tổ chức vai trò (domain gốc
 * kiểm Second == role.OrganizeId), người dùng ngoài cây panel
 * đã nạp thành công, trùng UserId+cơ sở, vai trò hệ thống '*'
 * /thiếu tổ chức đều ném lỗi và không tạo userList. Thứ tự theo
 * cây đã nạp; mảng rỗng hợp lệ = xóa hết (UI hỏi xác nhận).
 */
export function roleUserListFromCheckedUsers(
  checked: unknown,
  options: RoleUserOption[],
  roleOrganizeId: string,
): RoleUserEntry[] {
  const block = roleUsersBlockReason(roleOrganizeId);
  if (block) throw new Error(block);
  const org = roleOrganizeId.trim();
  if (!Array.isArray(checked)) throw new Error(BAD_CALLBACK);
  const known = new Map(options.map((o) => [`${o.orgId}\u0000${o.userId}`, o]));
  const picked = new Set<string>();
  for (const item of checked) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(BAD_CALLBACK);
    }
    const r = item as Record<string, unknown>;
    const userId = identityText(r.userId);
    const orgId = identityText(r.orgId);
    if (!userId || !orgId) throw new Error(BAD_CALLBACK);
    if (orgId !== org) {
      throw new Error(
        'Người dùng và vai trò không tương ứng cơ sở, chưa lưu. Vui lòng chọn lại người dùng của cơ sở hiện tại.',
      );
    }
    const key = `${orgId}\u0000${userId}`;
    if (!known.has(key) || picked.has(key)) throw new Error(BAD_CALLBACK);
    picked.add(key);
  }
  return options
    .filter((o) => picked.has(`${o.orgId}\u0000${o.userId}`))
    .map((o) => ({ First: o.userId, Second: o.orgId }));
}

/**
 * Lưu từ callback dialog: validate xong mới POST đúng payload
 * gốc {roleId, userList}; lỗi validate = 0 POST. Trả userList
 * đã gửi để UI đối chiếu.
 */
export async function saveRoleUsersFromCheckedUsers(
  fetchFn: RoleUsersFetch,
  roleId: string,
  roleOrganizeId: string,
  options: RoleUserOption[],
  checked: unknown,
): Promise<RoleUserEntry[]> {
  const id = requireRoleId(roleId);
  const userList = roleUserListFromCheckedUsers(checked, options, roleOrganizeId);
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action: 'Role_SubmitRoleUser', roleId: id, userList }),
  });
  return userList;
}
