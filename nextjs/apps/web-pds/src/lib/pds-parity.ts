import { pdsApiUrl } from './env';
import { DEMO_ORGANIZE_ID, formatPdsTimestamp, getAppToken, PDS_APP_ID } from './pds-api';

/**
 * dot-150 — client BFF gọi các endpoint parity mới của PDS.API
 * (AntibioticType/PharmacyWindow/MedicineStorageIOMode/Dictionaries/
 * PharmacyDepartment/HospitalizationPharmacy/Pharmacy/SysMedicine + các
 * controller kho/mua hàng/chứng từ/báo cáo bổ sung trong vòng này).
 * Token: đường hiện tại đang chạy — app-token AppId "PDS" → "API.Manage"
 * qua AuthCenter 8015, Bearer, KHÔNG kèm TokenType (kèm → 40004).
 * #106 friend row His.NextJS→PDS chưa có quyết user nên không đổi đường token.
 * OrganizeId/UserCode lấy từ session đăng nhập thật (BFF truyền xuống);
 * PDS.API ghi đè organizeId client ở các action parity.
 */

/** Lỗi nghiệp vụ từ PDS.API — giữ nguyên thông điệp tiếng Việt (sub_msg). */
export class ParityError extends Error {
  code: number | string;
  constructor(message: string, code: number | string) {
    super(message);
    this.code = code;
  }
}

export interface ParityOperator {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  userCode?: string | null;
  /** Sys_User.Id của phiên — chỉ chèn cho endpoint danh sách kho theo user. */
  userId?: string | null;
}

/**
 * dot-1487 — endpoint danh sách kho theo user (đã allowlist dot-151):
 * backend đọc req.userId (Sys_User.Id) để lọc Sys_UserYfbm. BFF chèn từ
 * session và chặn client tự khai userId (xem PARITY_IDENTITY_KEYS) — không
 * xem được danh sách kho của tài khoản khác. Chỉ chèn đúng endpoint này,
 * không đổi payload các action ghi khác.
 */
export const USER_YFBM_LIST_ENDPOINT = '/api/PharmacyDrugStorage/PharmacyDepartmentList';


/**
 * Trường identity/envelope client không được khai (dot-244: đệ quy + không
 * phân biệt hoa/thường). dot-525: chặn thêm khóa prototype — gán
 * `out['__proto__']` sẽ đổi prototype của object kết quả thay vì tạo own
 * property, nên phải bỏ như identity ở mọi độ sâu/case.
 */
const PARITY_IDENTITY_KEYS = new Set([
  'appid', 'token', 'tokentype', 'timestamp',
  'organizeid', 'toporganizeid', 'usercode', 'userid', 'rygh', 'creatorcode', 'lastmodifiercode',
  '__proto__', 'constructor', 'prototype',
]);

/** Đệ quy mọi độ sâu mảng/object (dot-525: mảng lồng mảng `[[{…}]]` không lọt). */
function sanitizeParityValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeParityValue);
  if (value && typeof value === 'object') {
    return sanitizeParityParams(value as Record<string, unknown>);
  }
  return value;
}

export function sanitizeParityParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (PARITY_IDENTITY_KEYS.has(k.toLowerCase())) continue;
    out[k] = sanitizeParityValue(v);
  }
  return out;
}

/** Envelope body chuẩn PDS.API cho endpoint parity. */
export function parityEnvelope(
  operator: ParityOperator,
  extra: Record<string, unknown> = {},
  endpoint?: string,
): Record<string, unknown> {
  return {
    AppId: PDS_APP_ID,
    OrganizeId: operator.organizeId || DEMO_ORGANIZE_ID,
    TopOrganizeId: operator.topOrganizeId || operator.organizeId || DEMO_ORGANIZE_ID,
    UserCode: operator.userCode || '',
    Timestamp: formatPdsTimestamp(),
    ...sanitizeParityParams(extra),
    ...(endpoint === USER_YFBM_LIST_ENDPOINT ? { userId: operator.userId || '' } : {}),
  };
}

export interface ParityEnvelope {
  code?: number;
  sub_code?: string | null;
  sub_msg?: string | null;
  msg?: string | null;
  data?: unknown;
}

/**
 * dot-465 — mở envelope parity, fail-closed:
 * - HTTP non-2xx vẫn đọc envelope để giữ `sub_msg`/`msg` (trước đây ném
 *   "API gốc trả HTTP …" trước khi parse body nên mất thông điệp nghiệp vụ
 *   nếu host/proxy trả envelope kèm status lỗi); non-2xx không bao giờ là
 *   thành công kể cả khi code = 10000.
 * - HTTP 2xx nhưng body không phải envelope hoặc code != 10000 → ném lỗi,
 *   không trả data (UI không báo thành công giả).
 * - `sub_msg` rỗng/toàn khoảng trắng → lùi về `msg`, rồi mới tới mã lỗi.
 */
