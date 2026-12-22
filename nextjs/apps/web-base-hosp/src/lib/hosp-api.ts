import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { hospApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { typedRows } from './manage-api';

/**
 * Client BFF gọi HOSP.API 5333 — dot-77 (#70, chỉ đọc).
 *
 * Luồng xác thực (đã verify sống ở probe-gate, xem
 * apps/web-base-hosp/tmp-dot77-probe/probe-results.json):
 * - JWT AuthCenter KHÔNG dùng được cho HOSP.API (A1: `base.api` không có
 *   trong `Sys_Auth_App` — chỉ có His.NextJS, API.Manage... — nên
 *   `GetAppToken` không cấp token cho AppId này).
 * - Đường dùng được: `Auth/GetToken` bằng tài khoản dịch vụ `svc-nextjs`
 *   (credential chỉ qua env `SVC_NEXTJS_*`, BFF tự MD5 mật khẩu lúc gọi;
 *   token GUID Redis — `TokenStore.SaveIdentity` TTL 120 phút lúc cấp,
 *   `GetIdentity` gia hạn 20 phút mỗi lần dùng). Token CHỈ giữ trong bộ nhớ
 *   server-side (cache dưới đây), KHÔNG ghi file/log/commit, KHÔNG trả ra
 *   browser. `GetToken` kiểm tra credential thật qua BaseAPI CheckPwd,
 *   KHÔNG qua `Authorized()`/`xt_accessregistor` (chỉ `GetTokenbyProxy`
 *   mới dùng `Authorized()` — tài liệu cũ ROUTE-INVENTORY.md §2 ghi sai,
 *   dot-77 đã sửa).
 * - Mỗi request nghiệp vụ bọc envelope `RequestBase`:
 *   `{Token, TokenType:"base.api", Timestamp ISO "yyyy-MM-ddTHH:mm:ss"}`
 *   — đúng format probe đã gọi thành công (Timestamp bắt buộc, thiếu →
 *   40004 `TIMESTAMP_IS_REQUIRED`; sai TokenType → 40004
 *   `TOKEN_TYPE_NOT_MATCH`; không token → 40004 `TOKEN_IS_REQUIRED`).
 * - ApiClient tự unwrap `{code, sub_msg?, data}` và throw khi code != 10000.
 *
 * Endpoint duy nhất vòng này: `MedicineSupplier/Query`
 * (`ISysMedicineSupplierRepo` → `xt_ypgys`, lọc `zt="1" AND OrganizeId`,
 * keyword theo `gysmc/gysCode/py`, chỉ trả `gysId, gysCode, gysmc, py`).
 * KHÔNG có endpoint trả thuốc theo NCC (xem SupplierDetail — trang chi
 * tiết chỉ hiện thông tin NCC + ghi rõ "chưa có dữ liệu thuốc theo NCC").
 * `MedicineStorageIOMode/Query` chỉ trả phương thức nhập/xuất (`xt_ypcrkfs`),
 * không phải số tồn — không dùng cho mục này.
 */

/** TokenType nhất quán giữa lúc cấp (GetToken) và lúc gọi (Query). */
export const HOSP_TOKEN_TYPE = 'base.api';
/* dot-2405 D3: hằng org demo fallback đã gỡ — thiếu org fail-closed
 * 403 NO_ORGANIZE ở route (lib/org-scope.ts), không đọc/ghi cơ sở demo. */

/**
 * Field hiển thị: string, nhưng dữ liệu thật có `gysId` là int
 * (đối chiếu probe B2: 3526/3527/3528). Coerce về string để UI hiển thị
 * thống nhất; null giữ null. `.passthrough()` giữ field chưa khai.
 * dot-2073 (verify68 residual): chỉ chuỗi thật (nguyên văn) + số hữu
 * hạn mới thành chuỗi — bool/Infinity/NaN từng String(v) thành mã/tên
 * NCC giả ('true'/'Infinity') khớp/hiện thô; object/mảng từng ném vỡ
 * cả danh sách. Sai kiểu thành null (thiếu) như CIS dot-1662/1775.
 */
const nullableStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );

/**
 * 1 nhà cung cấp thuốc — `MedicineSupplier/Query` (data là LIST).
 * Field khai đúng sample probe B2 (3 dòng demo); tên NCC `gysmc` là giá trị
 * gốc tiếng Trung chưa dịch — UI hiển thị nguyên văn + gắn nhãn, không tự dịch.
 * API chỉ trả 4 field này: KHÔNG có liên hệ/địa chỉ/điện thoại, KHÔNG có
 * danh sách thuốc theo NCC.
 * dot-2387 (partial-fix339, verify384): spec .NET trực tiếp
 * MedicineSupplierController.Query ToList() + FilterObjectProperty
 * (includeProps gysId/gysCode/gysmc/py) — ApiControllerBase luôn emit
 * đủ 4 key mỗi dòng (BFF không gửi ResponseColumns), Newtonsoft không
 * bỏ null; SysMedicineSupplierEntity gysId int PK non-nullable,
 * gysCode/gysmc/py string (null thật khi cột NULL). Schema cũ
 * all-optional nullableStr cho {}/thiếu key/sai kiểu lọt thành dòng
 * NCC giả đếm vào total phân trang; nay typed fail-closed như
 * MedicineSupplierFormSchema dot-2369 (gysId int→chuỗi giữ output cũ,
 * kể cả 0), passthrough field lạ, [] rỗng thật giữ nguyên.
 */
