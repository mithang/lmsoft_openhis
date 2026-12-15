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

export function noticeStuLabel(stu: number | null): string {
  switch (stu) {
    case 0: return 'Chưa gửi';
    case 1: return 'Đã gửi';
    case 2: return 'Đã đọc';
    case 9: return 'Chờ xử lý';
    default: return stu === null ? '—' : String(stu);
  }
}
