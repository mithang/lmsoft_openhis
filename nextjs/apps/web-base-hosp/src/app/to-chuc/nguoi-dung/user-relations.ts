/**
 * dot-2403 (A216/A213/A353/A338/A343/A354/A347/A352 + X-27): quan hệ
 * người dùng — Nhân viên liên quan / Nhà thuốc liên quan / Vai trò
 * liên quan, đối chiếu Web MVC gốc UserController +
 * Views/User/{Index,CorrelationPharmacy,Roles} + Staff/Selector:
 * - Index btn_correlation mở Staff/Selector?from=userrelatioinstaff
 *   &keyValue=Id: treeview /Staff/GetStaffSelecotrTree cây cơ sở >
 *   khoa > nhân viên (nhân viên showcheck, id=Staff.Id, text=Name,
 *   value=gh, checkstate=1 khi đã có Sys_UserStaff) -> callback
 *   staffTreeCallback POST /User/submitUserStaff?userId
 *   {staffIds: csv id}. Repo gốc xóa hết rồi chèn lại; nhân viên đã
 *   gán cho người dùng khác -> "Nhân viên hệ thống bị gán trùng".
 * - btn_correlationPharmacy mở User/CorrelationPharmacy?keyValue=Id:
 *   treeview /User/GetPharmacyTree (cơ sở showcheck=false; nhà thuốc
 *   showcheck, id=OrganizeId + "a88123jkjfwe13120j" + yfbmCode,
 *   text=yfbmmc, value=null, checkstate theo Sys_UserYfbm) -> POST
 *   /User/submitUserYfbm?userId {yfbmCode: csv id composite}. Repo
 *   tách separator lấy organizeId/yfbmCode và bỏ qua lặng id sai
 *   dạng — client fail-closed id composite trước khi hiển thị/lưu.
 * - btn_roles: chưa chọn dòng -> "Vui lòng chọn một bản ghi";
 *   OrganizeId của dòng rỗng -> "Vui lòng gán nhân viên cho người
 *   dùng trước"; mở User/Roles?keyValue=Id&orgId=OrganizeId:
 *   treeview /Role/GetRoleList?organizeId {userId} (Node id=Role.Id,
 *   text=Name, value=Code, checkstate=Count Sys_UserRole) -> POST
 *   /User/UpdateUserRole?keyValue {organizeId, roleList: csv id}.
 *   HOSP.API Role_GetRoleList/User_UpdateUserRole lấy tổ chức từ
 *   session (Org(r)) và BFF sanitize bỏ organizeId client khai, nên
 *   vai trò hiện/lưu theo tổ chức phiên; gate OrganizeId của dòng
 *   giữ như gốc.
 * HOSP.API BaseController + allowlist BFF /api/base đã có cả 6
 * action; file này là logic thuần + gọi BFF cho UI nguoi-dung, test
 * mock fetch/fixture, ghi chỉ khi người dùng bấm lưu trên form.
 */

import { isConsistentPagedCounts } from '@/lib/pagination';

export type UserRelationKind = 'staff' | 'pharmacy' | 'role';

/** Separator id composite nhà thuốc gốc (UserController.GetPharmacyTree). */
export const PHARMACY_ID_SEPARATOR = 'a88123jkjfwe13120j';

export interface UserRelationSpec {
  kind: UserRelationKind;
  title: string;
  readAction: string;
  writeAction: string;
  listField: 'staffIds' | 'yfbmCode' | 'roleList';
  clearText: string;
}

