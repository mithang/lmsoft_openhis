import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp } from './user-token';
import { intParamOf } from './int-param';

/**
 * Client BFF gọi WebAPI.Manage 8016 — dot-125 (#137, OR), rút gọn từ
 * web-emr manage-api dot-120 (chỉ HisDoctorQuery). App-token AuthCenter
 * 8015 His.NextJS → API.Manage, cache in-memory theo exp, KHÔNG ghi
 * file/log, KHÔNG trả ra browser. Envelope {AppId, OrganizeId, Timestamp,
 * Data}. Probe-gate dot-125: HisDoctorQuery code 10000, 14 dòng / 6 người
 * duy nhất (000000 ×8, xzadmin ×2, bacsi/dieuduong/duocsi/thungan ×1),
 * RYLXDH toàn null. Tên/chức vụ nguyên văn, không tự dịch.
 */

export const MANAGE_APP_ID = 'His.NextJS';
export const MANAGE_TOKEN_TARGET = 'API.Manage';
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

let cachedAppToken: { token: string; expiresAtMs: number } | null = null;

/** App-token target API.Manage; tự xin lại khi hết hạn (theo exp, trước 60s). */
export async function getAppToken(): Promise<string> {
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

export function manageEnvelope<T>(data: T, organizeId: string) {
  return { AppId: MANAGE_APP_ID, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data };
}

// dot-2074 (mẫu dot-2073 nullableStr): chỉ chuỗi thật (nguyên văn)
// + số hữu hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên
// giả ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì
// 1 dòng. Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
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


// dot-2218 (partial-fix170, đảo dot-2119; residual verify208/209,
// mẫu baseApiTypedRows dot-2216): spec .NET trực tiếp WebAPI.Manage
// — LISController.HisDoctorQuery BusResult<List<HisDoctorEntity>>
// (LisHisDoctorDmnService.HisDoctorQuery = FindAll, null -> FAIL;
// HisDoctorEntity mọi field string, RYDM khóa chính, probe dot-125
// RYLXDH toàn null) và BaseDataController.GetChargeItemPageAsync
// BusResult<PageResponseRow<List<SysChargeItemVO>>> (rows là
// T? của PageResponseRow, total int; ChargeItemService.
// GetChargeItemPage chiếu từng dòng thành SysChargeItemVO —
// sfxmCode/sfxmmc/sfdlCode/py/dw/zfxz/mzzybz/sfbz [Required],
// dj/zfbl decimal [Required], sfxmId int, ybdm/gg/sccj/dllx
// string? nullable). Mọi dòng đều là entity/VO object, không bao
// giờ null/số/chuỗi/mảng lồng/bool; lọc lặng dòng rác (dot-2119)
// biến payload lệch spec thành danh sách nhân viên/hạng mục phí
// thiếu dòng giả thành công (total phân trang vẫn giữ nguyên nên
// còn lệch rows/total). Nay fail-closed tường minh: bất kỳ dòng
// nào lệch đều ném lỗi để route BFF /api/nhan-vien, /api/mau-phi
// trả 502 sẵn có. Rỗng thật [] (kể cả trang vượt cuối rows=[])
// giữ nguyên (rows null/thiếu + invariant rows/total: dot-2274
// siết tiếp ở PageDataSchema bên dưới), field
// nullable hợp lệ trong dòng (RYLXDH/ybdm/gg/sccj/dllx null) giữ
// nguyên qua guard nullableStr/optNum cũ — không siết tầng field
// [Required] trong vòng này.
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

/** Nhân viên/bác sĩ HIS theo chức vụ — 14 dòng probe dot-125; RYLXDH toàn null. */
export const HisDoctorSchema = z
  .object({
    RYDM: nullableStr, RYXM: nullableStr, RYGW: nullableStr, RYDM_HIS: nullableStr,
    RYLXDH: nullableStr, RYKSJS: nullableStr, RYZC: nullableStr,
  })
  .passthrough();
export type HisDoctor = z.infer<typeof HisDoctorSchema>;

export async function getHisDoctor(organizeId: string): Promise<HisDoctor[]> {
  const token = await getAppToken();
  // dot-2074/2084: schema transform input unknown — T là OUTPUT (post dot-2081),
  // không cast, tránh tsc suy T thành kiểu input (mẫu EMR callManage).
  return manageClient().post<HisDoctor[]>(
    '/api/lis/HisDoctorQuery',
    manageEnvelope({}, organizeId),
    typedRows(HisDoctorSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

// ---------------------------------------------------------------------------
// Hạng mục thu phí — dot-133 (#146, OR /mau-phi), copy mẫu HOSP dot-81/116
// đã chứng minh: POST /api/BaseData/GetChargeItemPage, Data {offset, limit,
// queryParams:{keyword?}}; probe-gate dot-133 (2026-12-14): code 10000,
// total 23949, keyword "门诊" → 72. KHÔNG dùng GetChargeItemList (quirk
// vendor: keyword rỗng → LIKE NULL → 0 dòng). Đây là danh mục phí CHUNG
// (trùng chức năng HOSP), KHÔNG phải mẫu phí mổ nội bộ OR (SysChargeTemplate
// vẫn BLOCKED-NO-API).
// ---------------------------------------------------------------------------

// dot-2273 (partial-fix225, đóng residual field-level dot-2218;
// mẫu web-base-hosp dot-2265/2272 cùng VO/endpoint): spec .NET
// trực tiếp — SysChargeItemVO (NewtouchHIS.Base.Domain) sfxmId
// int, sfxmCode/sfxmmc/sfdlCode/py/dw/zfxz/mzzybz/sfbz [Required]
// string Nullable:False, dj/zfbl decimal [Required] (zfbl âm hợp
// lệ theo VO, 0 thật giữ), ybdm/gg/sccj string? Nullable:True,
// dllx string? (LEFT JOIN c.Name trong ChargeItemService.
// GetChargeItemPage, where zt="1" + sfdlCode!="18" + join category
// loại TCM/WM/cl, chiếu từng field). Probe read-only toàn tập
// superset reachable (NewtouchHIS_Base.dbo.xt_sfxm zt='1' mọi
// OrganizeId, 5854 dòng; endpoint còn lọc org/keyword/join nên
// subset hẹp hơn): sfxmId/dj/zfbl null = 0 (dj=0 thật 339 dòng),
// sfxmCode/sfxmmc/sfdlCode/py/zfxz/mzzybz/sfbz null/trắng = 0,
// chỉ dw trắng thật 386/5854. Nay reqStr/reqInt/reqNum cho field
// đã chứng minh, dw/ybdm/gg/sccj/dllx strictNullableStr (null/
// thiếu giữ, sai kiểu fail-closed thay ép chuỗi/nuốt null của
// nullableStr/optNum cũ). Payload lệch spec ném ở schema → route
// /api/mau-phi 502 tường minh thay 200 dòng thiếu mã/tên/giá giả.
// HisDoctor giữ nullableStr cũ (entity không [Required], RYLXDH
// null thật) — không siết.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
const reqNum = z.number().finite();
const strictNullableStr = z.string().nullable().optional();

/** 1 hạng mục thu phí — SysChargeItemVO, GetChargeItemPage (field-level dot-2273). */
export const ChargeItemSchema = z
  .object({
    sfxmId: reqInt,
    sfxmCode: reqStr,
    sfxmmc: reqStr,
    sfdlCode: reqStr,
    py: reqStr,
    // dw [Required] nhưng 386/5854 dòng zt='1' trắng thật
    // (probe dot-2273) -> strictNullableStr, không reqStr.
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

// dot-2274 (partial-fix226, đóng residual verify265; mẫu
// web-base-hosp dot-2190 cùng endpoint): spec .NET trực tiếp —
// BaseDataController.GetChargeItemPageAsync: service null → FAIL,
// chỉ SUCCESS kèm Data=itemData; ChargeItemService.
// GetChargeItemPage → BaseDmnService.GetJoinPageList luôn
// rows=ToPageListAsync(PageIndexOffset(offset,limit),limit,
// totalNumber), total=totalNumber (int C#) — rows luôn List khi
// SUCCESS, không nhánh rows null/thiếu (PageResponseRow.rows T?
// chỉ là khai báo generic). BFF gửi offset=(page-1)*pageSize,
// limit=pageSize (safePage/safePageSize) → rows.length xác định
// duy nhất theo (total,page,pageSize). Nay bỏ .nullable()/
// .optional() + `rows ?? []` cũ (từng biến rows null/thiếu/slice
// lệch thành danh sách rỗng/thiếu dòng giả thành công): rỗng thật
// []+0, trang vượt cuối []/total>0, partial page cuối giữ nguyên;
// rows null/thiếu, total rác (âm/lẻ/không safe-int), slice lệch
// → fail-closed ở schema, route /api/mau-phi trả 502 tường minh.
// Không siết field-level ngoài phạm vi (dot-2273 đã đóng).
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

/** dot-1788: page/pageSize qua runtime cast (NaN/lẻ/≤0, pageSize >100)
 * lọt offset/limit không hợp lệ upstream và totalPages NaN — chuẩn hóa
 * như parsePageParams (page nguyên ≥1, pageSize nguyên 1–100), sai về
 * mặc định 1/20 thay vì gửi trần. Route vẫn throw 400 qua parsePageParams. */
function safePage(page: number): number {
  return Number.isInteger(page) && page >= 1 ? page : 1;
}
function safePageSize(pageSize: number): number {
  return Number.isInteger(pageSize) && pageSize >= 1 ? Math.min(pageSize, 100) : 20;
}

/** Offset 0-based cho action Page từ page 1-based. */
export function pageOffset(page: number, pageSize: number): number {
  return (safePage(page) - 1) * safePageSize(pageSize);
}

/** Gói kết quả Page thành CatalogPage (totalPages ≥ 1 kể cả total 0). */
export function toCatalogPage<T>(rows: T[], total: number, page: number, pageSize: number): CatalogPage<T> {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  const safePg = safePage(page);
  const safeSize = safePageSize(pageSize);
  return { rows, total: safeTotal, page: safePg, pageSize: safeSize, totalPages: Math.max(1, Math.ceil(safeTotal / safeSize)) };
}

/** Body Data cho GetChargeItemPage: keyword qua queryParams.keyword (đã verify live). */
export function buildChargeItemPageQuery(keyword: string, page: number, pageSize: number) {
  const kw = keyword.trim();
  return {
    offset: pageOffset(page, pageSize),
    limit: safePageSize(pageSize),
    queryParams: kw ? { keyword: kw } : {},
  };
}

/**
 * Nhãn ngoại/nội trú từ mzzybz: 0 chung / 1 ngoại trú / 2 nội trú; khác → mã gốc.
 * dot-1424: rỗng -> '—' như các ô kề dùng cell()/formatCellValue trong
 * ChargeItemSearch (scopeLabel render thẳng vào td), không 'Chưa có dữ liệu'.
 */
export function mzzybzLabel(code: string | null | undefined): string {
  const c = code?.trim();
  if (c === '0') return 'Chung (ngoại + nội trú)';
  if (c === '1') return 'Ngoại trú';
  if (c === '2') return 'Nội trú';
  return c ? `Mã ${c} (chưa xác minh ý nghĩa)` : '—';
}

/** Trang hạng mục thu phí — GetChargeItemPage (phân trang server-side, total 23949 demo). */
export async function getChargeItemPage(
  organizeId: string,
  opts: { keyword?: string; page?: number; pageSize?: number } = {},
): Promise<CatalogPage<ChargeItem>> {
  const page = safePage(opts.page ?? 1);
  const pageSize = safePageSize(opts.pageSize ?? 20);
  const token = await getAppToken();
  const data = await manageClient().post<{ rows: ChargeItem[]; total: number }>(
    '/api/BaseData/GetChargeItemPage',
    manageEnvelope(buildChargeItemPageQuery(opts.keyword ?? '', page, pageSize), organizeId),
    PageDataSchema(ChargeItemSchema, page, pageSize),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return toCatalogPage(data.rows, data.total, page, pageSize);
}
