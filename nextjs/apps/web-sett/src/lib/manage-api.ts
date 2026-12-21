import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { pickOrganizeId } from './catalog';
import { intParamOf } from './money';

/**
 * Client BFF gọi WebAPI.Manage 8016 (`BaseData`) — dot-116 #128, CHỈ ĐỌC.
 * Danh mục phí / giá dịch vụ cho portal Sett, copy RÚT GỌN từ
 * web-base-hosp/src/lib/manage-api.ts (dot-81) — chỉ phần hạng mục thu phí.
 *
 * Luồng xác thực (probe research-14 14f, 2026-12-14): AuthCenter 8015
 * `POST /api/Auth/GetAppToken` `{AppId:"His.NextJS", Data:"API.Manage"}`
 * → app-token (JWT, TTL 1h; friend His.NextJS→API.Manage đã đăng ký
 * 2026-12-13). Token CHỈ giữ trong bộ nhớ server, KHÔNG ghi file/log,
 * KHÔNG trả ra browser. Envelope gửi 8016: `{AppId, OrganizeId,
 * Timestamp:"yyyy-MM-dd HH:mm:ss", Data:{...}}` + Bearer token.
 *
 * GIỚI HẠN THẬT (probe + dot-81, KHÔNG bịa):
 * - `GetChargeItemPage` total 23949 demo → BẮT BUỘC phân trang
 *   server-side + tìm kiếm, không tải hết về browser. Keyword khớp
 *   tên/mã phía API (keyword "门诊" → 72 dòng, dot-81 verify live).
 * - Cùng `sfxmCode` có thể lặp nhiều dòng do join nhiều `dllx`
 *   (vd 20240613 → 5 dòng) — UI hiển thị trung thực từng dòng kèm
 *   cột dllx, KHÔNG tự khử trùng.
 * - Tên khoản phí `sfxmmc` demo còn tiếng Trung — hiển thị nguyên văn,
 *   không tự dịch. Thêm/sửa phí chờ quyết mở khóa ghi #1.
 */

/** AppId BFF His.NextJS — friend → API.Manage (đăng ký 2026-12-13). */
export const MANAGE_APP_ID = 'His.NextJS';
/** Target token cho WebAPI.Manage. */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/** Tổ chức demo — fallback khi session thiếu organizeId/topOrganizeId. */
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

// dot-1764: allowlist `.strip()` — chỉ Token được dùng (như admin-ops).
const AppTokenSchema = z.object({ Token: z.string().min(1) }).strip();

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let _manageClient: ApiClient | null = null;
function manageClient(): ApiClient {
  _manageClient ??= new ApiClient({ baseUrl: manageApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _manageClient;
}

/** Đọc `exp` (giây epoch) từ payload JWT — chỉ đọc hạn để xin lại, KHÔNG verify chữ ký. */
export function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    ) as { exp?: unknown };
    // dot-1633: exp=1e999 parse thành Infinity -> cache token vô hạn,
    // không bao giờ xin lại sau khi token thật hết hạn; exp âm/0 cũng
    // không phải hạn thật. Chỉ số hữu hạn >0 mới là exp.
    const exp = (payload as { exp?: unknown } | null)?.exp;
    return typeof exp === 'number' && Number.isFinite(exp) && exp > 0 ? exp : null;
  } catch {
    return null;
  }
}

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;