export const USER_RELATION_SPECS: Record<UserRelationKind, UserRelationSpec> = {
  staff: {
    kind: 'staff',
    title: 'Nhân viên liên quan',
    readAction: 'Staff_GetStaffSelecotrTree',
    writeAction: 'User_SubmitUserStaff',
    listField: 'staffIds',
    clearText:
      'Bỏ chọn hết sẽ xóa toàn bộ nhân viên liên kết với người dùng này. Tiếp tục lưu?',
  },
  pharmacy: {
    kind: 'pharmacy',
    title: 'Nhà thuốc liên quan',
    readAction: 'User_GetPharmacyTree',
    writeAction: 'User_SubmitUserYfbm',
    listField: 'yfbmCode',
    clearText:
      'Bỏ chọn hết sẽ xóa toàn bộ nhà thuốc liên kết với người dùng này. Tiếp tục lưu?',
  },
  role: {
    kind: 'role',
    title: 'Vai trò liên quan',
    readAction: 'Role_GetRoleList',
    writeAction: 'User_UpdateUserRole',
    listField: 'roleList',
    clearText:
      'Bỏ chọn hết sẽ xóa toàn bộ vai trò của người dùng này. Tiếp tục lưu?',
  },
};

export interface UserOption {
  id: string;
  account: string;
  name: string;
  gh: string;
  /** OrganizeId của dòng lưới gốc — gate btn_roles; rỗng = chưa gán nhân viên. */
  organizeId: string;
  organizeName: string;
  departmentName: string;
}

export interface UserRelationOption {
  /** Mã gửi đi khi lưu như getCheckedNodes gốc (id node, nhà thuốc là composite). */
  code: string;
  name: string;
  /** Mã phụ hiển thị: gh nhân viên / yfbmCode nhà thuốc / Code vai trò. */
  sub: string;
  /** Chuỗi cha hiển thị: "Cơ sở > Khoa" / "Cơ sở" / '' (vai trò phẳng). */
  group: string;
}

export interface UserRelationSelection {
  options: UserRelationOption[];
  selected: string[];
}

/** Fetch tối thiểu để test mock; component truyền fetch thật của browser. */
export type UserRelationsFetch = (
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

const MALFORMED = 'Dữ liệu người dùng trả về không đúng định dạng, chưa thể hiển thị/lưu';
const NO_USER = 'Vui lòng chọn một bản ghi';
const NO_STAFF_LINK = 'Vui lòng gán nhân viên cho người dùng trước';

/** identity từ dữ liệu gốc: chỉ chuỗi (trim) / số hữu hạn, còn lại ''. */
function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** checkstate gốc là int Count/1/0: chỉ số nguyên >=0 / chuỗi nguyên. */
function checkstateCount(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= 0 ? v : null;
  }
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    return Number(v.trim());
  }
  return null;
}

interface TreeNode {
  id: string;
  text: string;
  value: string;
  parentId: string;
  showcheck: boolean;
  checkstate: number;
}

/**
 * Rows Node cây gốc -> option checkbox + tập đang liên kết.
 * Fail-closed: data không mảng, dòng thiếu id/text, checkstate hỏng,
 * showcheck không bool, trùng id, node cha (showcheck=false) mang
 * checkstate>0, node chọn được mà cha không tồn tại/không phải node
 * cha, id nhà thuốc không đúng composite OrganizeId+separator+
 * yfbmCode khớp parentId, vai trò showcheck=false đều ném lỗi thay
 * vì hiện thiếu giả — lưu từ trạng thái thiếu sẽ xóa liên kết thật
 * (cả 3 repo/service gốc đều xóa hết rồi chèn lại theo csv gửi).
 * Mảng rỗng hợp lệ như gốc (chưa có dữ liệu hiệu lực), UI khóa nút
 * lưu riêng vì không phân biệt được với dữ liệu thiếu.
 */
