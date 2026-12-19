/** dot-142 — normalize thuần dùng chung server/client (unit-test được). */
/* ---- Normalize thuần (unit-test được) ---- */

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
    id: String(r.id ?? r.Id ?? ''),
    appId: (r.appId ?? r.AppId ?? null) as string | null,
    menuName: String(r.menuName ?? r.MenuName ?? ''),
    menuUrl: (r.menuUrl ?? r.MenuUrl ?? null) as string | null,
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
    id: String(pick('id', 'Id') ?? ''),
    name: String(pick('name', 'Name') ?? ''),
    code: pick('code', 'Code') as string | null,
    description: pick('description', 'Description') as string | null,
    px: typeof pick('px', 'Px') === 'number' ? (pick('px', 'Px') as number) : null,
    zt: pick('zt', 'Zt') as string | null,
    organizeId: pick('organizeId', 'OrganizeId') as string | null,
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
    id: String(r.id ?? ''),
    parentId: (r.parentId as string | null) ?? null,
    text: String(r.text ?? ''),
    value: (r.value as string | null) ?? null,
    code: (r.code ?? r.Code ?? null) as string | null,
    checkstate: typeof r.checkstate === 'number' ? r.checkstate : 0,
    showcheck: r.showcheck === true,
    isexpand: r.isexpand === true,
    ex3: (r.ex3 ?? r.Ex3 ?? null) as string | null,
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
    id: String(pick('id', 'Id', 'queueId', 'QueueId') ?? ''),
    title: String(pick('title', 'Title', 'msgTitle', 'MsgTitle', 'subject') ?? ''),
    content: pick('content', 'Content', 'msgContent', 'MsgContent') as string | null,
    sendFrom: pick('sendFrom', 'SendFrom') as string | null,
    recipient: pick('recipient', 'Recipient') as string | null,
    noticeStu: typeof pick('noticeStu', 'NoticeStu') === 'number' ? (pick('noticeStu', 'NoticeStu') as number) : null,
    createTime: pick('createTime', 'CreateTime', 'sendTime', 'SendTime') as string | null,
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
    .replace(/\b(password|passwd|pwd|mat\s*khau|token|secret|appsecret|authorization)\b(\s*[:=]\s*)\S+/gi, '$1$2***')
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
  const asStr = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
  const result = pick('result', 'Result');
  return {
    id: String(pick('id', 'Id') ?? ''), date: asStr(pick('date', 'Date')),
    account: asStr(pick('account', 'Account')), nickName: asStr(pick('nickName', 'NickName')),
    moduleName: asStr(pick('moduleName', 'ModuleName')), type: asStr(pick('type', 'Type')),
    ipAddress: asStr(pick('ipAddress', 'IPAddress')),
    result: typeof result === 'boolean' ? result : null,
    description: redactLogDescription(asStr(pick('description', 'Description'))),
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