export const SupplierSchema = z
  .object({
    gysId: z
      .number()
      .int()
      .min(-2147483648)
      .max(2147483647)
      .transform((v) => String(v)),
    gysCode: z.string().nullable(),
    gysmc: z.string().nullable(),
    py: z.string().nullable(),
  })
  .passthrough();
export type Supplier = z.infer<typeof SupplierSchema>;

const GetTokenDataSchema = z.object({ token: z.string().min(1) }).passthrough();

let _hospClient: ApiClient | null = null;
function hospClient(): ApiClient {
  _hospClient ??= new ApiClient({ baseUrl: hospApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _hospClient;
}

/** Timestamp HOSP.API: ISO local "yyyy-MM-ddTHH:mm:ss" (đúng format probe). */
export function formatHospTimestamp(d = new Date()): string {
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

/** Envelope `RequestBase` gửi HOSP.API (token GUID + TokenType + Timestamp). */
export function hospEnvelope<T>(data: T, token: string) {
  return { ...data, Token: token, TokenType: HOSP_TOKEN_TYPE, Timestamp: formatHospTimestamp() };
}

const HOSP_TOKEN_TTL_MS = 20 * 60 * 1000;
const HOSP_TOKEN_REFRESH_BEFORE_MS = 60_000;
interface CachedHospToken {
  token: string;
  expiresAtMs: number;
}
let cachedHospToken: CachedHospToken | null = null;

/**
 * GUID token HOSP.API qua tài khoản dịch vụ; tự xin lại khi sắp hết hạn
 * (xin lại trước 60s). Mỗi lần dùng thành công gia hạn cache theo đúng
 * TTL trượt 20 phút phía server (`TokenStore.GetIdentity` KeyExpire).
 * Mật khẩu chỉ MD5 trong bộ nhớ lúc gọi — không log, không lưu.
 */
export async function getHospToken(): Promise<string> {
  if (cachedHospToken && cachedHospToken.expiresAtMs - Date.now() > HOSP_TOKEN_REFRESH_BEFORE_MS) {
    cachedHospToken.expiresAtMs = Date.now() + HOSP_TOKEN_TTL_MS;
    return cachedHospToken.token;
  }
  const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
  const res = await hospClient().post(
    '/api/Auth/GetToken',
    {
      Account: svcNextjsAccount(),
      Password: passwordMd5,
      TokenType: HOSP_TOKEN_TYPE,
      Timestamp: formatHospTimestamp(),
    },
    GetTokenDataSchema,
  );
  cachedHospToken = { token: res.token, expiresAtMs: Date.now() + HOSP_TOKEN_TTL_MS };
  return res.token;
}

/**
 * Danh sách NCC — `MedicineSupplier/Query` (trả list; keyword rỗng = tất cả).
 * Keyword khớp `gysmc` (contains) hoặc `gysCode`/`py` (contains, uppercase)
 * theo đúng SQL vendor; OrganizeId bắt buộc (BFF luôn truyền rõ).
 */
export async function getSuppliers(keyword: string, organizeId: string): Promise<Supplier[]> {
  const token = await getHospToken();
  return hospClient().post(
    '/api/MedicineSupplier/Query',
    hospEnvelope({ keyword, OrganizeId: organizeId }, token),
    // Schema có .transform: T là OUTPUT nhờ post input-unknown (dot-2081/2084), không cast.
    typedRows(SupplierSchema),
  );
}

export interface SupplierPage {
  rows: Supplier[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Phân trang BFF-side (HOSP.API không có tham số phân trang — Query trả toàn
 * bộ danh sách khớp keyword; demo 3 dòng, bệnh viện thật có thể vài trăm dòng
 * nên vẫn cắt trang ở BFF để UI ổn định). page 1-based, pageSize 1–100.
 */
export function paginateSuppliers(all: Supplier[], page: number, pageSize: number): SupplierPage {
  const safePageSize = Math.min(100, Math.max(1, Math.floor(pageSize) || 10));
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(totalPages, Math.max(1, Math.floor(page) || 1));
  const start = (safePage - 1) * safePageSize;
  return {
    rows: all.slice(start, start + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

/**
 * Gửi thông báo đẩy tới người dùng — HOSP.API `POST api/notice/sendNoticeToUser`
 * ([DefaultAuthorize], dot-160). Token dịch vụ svc-nextjs qua Auth/GetToken
 * (TokenType "base.api" như các endpoint HOSP.API khác); `orgid`/`user`/
 * `message` theo NoticeModel gốc (user phân tách bằng dấu phẩy). Backend chỉ
 * đẩy SignalR tới phiên đang kết nối, không ghi DB — gửi lại được, đảo ngược
 * được. Trả message backend xác nhận.
 */
export async function sendNoticeToUser(orgId: string, user: string, message: string, msgId?: string): Promise<string> {
  const token = await getHospToken();
  const data = await hospClient().post(
    '/api/notice/sendNoticeToUser',
    hospEnvelope({ orgid: orgId, user, message, msgid: msgId ?? '' }, token),
    // dot-2076: ack thông báo sai kiểu -> null rồi fallback message đã gửi,
    // không ném vỡ sau khi backend đã nhận gửi.
    nullableStr,
  );
  return data ?? message;
}