export function selectionFromTreeRows(
  data: unknown,
  kind: UserRelationKind,
): UserRelationSelection {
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
    const checkstate = checkstateCount(r.checkstate);
    if (!id || !text || checkstate === null) throw new Error(MALFORMED);
    if (typeof r.showcheck !== 'boolean') throw new Error(MALFORMED);
    if (r.value != null && typeof r.value !== 'string') {
      throw new Error(MALFORMED);
    }
    if (r.parentId != null && typeof r.parentId !== 'string') {
      throw new Error(MALFORMED);
    }
    if (byId.has(id)) throw new Error(MALFORMED);
    if (!r.showcheck && checkstate > 0) throw new Error(MALFORMED);
    const node: TreeNode = {
      id,
      text,
      value: identityText(r.value),
      parentId: identityText(r.parentId),
      showcheck: r.showcheck,
      checkstate,
    };
    nodes.push(node);
    byId.set(id, node);
  }

  const groupOf = (node: TreeNode): string => {
    const parts: string[] = [];
    let parentId = node.parentId;
    const seen = new Set<string>([node.id]);
    while (parentId) {
      const parent = byId.get(parentId);
      // Cha phải tồn tại và là node cha (showcheck=false) như cây gốc;
      // vòng lặp cha cũng là lệch spec.
      if (!parent || parent.showcheck || seen.has(parent.id)) {
        throw new Error(MALFORMED);
      }
      seen.add(parent.id);
      parts.unshift(parent.text);
      parentId = parent.parentId;
    }
    return parts.join(' > ');
  };

  const options: UserRelationOption[] = [];
  const selected: string[] = [];
  for (const node of nodes) {
    if (!node.showcheck) {
      if (kind === 'role') throw new Error(MALFORMED);
      continue;
    }
    let sub = node.value;
    if (kind === 'pharmacy') {
      const parts = node.id.split(PHARMACY_ID_SEPARATOR);
      if (
        parts.length !== 2 ||
        !parts[0] ||
        !parts[1] ||
        parts[0] !== node.parentId
      ) {
        throw new Error(MALFORMED);
      }
      sub = parts[1];
    }
    options.push({
      code: node.id,
      name: node.text,
      sub,
      group: kind === 'role' ? '' : groupOf(node),
    });
    if (node.checkstate > 0) selected.push(node.id);
  }
  return { options, selected };
}

/**
 * Paged User_GetGridJson {rows,total,page,records} -> option chọn
 * người dùng. Đúng spec gốc UserController.GetGridJson / HOSP.API
 * Paged() / Pagination (dot-2412, residual verify389; cùng lỗi
 * staff dot-2408): records = tổng số bản ghi, total = tổng số
 * trang (ceil(records/rows)), records=0 <=> total=0 — demo 8
 * người dùng rows=500 trả total=1, records=8, đọc total như tổng
 * bản ghi sẽ ném MALFORMED và khóa select rỗng fail-closed.
 * Cùng kiểm tra BasePagedSchema (lib/base-api): records/total
 * nguyên an toàn >= 0, page nguyên >= 1, records >= rows.length;
 * thiếu/chuỗi/lẻ/âm đều ném (chọn nhầm người dùng sẽ ghi quan hệ
 * sai người). OrganizeId giữ nguyên cho gate vai trò gốc. Trả
 * records (không phải total trang) để UI cảnh báo danh sách bị
 * cắt ở 500 dòng đầu.
 */
export function userOptionsFromPaged(data: unknown): {
  options: UserOption[];
  records: number;
} {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(MALFORMED);
  }
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) throw new Error(MALFORMED);
  // dot-2533 (review78 X-12): cùng bất biến total/records/page
  // với BasePagedSchema qua lib/pagination — total giả bị chặn.
  if (!isConsistentPagedCounts(d.rows.length, d.total, d.page, d.records)) {
    throw new Error(MALFORMED);
  }
  const records = d.records as number; // đã qua isConsistentPagedCounts
  const options: UserOption[] = [];
  const seen = new Set<string>();
  for (const row of d.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(MALFORMED);
    }
    const r = row as Record<string, unknown>;
    const id = identityText(r.Id);
    if (!id) throw new Error(MALFORMED);
    if (seen.has(id)) continue;
    seen.add(id);
    const account = identityText(r.Account);
    const gh = identityText(r.gh);
    options.push({
      id,
      account,
      name: identityText(r.Name) || account || gh || id,
      gh,
      organizeId: identityText(r.OrganizeId),
      organizeName: identityText(r.OrganizeName),
      departmentName: identityText(r.DepartmentName),
    });
  }
  return { options, records };
}

