import { createHash } from 'node:crypto';
import { orApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';

/**
 * dot-152 — client BFF gọi OR.API 5331 (endpoint parity bọc controller gốc
 * OR Web). Token: Auth/GetToken bằng tài khoản dịch vụ svc-nextjs (mẫu CIS
 * dot-76; GetToken OR.API kiểm credential thật qua BaseAPI CheckPwd),
 * TokenType "OR" nhất quán lúc cấp/lúc gọi, token GUID Redis TTL 20 phút
 * trượt, chỉ giữ trong bộ nhớ server-side.
 * OrganizeId/UserCode/rygh lấy từ session đăng nhập thật (BFF truyền xuống);
 * cookie OR_newtouch_loginuserkey_2016 mang token phiên SSO để
 * OperatorProvider phía .NET resolve CreatorCode đúng user thật (mẫu PDS).
 */

export const OR_TOKEN_TYPE = 'OR';
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export class ParityError extends Error {
  code: number | string;
  constructor(message: string, code: number | string) {
    super(message);
    this.code = code;
  }
}

/**
 * dot-464 — message lỗi envelope OR.API: ưu tiên sub_msg/msg nghiệp vụ;
 * khi backend chỉ trả sub_code (vd ArgumentsRequired/Timestamp thiếu,
 * sub_msg null phía CommonExecute) thì giữ sub_code trong message thay vì
 * chỉ còn "mã 40004" (BFF route chỉ trả chuỗi error, ParityError.code bị
 * bỏ ở đó). sub_msg toàn khoảng trắng coi như trống.
 */
export function parityErrorMessage(
  json: { code?: number; sub_code?: string | null; sub_msg?: string | null; msg?: string | null },
  fallback?: string,
): string {
  const detail = json.sub_msg?.trim() || json.msg?.trim();
  if (detail) return detail;
  const subCode = json.sub_code?.trim();
  if (subCode) return `API gốc lỗi ${subCode} (mã ${json.code ?? 'không rõ'})`;
  return fallback ?? `API gốc lỗi mã ${json.code ?? 'không rõ'}`;
}

export interface ParityOperator {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  userCode?: string | null;
}

export function formatOrTimestamp(d = new Date()): string {
  // dot-2050: Timestamp envelope là giờ tường naive (không múi giờ)
  // — gốc .NET gửi DateTime.Now trên server bệnh viện (ICT), backend
  // chỉ bắt buộc có Timestamp, không kiểm cửa sổ lệch giờ (mẫu Herp
  // dot-1693). Getter local trên container UTC lệch -7 giờ; nay quy
  // instant về Asia/Ho_Chi_Minh, giữ nguyên định dạng. Date invalid
  // fallback giờ hiện tại thay chuỗi NaN (mẫu Sett dot-1637).
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(safe).map((p) => [p.type, p.value]),
  );
  const hour = String(Number(parts.hour) % 24).padStart(2, '0');
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
}

const TOKEN_TTL_MS = 20 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;
let cachedToken: { token: string; expiresAtMs: number } | null = null;

