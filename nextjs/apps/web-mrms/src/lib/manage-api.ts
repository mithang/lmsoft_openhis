import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { intParamOf } from './int-param';

/**
 * Client BFF gọi WebAPI.Manage 8016 (`BaseData`) — dot-118 #129, CHỈ ĐỌC.
 * Danh mục phí / giá dịch vụ cho portal MRMS, copy RÚT GỌN từ
 * web-base-hosp/src/lib/manage-api.ts (dot-81) — chỉ phần hạng mục thu phí.
 *
 * Luồng xác thực (probe dot-118 (kế thừa research-14 14f), 2026-12-14): AuthCenter 8015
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

const AppTokenSchema = z.object({ Token: z.string().min(1) }).passthrough();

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
    return typeof payload.exp === 'number' ? payload.exp : null;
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
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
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
  return { AppId: MANAGE_APP_ID, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data };
}

// ---------------------------------------------------------------------------
// Schemas — khớp field response thật đã probe (14f) + spec VO
// .NET (field-level dot-2297 bên dưới); `.passthrough()`, chỉ
// khai field dùng tới.
// ---------------------------------------------------------------------------

// dot-2246 (partial-fix198, đảo lọc lặng dot-2120; mẫu dot-2218
// web-or cùng endpoint): spec .NET trực tiếp WebAPI.Manage —
// BaseDataController.cs:116 GetChargeItemPageAsync
// BusResult<PageResponseRow<List<SysChargeItemVO>>>; service null
// → FAIL (cs:123-127) nên không nhánh SUCCESS+Data null;
// ChargeItemService.cs:74/101/149 dựng từng phần tử bằng
// `new SysChargeItemVO {...}` qua GetJoinPageList rồi Adapt —
// phần tử luôn object VO, không bao giờ null/số/chuỗi/mảng/bool.
// PageResponse.cs:15 rows là T? (khai báo generic) — dot-2292
// (partial-fix244) chứng minh runtime rows luôn List khi SUCCESS
// nên bỏ .nullable().optional() + `?? []`, xem PageDataSchema
// bên dưới; rỗng thật [] (trang vượt cuối) giữ nguyên.
// Field-level [Required] siết tiếp ở dot-2297 (partial-fix249,
// xem ChargeItemSchema bên dưới) — dòng {} nay fail-closed.
// Lọc lặng biến payload lệch spec thành trang thiếu dòng giả
// thành công (total vẫn nguyên nên rows/total còn lệch). Nay
// fail-closed z.array(rowSchema): dòng rác ném lỗi để route BFF
// /api/danh-muc/phi trả 502 sẵn có.
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

// dot-2297 (partial-fix249, đóng residual field-level dot-2246;
// mẫu web-or dot-2273 + web-base-hosp dot-2265/2272 cùng VO/
// endpoint): spec .NET đối chiếu trực tiếp — SysChargeItemVO
// (NewtouchHIS.Base.Domain/ValueObjects/Dictionary) sfxmId int,
// sfxmCode/sfxmmc/sfdlCode/py/dw/zfxz/mzzybz/sfbz [Required]
// string Nullable:False, dj/zfbl decimal [Required] (zfbl âm hợp
// lệ theo VO, 0 thật giữ), ybdm/gg/sccj string? Nullable:True,
// dllx string? (LEFT JOIN c.Name trong ChargeItemService.
// GetChargeItemPage cs:74/98/149, where zt="1" + sfdlCode!="18"
// + join category loại TCM/WM/cl, chiếu từng field a.*). Probe
// read-only toàn tập superset reachable (NewtouchHIS_Base.dbo.
// xt_sfxm zt='1' mọi OrganizeId, 5854 dòng, 2026-12-21; endpoint
// còn lọc org/keyword/join nên subset hẹp hơn): sfxmId/dj/zfbl
// null = 0 (dj=0 thật 339 dòng), sfxmCode/sfxmmc/sfdlCode/py/
// zfxz/mzzybz/sfbz null/trắng = 0, chỉ dw trắng thật 386/5854.
// Nay reqStr/reqInt/reqNum cho field đã chứng minh,
// dw/ybdm/gg/sccj/dllx strictNullableStr (null/thiếu/trắng dw
// giữ nguyên, sai kiểu fail-closed thay ép chuỗi/nuốt null của
// optStr/optNum cũ — optStr/optNum bị loại khỏi file, chỉ
// ChargeItemSchema dùng). Payload lệch spec ném ở schema → route
// /api/danh-muc/phi 502 tường minh thay 200 dòng thiếu mã/tên/
// giá giả; rỗng thật [] giữ nguyên ở PageDataSchema dot-2292.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
const reqNum = z.number().finite();
const strictNullableStr = z.string().nullable().optional();

/** 1 hạng mục thu phí — SysChargeItemVO, GetChargeItemPage (field-level dot-2297). */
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
  .passthrough();
export type ChargeItem = z.infer<typeof ChargeItemSchema>;