/** App-token target API.Manage; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getManageAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET },
    AppTokenSchema,
  );
  // dot-1637: như admin-ops — Token trắng không cache/gửi, token thật trim.
  const token = res.Token.trim();
  if (!token) throw new Error('API gốc cấp mã truy cập không hợp lệ');
  const exp = decodeJwtExp(token);
  cachedAppToken = { token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return token;
}

/** Timestamp envelope vendor: "yyyy-MM-dd HH:mm:ss" (đúng format probe đã gọi thành công). */
export function formatManageTimestamp(d = new Date()): string {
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
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day} ${hour}:${parts.minute}:${parts.second}`;
}

/** Envelope `RequestBus<T>` gửi WebAPI.Manage. */
export function manageEnvelope<T>(data: T, organizeId: string) {
  return { AppId: MANAGE_APP_ID, OrganizeId: pickOrganizeId(organizeId), Timestamp: formatManageTimestamp(), Data: data };
}

// ---------------------------------------------------------------------------
// Schemas — khớp field response thật đã probe (14f) + spec VO
// .NET (field-level dot-2298 bên dưới); chỉ khai field dùng tới.
// dot-1764: `.strip()` allowlist thay `.passthrough()` —
// ChargeItemCatalog chỉ đọc subset field đã khai, field lạ vendor
// trả thêm không lọt về browser.
// ---------------------------------------------------------------------------

// dot-2298 (partial-fix250, đóng residual field-level dot-2249/
// 2293; mẫu web-mrms dot-2297 + web-or dot-2273 + web-base-hosp
// dot-2265/2272 cùng VO/endpoint): spec .NET đối chiếu trực tiếp
// — SysChargeItemVO (NewtouchHIS.Base.Domain/ValueObjects/
// Dictionary/SysChargeItemVO.cs:15 sfxmId int; cs:22-24
// sfxmCode, cs:31-33 sfxmmc, cs:40-42 sfdlCode, cs:73-75 py,
// cs:82-84 dw, cs:117-119 zfxz, cs:126-128 mzzybz, cs:153-155
// sfbz [Required] string Nullable:False; cs:91-93 dj, cs:108-110
// zfbl decimal [Required] (zfbl âm hợp lệ theo VO cs:104, 0 thật
// giữ); cs:162-163 ybdm, cs:216-217 gg, cs:289-290 sccj string?
// Nullable:True; cs:356 dllx string? (LEFT JOIN c.Name trong
// ChargeItemService.GetChargeItemPage cs:74/98-101/146/149, where
// zt="1" + sfdlCode!="18" + join category loại TCM/WM/cl, chiếu
// từng field a.*). Probe read-only toàn tập superset reachable
// (NewtouchHIS_Base.dbo.xt_sfxm zt='1' mọi OrganizeId, 5854
// dòng, 2026-12-21 dot-2272/2273; endpoint còn lọc org/keyword/
// join nên subset hẹp hơn): sfxmId/dj/zfbl null = 0 (dj=0 thật
// 339 dòng), sfxmCode/sfxmmc/sfdlCode/py/zfxz/mzzybz/sfbz
// null/trắng = 0, chỉ dw trắng thật 386/5854. Nay reqStr/reqInt/
// reqNum cho field đã chứng minh, dw/ybdm/gg/sccj/dllx
// strictNullableStr (null/thiếu/trắng dw giữ nguyên, sai kiểu
// fail-closed thay ép chuỗi/nuốt null của optStr/optNum cũ
// dot-2075 — optStr/optNum bị loại khỏi file, chỉ ChargeItemSchema
// dùng). Payload lệch spec ném ở schema → route /api/danh-muc/phi
// 502 tường minh thay 200 dòng thiếu mã/tên/giá giả; rỗng thật []
// + invariant rows/total giữ nguyên ở PageDataSchema dot-2293.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
const reqNum = z.number().finite();
const strictNullableStr = z.string().nullable().optional();

/** 1 hạng mục thu phí — SysChargeItemVO, GetChargeItemPage (field-level dot-2298). */
export const ChargeItemSchema = z
  .object({
    sfxmId: reqInt,
    sfxmCode: reqStr,
    sfxmmc: reqStr,
    sfdlCode: reqStr,
    py: reqStr,
    // dw [Required] nhưng 386/5854 dòng zt='1' trắng thật
    // (probe dot-2272/2273) -> strictNullableStr, không reqStr.
    dw: strictNullableStr,
    dj: reqNum,
    zfbl: reqNum,
    zfxz: reqStr,
    mzzybz: reqStr,
    sfbz: reqStr,
    ybdm: strictNullableStr,
    gg: strictNullableStr,
    sccj: strictNullableStr,
    dllx: strictNullableStr,
  })
  .strip();
export type ChargeItem = z.infer<typeof ChargeItemSchema>;


// dot-2249 (partial-fix201, đảo lọc lặng dot-2119, đóng residual
// dot-2242; mẫu dot-2245 web-base-web / dot-2246 web-mrms cùng
// endpoint / dot-2247 web-cis / dot-2248 web-mrqc): consumer duy
// nhất là PageDataSchema → getChargeItemPage →
// POST /api/BaseData/GetChargeItemPage (route /api/danh-muc/phi).
// Spec .NET trực tiếp WebAPI.Manage — BaseDataController.cs:116
// GetChargeItemPageAsync
// BusResult<PageResponseRow<List<SysChargeItemVO>>>; service null
// → FAIL (cs:124-127) nên không nhánh SUCCESS+Data null, SUCCESS
// Data=itemData (cs:128); ChargeItemService.cs:74/98/101/149 dựng
// từng phần tử bằng `new SysChargeItemVO {...}` qua
// GetJoinPageList rồi Adapt — phần tử luôn object VO, không bao
// giờ null/số/chuỗi/mảng/bool. (dot-2293 partial-fix245 đóng
// residual rows nullable còn lại của dot-2249 — xem PageDataSchema
// bên dưới; rỗng thật [] trang vượt cuối giữ nguyên.) Field-level
// [Required] siết tiếp ở dot-2298 (partial-fix250, xem
// ChargeItemSchema ở trên) — dòng {} nay fail-closed. Lọc lặng biến
// payload lệch spec thành trang thiếu dòng giả thành công (total
// vẫn nguyên nên rows/total còn lệch). Nay fail-closed
// z.array(rowSchema): dòng rác ném lỗi để route BFF
// /api/danh-muc/phi trả 502 sẵn có. KHÔNG chạm schema tiền/đơn/
// booking Sett (settapi, nhóm strict-array chờ user/vendor).
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

// dot-2293 (partial-fix245, đóng residual verify283/284; mẫu
// web-mrms dot-2292 + web-base-hosp dot-2190/web-or dot-2274 cùng
// endpoint): spec .NET trực tiếp — BaseDataController.cs:116-128
// GetChargeItemPageAsync: request/limit sai → FAIL, service null
// → FAIL, chỉ SUCCESS kèm Data=itemData; ChargeItemService.cs:
// 74,98,149 GetChargeItemPage → BaseDmnService.cs:256-264
// GetJoinPageList (3 bảng) luôn rows=result của SqlSugar
// ToPageListAsync(PageIndexOffset(offset,limit),limit,totalNumber),
// total=totalNumber (RefAsync<int>, PageResponse.cs:6 total int)
// rồi Adapt cùng kiểu PageResponseRow<List<SysChargeItemVO>> —
// rows luôn List khi SUCCESS ([] khi rỗng/trang vượt cuối),
// không nhánh rows null/thiếu (PageResponse.cs:15 rows T? chỉ là
// khai báo generic; khác WaitProc web-mrqc null+SUCCESS rỗng
// thật). BFF gửi offset=(page-1)*pageSize, limit=pageSize →
// PageIndexOffset (BaseDmnService.cs:367-374) = page, rows.length
// xác định duy nhất theo (total,page,pageSize). Nay bỏ
// .nullable().optional() + `rows ?? []` cũ (từng biến rows
// null/thiếu/slice lệch thành danh sách rỗng/thiếu dòng giả
// thành công): rỗng thật []+0, trang vượt cuối []/total>0,
// partial page cuối giữ nguyên; rows null/thiếu, total rác
// (âm/lẻ/không safe-int), slice lệch → fail-closed ở schema,
// route /api/danh-muc/phi trả 502 tường minh. Không siết
// field-level ngoài phạm vi (đóng ở dot-2298).
export const PageDataSchema = <T extends z.ZodTypeAny>(rowSchema: T, page: number, pageSize: number) =>
  z
    .object({
      rows: typedRows<z.output<T>>(rowSchema),
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
    })
    .strip()
    .superRefine((data, ctx) => {
      if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) || pageSize < 1) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Tham số trang không hợp lệ' });
        return;
      }
      const expected = Math.min(pageSize, Math.max(0, data.total - (page - 1) * pageSize));
      if (data.rows.length !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rows'],
          message: `rows.length ${data.rows.length} lệch total ${data.total} ở trang ${page}/${pageSize}`,
        });
      }
    });

export interface CatalogPage<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Hàm thuần (unit-test được).
// ---------------------------------------------------------------------------

/** Kiểm tra + chuẩn hóa page/pageSize query (page 1-based, pageSize 1–100). Sai → throw (BFF trả 400). */
export function parsePageParams(searchParams: URLSearchParams): { page: number; pageSize: number } {
  const rawPage = searchParams?.get?.('page') ?? null;
  const rawSize = searchParams?.get?.('pageSize') ?? null;
  // dot-1675: page=0x10/pageSize=1e2 qua Number() thành trang giả —
  // chỉ nguyên thập phân thuần, còn lại NaN để throw 400 như cũ.
  const page = rawPage === null ? 1 : intParamOf(rawPage, NaN);
  const pageSize = rawSize === null ? 20 : intParamOf(rawSize, NaN);
  if (!Number.isInteger(page) || page < 1) throw new Error('Tham số trang không hợp lệ (phải là số nguyên ≥ 1)');
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100)
    throw new Error('Tham số kích thước trang không hợp lệ (phải là số nguyên 1–100)');
  return { page, pageSize };
}

/** Offset 0-based cho action Page từ page 1-based. */
export function pageOffset(page: number, pageSize: number): number {
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeSize = Number.isInteger(pageSize) && pageSize >= 1 ? Math.min(100, pageSize) : 20;
  return (safePage - 1) * safeSize;
}

/** Gói kết quả Page thành CatalogPage (totalPages ≥ 1 kể cả total 0). */
export function toCatalogPage<T>(rows: T[], total: number, page: number, pageSize: number): CatalogPage<T> {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeTotal = Number.isInteger(total) && total >= 0 ? total : safeRows.length;
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeSize = Number.isInteger(pageSize) && pageSize >= 1 ? Math.min(100, pageSize) : 20;
  return { rows: safeRows, total: safeTotal, page: safePage, pageSize: safeSize, totalPages: Math.max(1, Math.ceil(safeTotal / safeSize)) };
}

/** Body Data cho GetChargeItemPage: keyword qua queryParams.keyword. */
export function buildChargeItemPageQuery(keyword: string, page: number, pageSize: number) {
  const kw = typeof keyword === 'string' ? keyword.trim() : '';
  const safeSize = Number.isInteger(pageSize) && pageSize >= 1 ? Math.min(100, pageSize) : 20;
  return {
    offset: pageOffset(page, safeSize),
    limit: safeSize,
    queryParams: kw ? { keyword: kw } : {},
  };
}

/** Nhãn ngoại/nội trú từ mzzybz: 0 chung / 1 ngoại trú / 2 nội trú; khác → mã gốc. */
export function mzzybzLabel(code: string | null | undefined): string {
  // dot-1575: toàn khoảng trắng/runtime không phải chuỗi trước đây thành
  // "Mã    (...)"/"Mã [object Object] (...)"; mã thật giữ nguyên.
  if (typeof code !== 'string' || code.trim() === '') return 'Chưa có dữ liệu';
  const c = code.trim();
  if (c === '0') return 'Chung (ngoại + nội trú)';
  if (c === '1') return 'Ngoại trú';
  if (c === '2') return 'Nội trú';
  return `Mã ${c} (chưa xác minh ý nghĩa)`;
}

// ---------------------------------------------------------------------------
// Gọi WebAPI.Manage 8016 (qua app-token His.NextJS).
// ---------------------------------------------------------------------------

/** Trang hạng mục thu phí — GetChargeItemPage (phân trang server-side, total 23949 demo). */
export async function getChargeItemPage(
  organizeId: string,
  opts: { keyword?: string; page?: number; pageSize?: number } = {},
): Promise<CatalogPage<ChargeItem>> {
  const page = Number.isInteger(opts?.page) && (opts.page as number) >= 1 ? (opts.page as number) : 1;
  const pageSize = Number.isInteger(opts?.pageSize) && (opts.pageSize as number) >= 1 ? Math.min(100, opts.pageSize as number) : 20;
  const token = await getManageAppToken();
  // dot-2298: ChargeItemSchema strict-typed không transform — T là output schema, không cast.
  // dot-2293: BusResultSchema bọc data .nullable().optional() ở
  // tầng envelope nên SUCCESS+Data null (lệch spec, service null
  // đã FAIL ở controller) vẫn lọt qua ApiClient — guard tường
  // minh thay `rows ?? []` cũ, route trả 502.
  const data = await manageClient().post<{ rows: ChargeItem[]; total: number } | null>(
    '/api/BaseData/GetChargeItemPage',
    manageEnvelope(buildChargeItemPageQuery(opts?.keyword ?? '', page, pageSize), organizeId),
    PageDataSchema(ChargeItemSchema, page, pageSize),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!data || !Array.isArray(data.rows)) {
    throw new Error('Dữ liệu hạng mục thu phí không hợp lệ: SUCCESS phải trả trang dữ liệu (rỗng thật là rows [])');
  }
  return toCatalogPage(data.rows, data.total, page, pageSize);
}
