/** dot-142 — normalize thuần dùng chung server/client (unit-test được). */
/* ---- Normalize thuần (unit-test được) ---- */

/**
 * dot-530: field string chỉ nhận string hoặc number hữu hạn (id/zt số
 * thật từ upstream vẫn giữ) — mảng lồng/object/bool thành null/'' thay
 * vì cast `as string|null` nhận nguyên hoặc String() biến [['1']] -> '1'.
 */
const asStr = (v: unknown): string | null =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : null;
const asStrOrEmpty = (v: unknown): string => asStr(v) ?? '';

export interface ShortcutMenu {
  id: string;
  appId: string | null;
  menuName: string;
  menuUrl: string | null;
  px: number | null;
}

export function normalizeShortcutMenu(raw: unknown): ShortcutMenu {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: asStrOrEmpty(r.id ?? r.Id),
    appId: asStr(r.appId ?? r.AppId),
    menuName: asStrOrEmpty(r.menuName ?? r.MenuName),
    menuUrl: asStr(r.menuUrl ?? r.MenuUrl),
    px: typeof (r.px ?? r.Px) === 'number' ? ((r.px ?? r.Px) as number) : null,
  };
}

export interface RoleRow {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  px: number | null;
  zt: string | null;
  organizeId: string | null;
}

export function normalizeRole(raw: unknown): RoleRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const pick = (a: string, b: string) => r[a] ?? r[b] ?? null;
  return {
    id: asStrOrEmpty(pick('id', 'Id')),
    name: asStrOrEmpty(pick('name', 'Name')),
    code: asStr(pick('code', 'Code')),
    description: asStr(pick('description', 'Description')),
    px: typeof pick('px', 'Px') === 'number' ? (pick('px', 'Px') as number) : null,
    zt: asStr(pick('zt', 'Zt')),
    organizeId: asStr(pick('organizeId', 'OrganizeId')),
  };
}

export interface TreeNode {
  id: string;
  parentId: string | null;
  text: string;
  value: string | null;
  code: string | null;
  checkstate: number;
  showcheck: boolean;
  isexpand: boolean;
  ex3: string | null;
  children: TreeNode[];
}

export function normalizeTreeNode(raw: unknown): Omit<TreeNode, 'children'> {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: asStrOrEmpty(r.id),
    parentId: asStr(r.parentId),
    text: asStrOrEmpty(r.text),
    value: asStr(r.value),
    code: asStr(r.code ?? r.Code),
    checkstate: typeof r.checkstate === 'number' ? r.checkstate : 0,
    showcheck: r.showcheck === true,
    isexpand: r.isexpand === true,
    ex3: asStr(r.ex3 ?? r.Ex3),
  };
}

/** Dựng cây từ danh sách phẳng parentId (gốc TreeViewJson); node mồ côi thành root. */
export function buildTree(flat: Array<Omit<TreeNode, 'children'>>): TreeNode[] {
  const byId = new Map<string, TreeNode>();
  for (const n of flat) byId.set(n.id, { ...n, children: [] });
  const roots: TreeNode[] = [];
  for (const n of byId.values()) {
    const parent = n.parentId ? byId.get(n.parentId) : undefined;
    if (parent && parent.id !== n.id) parent.children.push(n);
    else roots.push(n);
  }
  return roots;
}

/** Id các node đang check (checkstate=1) — dùng cho cây quyền/chọn người dùng. */
export function checkedIds(flat: Array<Omit<TreeNode, 'children'>>): string[] {
  return flat.filter((n) => n.showcheck && n.checkstate === 1).map((n) => n.id);
}

export interface NoticeRow {
  id: string;
  title: string;
  content: string | null;
  sendFrom: string | null;
  recipient: string | null;
  noticeStu: number | null;
  createTime: string | null;
}

export function normalizeNotice(raw: unknown): NoticeRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const pick = (...keys: string[]) => {
    for (const k of keys) if (r[k] !== undefined && r[k] !== null) return r[k];
    return null;
  };
  return {
    id: asStrOrEmpty(pick('id', 'Id', 'queueId', 'QueueId')),
    title: asStrOrEmpty(pick('title', 'Title', 'msgTitle', 'MsgTitle', 'subject')),
    content: asStr(pick('content', 'Content', 'msgContent', 'MsgContent')),
    sendFrom: asStr(pick('sendFrom', 'SendFrom')),
    recipient: asStr(pick('recipient', 'Recipient')),
    noticeStu: typeof pick('noticeStu', 'NoticeStu') === 'number' ? (pick('noticeStu', 'NoticeStu') as number) : null,
    createTime: asStr(pick('createTime', 'CreateTime', 'sendTime', 'SendTime')),
  };
}

/**
 * dot-1419: điều kiện đánh dấu đã đọc đúng gốc .NET SSO
 * (Notice/Index.cshtml noticeReadProc): chỉ khi có id và
 * NoticeStu == Send (1) — UnSend 0 / Read 2 / Wait 9 / null / lạ đều không.
 * Gốc không gate theo hướng thư (msgtype 1/2/999) hay role
 * (IsHospAdministrator chỉ thêm option msgtype 999); backend
 * NoticeStuModify(Read) cũng không guard trạng thái nên gate nằm ở FE.
 */
export function canMarkNoticeRead(row: Pick<NoticeRow, 'id' | 'noticeStu'>): boolean {
  return !!row.id && row.noticeStu === 1;
}