/**
 * csv như String(getCheckedNodes()) gốc: quét theo thứ tự hiển thị
 * (option), bỏ mã lạ/trùng; rỗng = '' (xóa hết liên kết).
 */
export function csvForSelection(
  options: UserRelationOption[],
  selected: Iterable<string>,
): string {
  const picked = new Set<string>();
  for (const raw of selected) {
    const code = raw.trim();
    if (code) picked.add(code);
  }
  return options
    .filter((o) => picked.has(o.code))
    .map((o) => o.code)
    .join(',');
}

/** Bỏ hết liên kết đang có là ghi xóa toàn bộ — hỏi xác nhận trước khi lưu. */
export function needsClearConfirm(
  initial: string[],
  selected: string[],
): boolean {
  return initial.length > 0 && selected.length === 0;
}

async function bffData(
  fetchFn: UserRelationsFetch,
  input: string,
  init?: Parameters<UserRelationsFetch>[1],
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

export async function fetchUserOptions(
  fetchFn: UserRelationsFetch,
  keyword = '',
): Promise<{ options: UserOption[]; records: number }> {
  const qs = new URLSearchParams({
    action: 'User_GetGridJson',
    page: '1',
    rows: '500',
  });
  const kw = keyword.trim();
  if (kw) qs.set('keyword', kw);
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return userOptionsFromPaged(data);
}

function requireUser(kind: UserRelationKind, user: UserOption): string {
  const id = user.id.trim();
  if (!id) throw new Error(NO_USER);
  // btn_roles gốc: dòng chưa có OrganizeId (chưa gán nhân viên) thì
  // không mở được vai trò.
  if (kind === 'role' && !user.organizeId.trim()) {
    throw new Error(NO_STAFF_LINK);
  }
  return id;
}

export async function fetchUserRelation(
  fetchFn: UserRelationsFetch,
  kind: UserRelationKind,
  user: UserOption,
): Promise<UserRelationSelection> {
  const id = requireUser(kind, user);
  const qs = new URLSearchParams({ action: USER_RELATION_SPECS[kind].readAction });
  if (kind === 'role') {
    qs.set('userId', id);
  } else if (kind === 'pharmacy') {
    qs.set('keyValue', id);
  } else {
    // Staff/Selector gốc: from=userrelatioinstaff để cây tích sẵn
    // nhân viên đã liên kết với người dùng này.
    qs.set('from', 'userrelatioinstaff');
    qs.set('keyValue', id);
  }
  const data = await bffData(fetchFn, `/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  return selectionFromTreeRows(data, kind);
}

/**
 * Lưu quan hệ đúng payload gốc: vai trò {keyValue, roleList csv},
 * nhà thuốc {userId, yfbmCode csv composite}, nhân viên {userId,
 * staffIds csv}; '' = xóa hết liên kết. Chỉ gọi khi người dùng bấm
 * lưu trên form đã nạp thành công; trả csv đã gửi để UI đối chiếu.
 */
export async function saveUserRelation(
  fetchFn: UserRelationsFetch,
  kind: UserRelationKind,
  user: UserOption,
  options: UserRelationOption[],
  selected: Iterable<string>,
): Promise<string> {
  const id = requireUser(kind, user);
  const spec = USER_RELATION_SPECS[kind];
  const csv = csvForSelection(options, selected);
  const body: Record<string, string> =
    kind === 'role'
      ? { action: spec.writeAction, keyValue: id, [spec.listField]: csv }
      : { action: spec.writeAction, userId: id, [spec.listField]: csv };
  await bffData(fetchFn, '/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  });
  return csv;
}