export function unwrapParityEnvelope<T = unknown>(httpStatus: number, json: unknown): T {
  const env =
    json && typeof json === 'object' && !Array.isArray(json)
      ? (json as ParityEnvelope)
      : null;
  const detail =
    (typeof env?.sub_msg === 'string' ? env.sub_msg.trim() : '') ||
    (typeof env?.msg === 'string' ? env.msg.trim() : '');
  if (httpStatus < 200 || httpStatus >= 300) {
    throw new ParityError(
      detail || `API gốc trả HTTP ${httpStatus}`,
      env?.sub_code || env?.code || `HTTP_${httpStatus}`,
    );
  }
  if (!env) throw new Error('API gốc trả dữ liệu không hợp lệ');
  if (env.code !== 10000) {
    throw new ParityError(
      detail || `API gốc lỗi mã ${env.code ?? 'không rõ'}`,
      env.sub_code || env.code || 'UNKNOWN',
    );
  }
  return env.data as T;
}

/**
 * Gọi 1 endpoint parity, trả `data` của envelope. Fetch trực tiếp (không qua
 * ApiClient) để giữ `sub_msg` — thông điệp lỗi nghiệp vụ tiếng Việt của
 * backend (ApiClient chỉ lấy `msg`). code != 10000 → ném ParityError.
 */
export async function callParity<T = unknown>(
  operator: ParityOperator,
  path: string,
  extra: Record<string, unknown> = {},
  ssoLoginToken?: string | null,
): Promise<T> {
  const token = await getAppToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  // Domain service gốc lấy CreatorCode/OrganizeId từ OperatorProvider
  // (cookie <AppId>_newtouch_loginuserkey_2016 -> Redis phiên SSO).
  // BFF gửi cookie PDS cùng token phiên SSO — đúng cơ chế UALogin của
  // cổng .NET; không có cookie thì các action ghi sẽ lỗi như probe trực tiếp.
  if (ssoLoginToken) {
    headers.Cookie = `PDS_newtouch_loginuserkey_2016=${encodeURIComponent(ssoLoginToken)}`;
  }
  const res = await fetch(`${pdsApiUrl()}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(parityEnvelope(operator, extra, path)),
    signal: AbortSignal.timeout(60000),
  });
  const json: unknown = await res.json().catch(() => null);
  return unwrapParityEnvelope<T>(res.status, json);
}

/** Chuẩn hóa kết quả grid {rows,total,page,records} của backend. */
export interface ParityGrid<T = Record<string, unknown>> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

// dot-2112: total/page/records gốc là int (Pagination.cs: records
// tổng bản ghi, total tổng trang, page trang hiện tại) — typeof
// number trần nhận âm/lẻ/Infinity (JSON 1e999)/1e21 thành tổng/trang
// giả, records nhỏ hơn số dòng thật thành tổng giả, dòng
// null/chuỗi/mảng lồng crash render (mẫu or/mrms dot-2111). Hỏng lùi
// số dòng object thật/trang 1; giá trị nguyên hợp lệ giữ nguyên.
const gridCount = (v: unknown, min: number): number | null =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
const objectRows = <T>(v: unknown): T[] =>
  Array.isArray(v)
    ? (v.filter((r) => !!r && typeof r === 'object' && !Array.isArray(r)) as T[])
    : [];

export function normalizeGrid<T = Record<string, unknown>>(data: unknown): ParityGrid<T> {
  const d = (data && typeof data === 'object' && !Array.isArray(data) ? data : {}) as {
    rows?: unknown; total?: unknown; page?: unknown; records?: unknown;
  };
  const rows = objectRows<T>(d.rows);
  return {
    rows,
    total: gridCount(d.total, 0) ?? rows.length,
    page: gridCount(d.page, 1) ?? 1,
    records: Math.max(gridCount(d.records, 0) ?? rows.length, rows.length),
  };
}

/** Mảng an toàn từ data backend (null → []). Generic giữ nguyên phần
 * tử scalar hợp lệ (test dot-150 asArray([1,2])); lọc dòng object
 * chỉ ở normalizeGrid nơi rows là bản ghi. */
export function asArray<T = Record<string, unknown>>(data: unknown): T[] {
  return Array.isArray(data) ? (data as T[]) : [];
}

function searchableText(value: unknown): string {
  // dot-2069: chỉ chuỗi thật/số hữu hạn mới tìm được — String(v) cũ
  // biến mảng ['abc']/bool/Infinity/object-toString thành khớp giả.
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

/** Lọc keyword phía BFF cho danh sách backend không hỗ trợ lọc (khớp tên/mã). */
export function filterByKeyword<T extends Record<string, unknown>>(
  rows: T[],
  keyword: string,
  fields: string[],
): T[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) =>
    fields.some((f) => searchableText(r[f]).toLowerCase().includes(q)),
  );
}
