import { createHash } from 'node:crypto';
import { mrmsApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { stripSensitiveDeep } from './mrms-parity-shape';

/**
 * dot-153 — client BFF gọi MRMS.API 5331 (endpoint parity bọc controller gốc
 * MRMS Web). Token: Auth/GetToken bằng tài khoản dịch vụ svc-nextjs (mẫu CIS
 * dot-76; GetToken MRMS.API kiểm credential thật qua BaseAPI CheckPwd),
 * TokenType "OR" nhất quán lúc cấp/lúc gọi, token GUID Redis TTL 20 phút
 * trượt, chỉ giữ trong bộ nhớ server-side.
 * OrganizeId/UserCode/rygh lấy từ session đăng nhập thật (BFF truyền xuống);
 * cookie OR_newtouch_loginuserkey_2016 mang token phiên SSO để
 * OperatorProvider phía .NET resolve CreatorCode đúng user thật (mẫu PDS).
 */

export const MRMS_TOKEN_TYPE = 'MR';
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export class ParityError extends Error {
  code: number | string;
  constructor(message: string, code: number | string) {
    super(message);
    this.code = code;
  }
}

/**
 * dot-466 — message lỗi envelope MRMS.API: ưu tiên sub_msg/msg nghiệp vụ
 * (vd updateRecordStu FailedException "Không tìm thấy thông tin bệnh nhân.");
 * khi backend chỉ trả sub_code (ArgumentsRequired/Timestamp thiếu, sub_msg
 * null phía CommonExecute) thì giữ sub_code trong message thay vì chỉ còn
 * "mã 40004" (BFF route chỉ trả chuỗi error, ParityError.code bị bỏ ở đó).
 * sub_msg toàn khoảng trắng coi như trống.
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

export function formatMrmsTimestamp(d = new Date()): string {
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
  const res = await fetch(`${mrmsApiUrl()}/api/Auth/GetToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      Account: svcNextjsAccount(),
      Password: passwordMd5,
      TokenType: MRMS_TOKEN_TYPE,
      Timestamp: formatMrmsTimestamp(),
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

export async function getMrmsToken(): Promise<string> {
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
    // dot-527: __proto__ gán qua out[k] sẽ đặt prototype thay vì own
    // property — loại cùng identity (case-variant identity đã so lowercase).
    if (k.toLowerCase() === '__proto__') continue;
    if (PARITY_IDENTITY_KEYS.has(k.toLowerCase())) continue;
    out[k] = sanitizeParityValue(v);
  }
  return out;
}

/** dot-527: đệ quy cả mảng lồng mảng (carry dot-510/519), primitive giữ nguyên. */
function sanitizeParityValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((item) => sanitizeParityValue(item));
  if (v && typeof v === 'object') {
    return sanitizeParityParams(v as Record<string, unknown>);
  }
  return v;
}

/** Envelope body chuẩn MRMS.API cho endpoint parity. */
export function parityEnvelope(
  operator: ParityOperator,
  token: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    Token: token,
    TokenType: MRMS_TOKEN_TYPE,
    Timestamp: formatMrmsTimestamp(),
    OrganizeId: operator.organizeId || DEMO_ORGANIZE_ID,
    TopOrganizeId: operator.topOrganizeId || operator.organizeId || DEMO_ORGANIZE_ID,
    UserCode: operator.userCode || '',
    rygh: operator.userCode || '',
    ...sanitizeParityParams(extra),
  };
}

/**
 * Field nhạy cảm không trả ra browser: denylist dùng chung dot-1341
 * (mrms-parity-shape) gồm sfzh/cardno/zjh cũ + OrganizeId/JKKH/PATID/
 * DH/LXRDH/địa chỉ — payload BasyVO/record trước đây vẫn chứa các trường
 * này dù lưới rỗng. Đệ quy, không phân biệt hoa/thường.
 */
export function stripSensitive<T>(data: T): T {
  return stripSensitiveDeep(data);
}

/** Gọi 1 endpoint parity, trả `data` đã strip field nhạy cảm. */
export async function callParity<T = unknown>(
  operator: ParityOperator,
  path: string,
  extra: Record<string, unknown> = {},
  ssoLoginToken?: string | null,
): Promise<T> {
  const token = await getMrmsToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (ssoLoginToken) {
    headers.Cookie = `MR_newtouch_loginuserkey_2016=${encodeURIComponent(ssoLoginToken)}`;
  }
  const res = await fetch(`${mrmsApiUrl()}${path}`, {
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
 * dot-2178 (partial-fix131, verify171): bỏ lọc lặng/fallback/Math.max
 * của dot-2111, fail-closed theo spec trực tiếp MRMS.API
 * ParityDtos.ParityPaging + Pagination.cs (BFF /api/mrms/parity chỉ
 * passthrough data sau stripSensitive, không đổi kiểu; UI ParityGrid
 * luôn gửi page >= 1, rows 20):
 * - PageResult {rows,total,page,records}: rows là List bản ghi,
 *   records int tổng bản ghi, total int tổng SỐ TRANG =
 *   ceil(records / rows-trang) (0 khi records 0), page int >= 1.
 *   Payload thành công luôn records >= rows.length và
 *   records = 0 <=> total = 0; trang vượt cuối (rows rỗng,
 *   records > 0, page > total) hợp lệ.
 * - Grid1 {rows,page:1,records:1,total:1} (GetZdGridList/
 *   GetOpGridList/GetPagintionZdList/GetPagintionSSList): records
 *   là placeholder, tổng thật là số dòng đã tải (mẫu parityTotalOf
 *   dot-2176) — chuẩn hóa records = rows.length, total = 1 trang
 *   (0 khi rỗng thật); chữ ký này trùng PageResult 1 bản ghi nên
 *   kết quả như nhau ở trường hợp đó.
 * Trước đây data null/mảng/chuỗi, rows thiếu/không phải mảng, dòng
 * rác bị lọc, total/page/records hỏng lùi fallback, records <
 * rows.length nâng bằng Math.max đều bị nuốt thành lưới
 * rỗng/thiếu/tổng giả. Lệch spec -> ném lỗi tường minh (mẫu
 * sso-admin normalizeGrid dot-2163); rỗng thật giữ nguyên.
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
  // Grid1 placeholder: tổng thật là dòng đã tải, không giữ records 1 giả.
  if (records === 1 && total === 1 && page === 1) {
    return { rows, total: rows.length === 0 ? 0 : 1, page, records: rows.length };
  }
  if (records < rows.length) throw badGrid();
  if ((records === 0) !== (total === 0)) throw badGrid();
  return { rows, total, page, records };
}

export function asArray<T = Record<string, unknown>>(data: unknown): T[] {
  // dot-2178: mảng trần endpoint list (getFeeTree/GetFeeOne/...);
  // không phải mảng/dòng rác -> lỗi tường minh, [] thật giữ nguyên.
  return objectRows<T>(data);
}