async function fetchToken(): Promise<string> {
  const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
  const res = await fetch(`${orApiUrl()}/api/Auth/GetToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      Account: svcNextjsAccount(),
      Password: passwordMd5,
      TokenType: OR_TOKEN_TYPE,
      Timestamp: formatOrTimestamp(),
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new ParityError(`API gốc trả HTTP ${res.status}`, `HTTP_${res.status}`);
  const json = (await res.json()) as {
    code?: number;
    sub_code?: string | null;
    sub_msg?: string | null;
    msg?: string | null;
    data?: { token?: string };
  };
  if (json.code !== 10000 || !json.data?.token) {
    throw new ParityError(
      parityErrorMessage(json, 'Không lấy được mã truy cập API gốc'),
      json.sub_code || json.code || 'UNKNOWN',
    );
  }
  return json.data.token;
}

export async function getOrToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAtMs - Date.now() > TOKEN_REFRESH_BEFORE_MS) {
    cachedToken.expiresAtMs = Date.now() + TOKEN_TTL_MS;
    return cachedToken.token;
  }
  const token = await fetchToken();
  cachedToken = { token, expiresAtMs: Date.now() + TOKEN_TTL_MS };
  return token;
}


/** Trường identity/envelope client không được khai (dot-244: đệ quy + không phân biệt hoa/thường). */
const PARITY_IDENTITY_KEYS = new Set([
  'appid', 'token', 'tokentype', 'timestamp',
  'organizeid', 'toporganizeid', 'usercode', 'rygh', 'creatorcode', 'lastmodifiercode',
]);

export function sanitizeParityParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    const lower = k.toLowerCase();
    // dot-526: loại __proto__ để không gán qua setter prototype của `out`;
    // identity giữ nguyên kiểm mọi case như dot-244.
    if (lower === '__proto__' || PARITY_IDENTITY_KEYS.has(lower)) continue;
    out[k] = sanitizeParityValue(v);
  }
  return out;
}

/** dot-526: đệ quy cả mảng lồng mảng ([[{OrganizeId:…}]] không lọt identity). */
function sanitizeParityValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((item) => sanitizeParityValue(item));
  if (v && typeof v === 'object') {
    return sanitizeParityParams(v as Record<string, unknown>);
  }
  return v;
}

/** Envelope body chuẩn OR.API cho endpoint parity. */
export function parityEnvelope(
  operator: ParityOperator,
  token: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    Token: token,
    TokenType: OR_TOKEN_TYPE,
    Timestamp: formatOrTimestamp(),
    OrganizeId: operator.organizeId || DEMO_ORGANIZE_ID,
    TopOrganizeId: operator.topOrganizeId || operator.organizeId || DEMO_ORGANIZE_ID,
    UserCode: operator.userCode || '',
    rygh: operator.userCode || '',
    ...sanitizeParityParams(extra),
  };
}

/**
 * Field nhạy cảm không trả ra browser (mẫu CIS strip zjh/sfzh/cardno).
 * dot-1339: so khớp không phân biệt hoa/thường như MRMS (VO PascalCase
 * Sfzh/CardNo không lọt) và bổ sung organizeid/toporganizeid (khóa kỹ thuật
 * lộ qua LookupPanel render mọi scalar: PatListVO/ApplyVO/ArrangeListVO/
 * RegistrationListVO/OpApplySubmitDTO đều có OrganizeId), birth/csrq (ngày
 * sinh PatListVO/ApplyVO) và lxrdh (điện thoại liên hệ PatListVO) + sfzhm
 * như MRMS. Không cột khai báo nào của web-or dùng các field này (tuổi nl,
 * giới xb, tên liên hệ lxr/lxrgx giữ nguyên) nên strip ở BFF không giết cột
 * nghiệp vụ, đồng thời chặn cả payload lẫn hiển thị LookupPanel.
 */
const SENSITIVE_FIELDS = new Set([
  'sfzh', 'sfz', 'sfzhm', 'cardno', 'zjh',
  'organizeid', 'toporganizeid',
  'birth', 'csrq', 'lxrdh',
]);

/**
 * dot-1395: trường chết của zy_brxxk (PatListVO sfqj bool?/gdxmzxrq
 * DateTime?) — truy toàn repo: doc-comment entity/VO chỉ lặp lại tên
 * trường, không colModel/form/nhãn gốc nào; nơi ghi duy nhất là
 * ety.sfqj=null (EMR ZybrjbxxDmnService đồng bộ), các gán còn lại đều
 * comment-out (CIS EntryRegistration, EMR gdxmzxrq) hoặc copy nguyên
 * trạng (EMR Repo/Controller); sfqj chỉ được cast thành brzt ở CIS/EMR
 * (alias trạng thái điều dưỡng, không phải nhãn của chính sfqj).
 * Không nghĩa chắc chắn thì không khai cột/bịa nhãn (dot-1365 residual)
 * và cũng không để payload BFF mang field vô nghĩa ra browser: strip
 * tại đây (mọi callParity, gồm GetPatInfo/GetPatInfobyzyh). Nếu sau này
 * vendor/hospital xác nhận nghĩa + có nơi ghi thật, gỡ khỏi set này và
 * khai cột kèm nhãn gốc.
 */
const DEAD_FIELDS = new Set(['sfqj', 'gdxmzxrq']);

export function stripSensitive<T>(data: T): T {
  if (Array.isArray(data)) return data.map((d) => stripSensitive(d)) as T;
  if (data && typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      // dot-526: case-insensitive (SFZH/CardNo không lọt) + loại __proto__.
      if (lower === '__proto__' || SENSITIVE_FIELDS.has(lower) || DEAD_FIELDS.has(lower)) continue;
      out[k] = stripSensitive(v);
    }
    return out as T;
  }
  return data;
}

/** Gọi 1 endpoint parity, trả `data` đã strip field nhạy cảm. */
export async function callParity<T = unknown>(
  operator: ParityOperator,
  path: string,
  extra: Record<string, unknown> = {},
  ssoLoginToken?: string | null,
): Promise<T> {
  const token = await getOrToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (ssoLoginToken) {
    headers.Cookie = `OR_newtouch_loginuserkey_2016=${encodeURIComponent(ssoLoginToken)}`;
  }
  const res = await fetch(`${orApiUrl()}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(parityEnvelope(operator, token, extra)),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new ParityError(`API gốc trả HTTP ${res.status}`, `HTTP_${res.status}`);
  const json = (await res.json()) as {
    code?: number;
    sub_code?: string | null;
    sub_msg?: string | null;
    msg?: string | null;
    data?: unknown;
  };
  if (json.code !== 10000) {
    // Token hết hạn phía server: bỏ cache để lần gọi sau xin lại.
    if (json.sub_code === 'TOKEN_IS_EXPIRED' || json.sub_code === 'TOKEN_IS_REQUIRED') {
      cachedToken = null;
    }
    throw new ParityError(
      parityErrorMessage(json),
      json.sub_code || json.code || 'UNKNOWN',
    );
  }
  return stripSensitive(json.data) as T;
}

export interface ParityGrid<T = Record<string, unknown>> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

/**
 * dot-2179 (partial-fix132, verify172): bỏ lọc lặng/fallback/Math.max
 * của dot-2111, fail-closed theo spec trực tiếp OR.API (callParity chỉ
 * stripSensitive, không đổi kiểu; caller thật duy nhất là dashboard):
 * - OpArrangement/GetGridList: data = { rows: IList<ArrangeListVO>,
 *   total: list.Count, page: 1, records: list.Count } — total/records
 *   int >= 0, page int >= 1, records >= rows.length và records = 0
 *   <=> total = 0 (rỗng thật 0/0; bất biến này cũng đúng Pagination.cs
 *   nên lưới phân trang/trang vượt cuối rows rỗng records > 0 vẫn giữ).
 * - ORPatient/ORPatList: data = IList<RegistrationListVO> mảng trần.
 * Trước đây data null/mảng/chuỗi, rows thiếu/không phải mảng, dòng rác
 * bị lọc, total/page/records hỏng lùi fallback, records < rows.length
 * nâng bằng Math.max đều bị nuốt thành lưới rỗng/thiếu/tổng giả (đếm
 * ca hôm nay/lịch sắp xếp trên dashboard). Lệch spec -> ném lỗi tường
 * minh để caller hiện ErrorState (mẫu mrms-api dot-2178); rỗng thật
 * giữ nguyên.
 */
const badGrid = () => new Error('Dữ liệu lưới trả về không đúng định dạng');
const objectRows = <T>(v: unknown): T[] => {
  if (!Array.isArray(v)) throw badGrid();
  for (const row of v) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw badGrid();
  }
  return v as T[];
};

export function normalizeGrid<T = Record<string, unknown>>(data: unknown): ParityGrid<T> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw badGrid();
  const d = data as { rows?: unknown; total?: unknown; page?: unknown; records?: unknown };
  const rows = objectRows<T>(d.rows);
  const count = (v: unknown, min: number): number => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min) throw badGrid();
    return v;
  };
  const total = count(d.total, 0);
  const page = count(d.page, 1);
  const records = count(d.records, 0);
  if (records < rows.length) throw badGrid();
  if ((records === 0) !== (total === 0)) throw badGrid();
  return { rows, total, page, records };
}

export function asArray<T = Record<string, unknown>>(data: unknown): T[] {
  // dot-2179: mảng trần ORPatList; không phải mảng/dòng rác -> lỗi
  // tường minh, [] thật giữ nguyên (không đếm thiếu lặng).
  return objectRows<T>(data);
}