/** Cỡ trang thông báo (dot-2036): trước đây cố định offset 0/limit 50
 * nên thông báo thứ 51+ không xem được dù tổng số hiện đúng. */
export const NOTICE_PAGE_SIZE = 50;

/** Số trang thông báo từ tổng thật; tổng hỏng/âm lùi 1 trang. */
export function noticePageCount(total: number, pageSize = NOTICE_PAGE_SIZE): number {
  const size = Number.isFinite(pageSize) && pageSize > 0 ? Math.trunc(pageSize) : NOTICE_PAGE_SIZE;
  if (!Number.isFinite(total) || total <= 0) return 1;
  return Math.max(1, Math.ceil(Math.trunc(total) / size));
}

/** Kẹp trang yêu cầu vào [1, số trang] — trang hỏng lùi 1. */
export function clampNoticePage(page: number, total: number, pageSize = NOTICE_PAGE_SIZE): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(1, Math.trunc(page)), noticePageCount(total, pageSize));
}

/** Cỡ trang vai trò (dot-2037): trước đây RoleClient cố định page 1/
 * rows 100 và bỏ qua records nên vai trò thứ 101+ không xem/sửa được,
 * dòng "Tổng số" lại hiện số dòng của trang đầu như tổng thật. Backend
 * GetRoleGridJson Skip/Take theo page/rows + records = tổng sau lọc. */
export const ROLE_PAGE_SIZE = 100;

/** Số trang vai trò từ tổng thật; tổng hỏng/âm lùi 1 trang. */
export function rolePageCount(total: number): number {
  return noticePageCount(total, ROLE_PAGE_SIZE);
}

/** Kẹp trang vai trò vào [1, số trang] — trang hỏng lùi 1. */
export function clampRolePage(page: number, total: number): number {
  return clampNoticePage(page, total, ROLE_PAGE_SIZE);
}

/** Tổng vai trò từ records gốc; records vắng/hỏng/nhỏ hơn số dòng đã
 * nhận thì lùi số dòng thật, không hiện tổng nhỏ hơn dữ liệu đang thấy. */
export function roleTotal(records: unknown, rowCount: number): number {
  const rows = Number.isFinite(rowCount) && rowCount > 0 ? Math.trunc(rowCount) : 0;
  const rec = typeof records === 'number' && Number.isFinite(records) && records > 0
    ? Math.trunc(records)
    : 0;
  return Math.max(rec, rows);
}

export function noticeStuLabel(stu: number | null): string {
  switch (stu) {
    case 0: return 'Chưa gửi';
    case 1: return 'Đã gửi';
    case 2: return 'Đã đọc';
    case 9: return 'Chờ xử lý';
    default: return stu === null ? '—' : `Không rõ (${stu})`;
  }
}

/** dot-193: nhật ký hệ thống Sys_Log (BaseAPI GetSysLogGridJson) + che secret trong Description. */
export function redactLogDescription(v: string | null): string | null {
  if (!v) return v;
  return v
    // dot-530: dạng JSON {"password":"..."} / {'token': '...'} — dấu nháy
    // quanh key/value làm regex thường trượt, secret lọt nguyên.
    .replace(
      /(["'](?:password|passwd|pwd|token|secret|appsecret|authorization)["']\s*:\s*["'])[^"']*(["'])/gi,
      '$1***$2',
    )
    // dot-530: "Authorization: Bearer <token>" phải che cả token, không
    // chỉ che chữ Bearer như regex generic bên dưới.
    .replace(/\bAuthorization\b(\s*[:=]\s*)Bearer\s+\S+/gi, 'Authorization$1Bearer ***')
    // (?!Bearer\b): không che tiếp chữ Bearer vừa giữ ở rule trên.
    .replace(/\b(password|passwd|pwd|mat\s*khau|token|secret|appsecret|authorization)\b(\s*[:=]\s*)(?!Bearer\b)\S+/gi, '$1$2***')
    .replace(/\bBearer\s+\S+/gi, 'Bearer ***');
}

export interface SysLogRow {
  id: string; date: string | null; account: string | null; nickName: string | null;
  moduleName: string | null; type: string | null; ipAddress: string | null;
  result: boolean | null; description: string | null;
}

export function normalizeSysLog(raw: unknown): SysLogRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const pick = (a: string, b: string) => r[a] ?? r[b] ?? null;
  const asLogStr = (v: unknown): string | null => {
    const str = asStr(v);
    return str === '' ? null : str;
  };
  const result = pick('result', 'Result');
  return {
    id: asStrOrEmpty(pick('id', 'Id')), date: asLogStr(pick('date', 'Date')),
    account: asLogStr(pick('account', 'Account')), nickName: asLogStr(pick('nickName', 'NickName')),
    moduleName: asLogStr(pick('moduleName', 'ModuleName')), type: asLogStr(pick('type', 'Type')),
    ipAddress: asLogStr(pick('ipAddress', 'IPAddress')),
    result: typeof result === 'boolean' ? result : null,
    description: redactLogDescription(asLogStr(pick('description', 'Description'))),
  };
}

export function normalizeSysLogGrid(raw: unknown) {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rowsRaw = Array.isArray(r.rows) ? r.rows : [];
  return {
    rows: rowsRaw.map(normalizeSysLog),
    total: typeof r.total === 'number' ? r.total : 1,
    page: typeof r.page === 'number' ? r.page : 1,
    records: typeof r.records === 'number' ? r.records : rowsRaw.length,
  };
}
