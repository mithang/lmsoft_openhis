/** dot-142 — normalize thuần dùng chung server/client (unit-test được). */
/* ---- Normalize thuần (unit-test được) ---- */

/**
 * dot-530: field string chỉ nhận string hoặc number hữu hạn (id/zt số
 * thật từ upstream vẫn giữ) — mảng lồng/object/bool thành null/'' thay
 * vì cast `as string|null` nhận nguyên hoặc String() biến [['1']] -> '1'.
 */
/**
 * dot-2068 (residual verify63, mẫu dot-2064/2067): alias đầu rác
 * (mảng/object/bool), chỉ-khoảng-trắng hoặc mã 'Infinity'/'NaN'
 * dạng chữ từng chặn alias thật phía sau qua `??` (id ['m1'] + Id
 * 'm1' thành id '' mất node/dòng, organizeId object chặn
 * OrganizeId thật). pickId: mã chuỗi trim/số hữu hạn, không
 * Infinity/NaN dạng chữ. pickName: tên/nhãn trim. pickVerbatim:
 * nội dung/mô tả giữ nguyên văn, chỉ bỏ qua alias trắng/rác.
 * pickIntNumber (dot-2100): px/checkstate/noticeStu Infinity/NaN/
 * chuỗi/lẻ ở khóa đầu lùi alias thật.
 */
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
const pickIdOrEmpty = (...values: unknown[]): string => pickId(...values) ?? '';
function pickName(...values: unknown[]): string | null {
  for (const v of values) {
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return null;
}
const pickNameOrEmpty = (...values: unknown[]): string => pickName(...values) ?? '';
function pickVerbatim(...values: unknown[]): string | null {
  for (const v of values) {
    if (typeof v === 'string' && v.trim() !== '') return v;
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return null;
}
/**
 * dot-2100 (partial-fix55): px/checkstate/noticeStu + total/page/
 * records lưới SysLog đều là int ở backend (SysShortcutMenuEntity/
 * SysModuleEntity px int?, SsoAdminController checkstate int,
 * NoticeStu cast (int)NoticeStuEnum, Lib.Base Pagination
 * records/total/page int?) nhưng pickFiniteNumber trần cho 1.5/-3
 * qua: px lẻ hiện thứ tự giả, noticeStu 1.5 thành "Không rõ (1.5)",
 * total 2.5/page -3/records -5 thành phân trang giả. Chỉ int hữu
 * hạn >= min mới nhận, alias đầu lẻ/âm lùi alias thật phía sau
 * như mẫu dot-2068; px/checkstate/noticeStu giữ int âm hợp lệ
 * của DB (min mặc định -Infinity), lưới truyền min 0/1.
 */
function pickIntNumber(min: number, ...values: unknown[]): number | null {
  for (const v of values) {
    if (typeof v === 'number' && Number.isSafeInteger(v) && v >= min) return v;
  }
  return null;
}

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
    id: pickIdOrEmpty(r.id, r.Id),
    appId: pickId(r.appId, r.AppId),
    menuName: pickNameOrEmpty(r.menuName, r.MenuName),
    menuUrl: pickName(r.menuUrl, r.MenuUrl),
    px: pickIntNumber(-Infinity, r.px, r.Px),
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
  return {
    id: pickIdOrEmpty(r.id, r.Id),
    name: pickNameOrEmpty(r.name, r.Name),
    code: pickId(r.code, r.Code),
    description: pickVerbatim(r.description, r.Description),
    px: pickIntNumber(-Infinity, r.px, r.Px),
    zt: pickId(r.zt, r.Zt),
    organizeId: pickId(r.organizeId, r.OrganizeId),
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
    id: pickIdOrEmpty(r.id),
    parentId: pickId(r.parentId),
    text: pickNameOrEmpty(r.text),
    value: pickId(r.value),
    code: pickId(r.code, r.Code),
    checkstate: pickIntNumber(-Infinity, r.checkstate) ?? 0,
    showcheck: r.showcheck === true,
    isexpand: r.isexpand === true,
    ex3: pickId(r.ex3, r.Ex3),
  };
}

/** Dựng cây từ danh sách phẳng parentId (gốc TreeViewJson); node mồ côi thành root. */
export function buildTree(flat: Array<Omit<TreeNode, 'children'>>): TreeNode[] {
  // dot-2068: node thiếu id (mã rác -> '') hoặc trùng id trước đây
  // bị Map nuốt mất khỏi cây; nay giữ mọi node, byId chỉ giữ node
  // đầu mỗi id để gắn con, node còn lại thành root như mồ côi.
  const nodes = flat.map((n) => ({ ...n, children: [] as TreeNode[] }));
  const byId = new Map<string, TreeNode>();
  for (const n of nodes) if (n.id !== '' && !byId.has(n.id)) byId.set(n.id, n);
  const roots: TreeNode[] = [];
  for (const n of nodes) {
    const parent = n.parentId ? byId.get(n.parentId) : undefined;
    if (parent && parent.id !== n.id) parent.children.push(n);
    else roots.push(n);
  }
  return roots;
}

/** Id các node đang check (checkstate=1) — dùng cho cây quyền/chọn người dùng. */
export function checkedIds(flat: Array<Omit<TreeNode, 'children'>>): string[] {
  // dot-2068: id trống (mã rác) không vào tập đã chọn gửi đi.
  return flat.filter((n) => n.showcheck && n.checkstate === 1 && n.id !== '').map((n) => n.id);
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
  const aliases = (...keys: string[]) => keys.map((k) => r[k]);
  return {
    id: pickIdOrEmpty(...aliases('id', 'Id', 'queueId', 'QueueId')),
    title: pickNameOrEmpty(...aliases('title', 'Title', 'msgTitle', 'MsgTitle', 'subject')),
    content: pickVerbatim(...aliases('content', 'Content', 'msgContent', 'MsgContent')),
    sendFrom: pickName(...aliases('sendFrom', 'SendFrom')),
    recipient: pickName(...aliases('recipient', 'Recipient')),
    noticeStu: pickIntNumber(-Infinity, ...aliases('noticeStu', 'NoticeStu')),
    createTime: pickId(...aliases('createTime', 'CreateTime', 'sendTime', 'SendTime')),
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

/* dot-2165: roleTotal fallback (records hỏng -> rows.length) đã gỡ;
 * tổng vai trò chỉ từ records đã qua ssoAdminGridState fail-closed. */

export function noticeStuLabel(stu: number | null): string {
  switch (stu) {
    case 0: return 'Chưa gửi';
    case 1: return 'Đã gửi';
    case 2: return 'Đã đọc';
    case 9: return 'Chờ xử lý';
    // dot-2068: Infinity/NaN runtime không hiện 'Không rõ (Infinity)'.
    default: return stu === null ? '—' : !Number.isFinite(stu) ? 'Không rõ' : `Không rõ (${stu})`;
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
  const result = r.result ?? r.Result;
  return {
    id: pickIdOrEmpty(r.id, r.Id), date: pickId(r.date, r.Date),
    account: pickName(r.account, r.Account), nickName: pickName(r.nickName, r.NickName),
    moduleName: pickName(r.moduleName, r.ModuleName), type: pickName(r.type, r.Type),
    ipAddress: pickName(r.ipAddress, r.IPAddress),
    result: typeof result === 'boolean' ? result : null,
    description: redactLogDescription(pickVerbatim(r.description, r.Description)),
  };
}

/**
 * dot-2164 (partial-fix118, residual verify157; mẫu web-mrms
 * dot-2163): lưới sso-admin fail-closed. Spec gốc
 * SsoAdminController (HIS.BaseAPI): GetSysLogGridJson rows =
 * list ?? new List, records = count(1) cùng điều kiện lọc, page
 * chuẩn hóa >= 1, total = ceil(records / rows-trang);
 * GetRoleGridJson rows = List<SysRoleEntity> Skip/Take (?? new
 * List), records = list.Count sau lọc, page = q.page (nullable),
 * total = ceil(records / q.rows) — route BFF chốt page/rows hợp lệ
 * (mặc định 1/ROLE_PAGE_SIZE, sai -> 400 như BodySchema mrqc/emr)
 * trước khi gọi nên page echo luôn >= 1. api-client chỉ trả
 * envelope.data khi BusResult code 10000 (Fail đã ném lỗi), nên
 * payload thành công luôn là object {rows: mảng object,
 * total/page/records int} với records >= rows.length, records = 0
 * <=> total = 0 + rows rỗng thật, trang vượt cuối hợp lệ. Trước
 * đây normalizeSysLogGrid nuốt payload lạ thành lưới rỗng/tổng giả
 * (rowsRaw [] + lọc dòng rác + fallback + Math.max) còn
 * GetRoleGridJson chuyển nguyên raw cho RoleClient tự nuốt
 * (raw?.rows ?? [] + roleTotal fallback). Lệch spec -> ném lỗi để
 * route trả 502 tường minh; [] thật giữ nguyên. Dòng vai trò
 * normalizeRole server-side (id/name/code/description/px/zt/
 * organizeId) — RoleClient normalizeRole lại idempotent.
 */
function normalizeSsoAdminGrid<T>(raw: unknown, mapRow: (r: unknown) => T) {
  const bad = () => new Error('Dữ liệu lưới trả về không đúng định dạng');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw bad();
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.rows)) throw bad();
  const rowsRaw: Record<string, unknown>[] = [];
  for (const row of r.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad();
    rowsRaw.push(row as Record<string, unknown>);
  }
  const count = (v: unknown, min: number): number => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min) throw bad();
    return v;
  };
  const total = count(r.total, 0);
  const page = count(r.page, 1);
  const records = count(r.records, 0);
  if (records < rowsRaw.length) throw bad();
  if ((records === 0) !== (total === 0)) throw bad();
  return { rows: rowsRaw.map(mapRow), total, page, records };
}