// dot-2292 (partial-fix244, đóng residual verify284; mẫu
// web-base-hosp dot-2190 + web-or dot-2274 cùng endpoint): spec
// .NET trực tiếp — BaseDataController.cs:116-128
// GetChargeItemPageAsync: service null → FAIL, chỉ SUCCESS kèm
// Data=itemData; ChargeItemService.cs:74/98/149
// GetChargeItemPage → BaseDmnService.cs:256-264 GetJoinPageList
// (3 bảng) luôn rows=result của SqlSugar ToPageListAsync(
// PageIndexOffset(offset,limit),limit,totalNumber), total=
// totalNumber (RefAsync<int>, PageResponse.cs:6 total int) rồi
// Adapt cùng kiểu PageResponseRow<List<SysChargeItemVO>> — rows
// luôn List khi SUCCESS ([] khi rỗng/trang vượt cuối), không
// nhánh rows null/thiếu (PageResponseRow.rows T? ở
// PageResponse.cs:15 chỉ là khai báo generic). BFF gửi
// offset=(page-1)*pageSize, limit=pageSize (safePage/
// safePageSize) → PageIndexOffset (BaseDmnService.cs:367-374)
// = page, rows.length xác định duy nhất theo (total,page,
// pageSize). Nay bỏ .nullable()/.optional() + `rows ?? []` cũ
// (từng biến rows null/thiếu/slice lệch thành danh sách rỗng/
// thiếu dòng giả thành công): rỗng thật []+0, trang vượt cuối
// []/total>0, partial page cuối giữ nguyên; rows null/thiếu,
// total rác (âm/lẻ/không safe-int), slice lệch → fail-closed ở
// schema, route /api/danh-muc/phi trả 502 tường minh. Không
// siết field-level ngoài phạm vi (đóng ở dot-2297).
export const PageDataSchema = <T extends z.ZodTypeAny>(rowSchema: T, page: number, pageSize: number) =>
  z
    .object({
      rows: typedRows<z.output<T>>(rowSchema),
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
    })
    .passthrough()
    .superRefine((data, ctx) => {
      if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) || pageSize < 1) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Tham số trang không hợp lệ' });
        return;
      }
      const expected = Math.min(pageSize, Math.max(0, data.total - (page - 1) * pageSize));
      if (data.rows.length !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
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
  const rawPage = searchParams.get('page');
  const rawSize = searchParams.get('pageSize');
  // dot-2086: page=0x10/1e2 qua Number() thành trang giả (mẫu sett dot-1675) —
  // chỉ nguyên thập phân thuần, còn lại NaN để throw 400 như cũ.
  const page = rawPage === null ? 1 : intParamOf(rawPage, NaN);
  const pageSize = rawSize === null ? 20 : intParamOf(rawSize, NaN);
  if (!Number.isInteger(page) || page < 1) throw new Error('Tham số trang không hợp lệ (phải là số nguyên ≥ 1)');
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100)
    throw new Error('Tham số kích thước trang không hợp lệ (phải là số nguyên 1–100)');
  return { page, pageSize };
}

/** dot-2292: chuẩn hóa page/pageSize như parsePageParams (page
 * nguyên ≥1, pageSize nguyên 1–100) để offset/limit gửi upstream
 * khớp invariant PageDataSchema; sai về mặc định 1/20 thay vì
 * gửi trần. Route vẫn throw 400 qua parsePageParams. */
function safePage(page: number): number {
  return Number.isInteger(page) && page >= 1 ? page : 1;
}
function safePageSize(pageSize: number): number {
  return Number.isInteger(pageSize) && pageSize >= 1 ? Math.min(pageSize, 100) : 20;
}

/** Offset 0-based cho action Page từ page 1-based. */
export function pageOffset(page: number, pageSize: number): number {
  // dot-2086: mẫu sett — page/pageSize lẻ/NaN/<=0 không thành offset giả.
  return (safePage(page) - 1) * safePageSize(pageSize);
}

/** Gói kết quả Page thành CatalogPage (totalPages ≥ 1 kể cả total 0). */
export function toCatalogPage<T>(rows: T[], total: number, page: number, pageSize: number): CatalogPage<T> {
  return { rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Body Data cho GetChargeItemPage: keyword qua queryParams.keyword. */
export function buildChargeItemPageQuery(keyword: string, page: number, pageSize: number) {
  const kw = keyword.trim();
  return {
    offset: pageOffset(page, pageSize),
    limit: safePageSize(pageSize),
    queryParams: kw ? { keyword: kw } : {},
  };
}

/** Nhãn ngoại/nội trú từ mzzybz: 0 chung / 1 ngoại trú / 2 nội trú; khác → mã gốc. */
export function mzzybzLabel(code: string | null | undefined): string {
  if (code === '0') return 'Chung (ngoại + nội trú)';
  if (code === '1') return 'Ngoại trú';
  if (code === '2') return 'Nội trú';
  return code ? `Mã ${code} (chưa xác minh ý nghĩa)` : 'Chưa có dữ liệu';
}

// ---------------------------------------------------------------------------
// Gọi WebAPI.Manage 8016 (qua app-token His.NextJS).
// ---------------------------------------------------------------------------

/** Trang hạng mục thu phí — GetChargeItemPage (phân trang server-side, total 23949 demo). */
export async function getChargeItemPage(
  organizeId: string,
  opts: { keyword?: string; page?: number; pageSize?: number } = {},
): Promise<CatalogPage<ChargeItem>> {
  const page = safePage(opts.page ?? 1);
  const pageSize = safePageSize(opts.pageSize ?? 20);
  const token = await getManageAppToken();
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const data = await manageClient().post<{ rows: ChargeItem[]; total: number }>(
    '/api/BaseData/GetChargeItemPage',
    manageEnvelope(buildChargeItemPageQuery(opts.keyword ?? '', page, pageSize), organizeId),
    PageDataSchema(ChargeItemSchema, page, pageSize),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return toCatalogPage(data.rows, data.total, page, pageSize);
}