export function normalizeSysLogGrid(raw: unknown) {
  return normalizeSsoAdminGrid(raw, normalizeSysLog);
}

export function normalizeRoleGrid(raw: unknown) {
  return normalizeSsoAdminGrid(raw, normalizeRole);
}

/**
 * dot-2132 (partial-fix86): chốt lưới sso-admin phía client — BFF
 * /api/quan-tri/sso-admin trả {ok:true,data:{rows,total,page,records}}
 * đã normalizeSysLogGrid/normalizeRoleGrid server-side (rows object thật, total/page/records
 * int — Pagination.cs), nhưng component trước đây chỉ kiểm
 * !json.data rồi setGrid trần: rows không phải mảng vỡ render,
 * dòng null/số/chuỗi thành dòng trắng giả/crash getRowKey, total/
 * records âm-lẻ-chuỗi-Infinity hiện thô "Tổng số: -5 dòng · trang
 * 2.5/-2", records nhỏ hơn dòng thật thành tổng giả (mẫu
 * drugDictPageState dot-2129 + pagedGridState herp dot-2108).
 * Sai shape -> null để component hiện lỗi, không rỗng giả; giá
 * trị thật giữ nguyên (total/records 0 khi rỗng, page thật).
 * File thuần (không import server) để client component dùng được.
 *
 * dot-2165 (partial-fix119, residual verify158): BFF normalizeSsoAdminGrid
 * đã fail-closed (web-sso dot-2164; web-mrms dot-2163,
 * web-mrqc/web-emr dot-2164) nên payload ok:true đúng spec luôn là object
 * {rows: mảng dòng object id string (normalizeSysLog/Role),
 * total/page/records safe-int, records >= rows.length,
 * records = 0 <=> total = 0}, []+total:0+records:0 là rỗng thật
 * và trang vượt cuối (rows rỗng, records > 0, page > total) hợp
 * lệ. Validator client trước đây vẫn lọc dòng rác/id rác thành
 * thiếu/rỗng giả và fallback total/page/records hỏng (Math.max,
 * trang yêu cầu, rows.length) thành tổng/trang giả khi BFF lạ.
 * Nay lệch spec -> null để component hiện lỗi tường minh, không
 * lọc/fallback lặng; tham số trang yêu cầu giữ cho tương thích
 * call-site nhưng không còn dùng làm fallback.
 */
export interface SsoAdminGridState<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

export function ssoAdminGridState<T>(
  data: unknown,
  _requestedPage: unknown = 1,
): SsoAdminGridState<T> | null {
  // dot-2167: giữ chữ ký call-site (dot-2165) nhưng không fallback
  // theo trang yêu cầu; void để qua ESLint no-unused-vars khi build.
  void _requestedPage;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) return null;
  const rows: T[] = [];
  for (const row of d.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    // id spec BFF là string (normalizeSysLog/Role); id số/object/
    // mảng/thiếu là BFF lệch shape, không ép ''/String(id) lặng.
    if (typeof (row as Record<string, unknown>).id !== 'string') return null;
    rows.push(row as T);
  }
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const total = safeInt(d.total, 0);
  const page = safeInt(d.page, 1);
  const records = safeInt(d.records, 0);
  if (total === null || page === null || records === null) return null;
  if (records < rows.length) return null;
  if ((records === 0) !== (total === 0)) return null;
  return { rows, total, page, records };
}
