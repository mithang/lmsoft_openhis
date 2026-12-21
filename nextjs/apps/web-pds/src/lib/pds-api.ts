import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl, pdsApiUrl } from './env';
import { identityText } from './identity-text';
import { intParamOf } from './int-param';

/**
 * Client BFF gọi PDS.API 5337 + WebAPI.Manage 8016 — dot-73 #82: tra cứu tồn
 * kho thuốc + bộ phận nhà thuốc theo thuốc (portal PDS). COPY pattern dot-72
 * (web-cis/src/lib/manage-api.ts):
 *
 * Luồng xác thực (đã verify bằng re-probe 2026-12-13 ~05:36 ICT, /tmp/dot73-reprobe.py):
 * - BFF gọi AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"PDS", Data:"API.Manage"}` → app-token (JWT), TTL 1h.
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * - `Stock/query` (5337) chấp nhận JWT AuthCenter qua header Bearer — nhưng
 *   body KHÔNG được kèm `TokenType`: kèm `TokenType:"PDS"` → 40004
 *   TOKEN_TYPE_NOT_MATCH (re-probe R3); bỏ TokenType → code 10000 (R3b).
 *   Token GUID của `Auth/GetToken` (cần mật khẩu user) KHÔNG dùng ở BFF —
 *   BFF không giữ mật khẩu user sau login.
 * - `EmpowermentPharmacyDepartmentQuery` KHÔNG có `[DefaultAuthorize]` —
 *   gọi không token vẫn code 10000 (re-probe R4, ep6/ep9).
 * - Danh mục thuốc `GetMedicineList` (8016) dùng cùng app-token, envelope
 *   `RequestBus<T>` `{AppId, OrganizeId, Timestamp, Data}`.
 *
 * GIỚI HẠN THẬT (đọc code vendor + probe, KHÔNG bịa):
 * - `Stock/query` chỉ trả 7 field: ypCode/ypmc/lyyf/lyyfmc/kscl/djsl/kysl
 *   (StockQueryResponseDTO: kscl = tồn kho đơn vị nhỏ, djsl = đóng băng đơn
 *   vị nhỏ, kysl = khả dụng đơn vị nhỏ). KHÔNG có lô (ph), hạn dùng (yxq),
 *   nhà cung cấp — nên trang tồn kho KHÔNG lọc được "sắp hết hạn" và KHÔNG
 *   có lịch sử nhập/xuất của lô (không endpoint nào trả 2 thứ đó).
 * - Đơn vị (zxdw), quy cách (ypgg), nhà sản xuất (ycmc), giá bán lẻ (lsj),
 *   ypId lấy từ danh mục thuốc 8016, join theo ypCode.
 * - Thuốc chưa từng có bản ghi tồn ở kho đó thì KHÔNG có dòng trong kết quả
 *   (probe ep12: hỏi 300 mã ở kho 00000018 → trả 216 dòng); trang ghi rõ.
 * - Danh sách kho: dot-1487 lấy động theo phiên qua
 *   PharmacyDrugStorage/PharmacyDepartmentList (kho user được gán, xem
 *   lib/yfbm-options.ts) — không còn hardcode 4 kho demo.
 */

/** AppId PDS đã verify: POST 8015 /api/Auth/GetAppToken {AppId:"PDS", Data:"API.Manage"} → code 10000. */
export const PDS_APP_ID = 'PDS';
/** Target token cho WebAPI.Manage (dùng chung cho cả PDS.API 5337 — cùng JWT AuthCenter). */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/** Tổ chức demo — giá trị mặc định đã probe (dùng khi session thiếu TopOrganizeId). */
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
/** Ngưỡng "sắp hết hàng" mặc định hiển thị (kysl <= ngưỡng). Bệnh viện chưa đặt ngưỡng qua API. */
export const LOW_STOCK_DEFAULT_THRESHOLD = 10;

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

let _pdsClient: ApiClient | null = null;
function pdsClient(): ApiClient {
  _pdsClient ??= new ApiClient({ baseUrl: pdsApiUrl(), timeoutMs: 60000, maxRetries: 1 });
  return _pdsClient;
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
export async function getAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: PDS_APP_ID, Data: MANAGE_TOKEN_TARGET },
    AppTokenSchema,
  );
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

/** Timestamp envelope vendor: "yyyy-MM-dd HH:mm:ss" (đúng format probe đã gọi thành công). */
export function formatPdsTimestamp(d = new Date()): string {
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
  return { AppId: PDS_APP_ID, OrganizeId: organizeId, Timestamp: formatPdsTimestamp(), Data: data };
}

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (raw JSON /tmp/dot73-probe/).
// Field bắt buộc/nullable theo spec .NET + probe từng schema; KHÔNG đổi tên,
// KHÔNG dịch giá trị dữ liệu (tên nhà sản xuất tiếng Trung giữ nguyên như API trả).
// ---------------------------------------------------------------------------

// dot-2302 (partial-fix254, verify294): guard field-level cho
// Medicine/PharmacyDept (mẫu web-or dot-2273, base-hosp
// dot-2265/2272 cùng SysMedicineVVO, sett dot-2301). Trước đây
// mọi field qua nullableStr/nullableNum lỏng dot-2075 nên dòng
// {}/all-null/thiếu/trắng/sai kiểu qua schema → BFF trả 200
// dòng thuốc/dược thiếu mã/tên/giá giả. Nay field bắt buộc
// theo spec+probe (chi tiết ở từng schema dưới) fail-closed ở
// schema (route catch → 502 tường minh); [] rỗng thật
// (typedRows dot-2244, guard Data dot-2294/2295) và null/trắng
// thật ở field nullable giữ nguyên. StockRow siết field-level
// ở dot-2319 (xem khối spec trên StockRowSchema).
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
// decimal non-nullable .NET: số hữu hạn thật (kể cả 0), thiếu/
// null/sai kiểu fail-closed thay vì nuốt thành null.
const reqNum = z.number().finite();
// string/decimal? nullable: null/thiếu/trắng thật giữ nguyên,
// sai kiểu (số/bool/object/mảng ở string; chuỗi/bool/object/
// mảng/Infinity/NaN ở số) fail-closed thay ép chuỗi/nuốt null.
const strictNullableStr = z.string().nullable().optional();
const strictNullableNum = z.number().finite().nullable().optional();

/**
 * 1 dòng tồn kho — Stock/query ep1/ep12 (chỉ 7 field, xem ghi chú đầu file).
 * dot-2319 (partial-fix271, verify311): field-level theo spec+probe.
 * Spec .NET trực tiếp: StockController.cs:46-54 Query ->
 * DrugStorageApp.StockQuery (cs:168-188; yplist rỗng -> data null,
 * còn lại drugStockInfos = List + AddRange SelectStock từng thuốc)
 * -> DrugStoragePartDmnService.SelectStock (cs:367-386) SQL:
 * ypCode=kcxx.ypdm, ypmc=yp.ypmc (INNER JOIN V_S_xt_yp =
 * xt_yp zt='1' INNER JOIN xt_ypsx, + INNER JOIN V_S_xt_ypsx),
 * lyyf=kcxx.yfbmCode, lyyfmc=yfbm.yfbmmc (LEFT JOIN xt_yfbm
 * zt='1'), SUM(kcxx.kcsl) AS kcsl, SUM(kcxx.djsl) djsl,
 * SUM(kcxx.kcsl-kcxx.djsl) kysl, WHERE OrganizeId/yfbmCode/ypdm
 * bằng tham số + kcxx.zt='1', GROUP BY ypdm/ypmc/yfbmCode/yfbmmc.
 * DTO DrugStockInfo (StockQueryResponseDTO.cs:19-56): ypCode/
 * ypmc/lyyf/lyyfmc string, kscl/djsl/kysl int non-nullable.
 * LƯU Ý alias SQL là kcsl, DTO là kscl -> kscl không được gán,
 * luôn serialize 0 (khớp fixture thật kscl 0); vẫn int bắt buộc.
 * Probe SELECT read-only 2026-12-21, superset reachable (bỏ
 * equality ypdm/yfbmCode/OrganizeId, giữ JOIN+zt='1'): 602 nhóm
 * từ 1114 dòng kcxx zt='1', 4 lyyf; cột kcxx.ypdm/yfbmCode/kcsl/
 * djsl, xt_yp.ypmc, xt_yfbm.yfbmmc đều NOT NULL; ypCode/ypmc/
 * lyyf null/trắng 0/602; kcsl SUM 0..2000, djsl 0..20, kysl
 * 0..2000 (305 nhóm kysl=0, 584 nhóm djsl=0 — 0 thật giữ);
 * lyyfmc null/trắng 0/602 ở demo NHƯNG LEFT JOIN zt='1' nên
 * dược bị tắt/xóa khi kcxx còn zt='1' thì lyyfmc null thật
 * theo cấu trúc -> strictNullableStr (null/thiếu/trắng giữ,
 * sai kiểu fail), không reqStr. Còn lại reqStr/reqInt:
 * dòng {}/all-null/thiếu/trắng/sai kiểu từng field bắt buộc
 * fail-closed (route catch -> 502) thay dòng tồn thiếu mã/tên/
 * số giả 200; [] rỗng thật + data null toàn phần (yplist rỗng)
 * + passthrough giữ nguyên.
 */
export const StockRowSchema = z
  .object({
    ypCode: reqStr,
    ypmc: reqStr,
    lyyf: reqStr,
    // LEFT JOIN xt_yfbm zt='1': null thật khi dược tắt/xóa.
    lyyfmc: strictNullableStr,
    kscl: reqInt,
    djsl: reqInt,
    kysl: reqInt,
  })
  .passthrough();
export type StockRow = z.infer<typeof StockRowSchema>;

/**
 * 1 thuốc trong danh mục — GetMedicineList ep11 / GetMedicinePage (300 dòng;
 * chỉ khai field dùng tới). Field bổ sung dot-115 #127 khớp response thật
 * GetMedicinePage đã probe (2026-12-14: Aspirin 00001904-1 jx '3').
 * Dạng bào chế chỉ có mã `jx` (không tên dạng — drug-formulations dot-113
 * cũng chỉ có jxCode mã thô); tên nhà sản xuất `ycmc` giữ nguyên văn.
 */
// dot-2302 field-level: spec .NET trực tiếp — GetMedicineList
// (BaseDataController.cs:52-65) + GetMedicinePage (cs:73-88)
// trả SysMedicineVVO (ValueObjects/Dictionary/SysMedicineVVO.cs),
// service SysMedicineService.cs:20-41/48-69 lọc OrganizeId=org
// && zt="1" trên view V_C_xt_yp (= xt_yp INNER JOIN xt_ypsx,
// zt tính CASE cả hai '1', không LEFT JOIN). VO [Required] +
// Nullable:False: ypId int (cs:21), ypCode (cs:30), ypmc
// (cs:39), py (cs:65), bzs decimal (cs:106), bzdw (cs:115),
// zxdw (cs:156), djdw (cs:165), lsj decimal (cs:174), zfbl
// decimal (cs:191), zfxz (cs:200), dlCode (cs:209), ycmc
// (cs:234), zt (cs:455), ybbz (cs:482); Nullable:True: jl
// decimal? (cs:89), jldw (cs:97), pfj decimal? (cs:182), jx
// (cs:217), yfCode (cs:225), ypgg (cs:329), ybdm (cs:337).
// Probe read-only reachable zt='1' mọi org (300 dòng/1 org,
// 2026-12-21): cột xt_yp/xt_ypsx NOT NULL + null/trắng=0/300 ở
// mọi field [Required] TRỪ ycmc trắng thật 6/300 (null 0) →
// ycmc strictNullableStr như base-hosp dot-2272, không reqStr.
// Field nullable cột YES: yfCode null 86 + trắng 214/300, ybdm
// null 14/300; ypgg/jx/jldw/pfj/jl null/trắng=0 nhưng cột
// nullable → strictNullable, không siết req. zfbl min 0, lsj
// min 0.02, bzs min 1 → reqNum giữ 0 thật.
export const MedicineSchema = z
  .object({
    ypId: reqInt,
    ypCode: reqStr,
    ypmc: reqStr,
    py: reqStr,
    ypgg: strictNullableStr,
    zxdw: reqStr,
    // ycmc [Required] nhưng 6/300 dòng zt='1' trắng thật (probe
    // dot-2302) -> strictNullableStr, không reqStr.
    ycmc: strictNullableStr,
    lsj: reqNum,
    djdw: reqStr,
    pfj: strictNullableNum,
    jx: strictNullableStr,
    yfCode: strictNullableStr,
    jl: strictNullableNum,
    jldw: strictNullableStr,
    bzs: reqNum,
    bzdw: reqStr,
    ybdm: strictNullableStr,
    zt: reqStr,
    ybbz: reqStr,
    dlCode: reqStr,
    zfxz: reqStr,
    zfbl: reqNum,
  })
  .passthrough();
export type Medicine = z.infer<typeof MedicineSchema>;

/**
 * 1 bộ phận nhà thuốc — EmpowermentPharmacyDepartmentQuery ep6/ep9.
 * dot-2302 field-level: entity SysPharmacyDepartmentVEntity
 * (Newtouch.PDS.Infrastructure/Entity/V/, [Table V_S_xt_yfbm],
 * không [Required]: yfbmId int, yjbmjb byte, còn lại string);
 * service SelectEmpowermentYfbmByYp
 * (SysPharmacyDepartmentDmnService.cs:27-44) SELECT DISTINCT
 * yfbm.* từ V_S_xt_yfbm (= SELECT ... FROM xt_yfbm, không
 * JOIN) với yfbm.zt='1' + OrganizeId=org (INNER JOIN phía
 * thuốc chỉ thu hẹp tập dòng). Probe read-only superset
 * zt='1' mọi org (4 dòng/1 org): mọi cột xt_yfbm NOT NULL,
 * null/trắng=0/4 từng field (yfbmId min 8, yjbmjb 1..2,
 * mzzybz '3') → cả 8 field req.
 */
export const PharmacyDeptSchema = z
  .object({
    yfbmId: reqInt,
    yfbmmc: reqStr,
    yfbmCode: reqStr,
    OrganizeId: reqStr,
    mzzybz: reqStr,
    yjbmjb: reqInt,
    ksCode: reqStr,
    zt: reqStr,
  })
  .passthrough();
export type PharmacyDept = z.infer<typeof PharmacyDeptSchema>;


// dot-2244 (partial-fix196, đảo lọc lặng dot-2119, mẫu
// dot-2236..2243 nhưng đối chiếu caller web-pds trực tiếp):
// spec .NET — Medicine: GetMedicineList
// BusResult<List<SysMedicineVVO>> (BaseDataController.cs:52,
// service SysMedicineService.cs:20,41 Adapt từ query zt="1";
// itemData null -> FAIL cs:60-63 nên SUCCESS không null),
// GetMedicinePage BusResult<PageResponseRow<List<SysMedicineVVO>>>
// (cs:73, service cs:48,69; rows siết ở dot-2291 dưới đây).
// Stock: Stock/query (StockController.cs:46,52) ->
// StockQueryResponseDTO.drugStockInfos List<DrugStockInfo>
// (StockQueryResponseDTO.cs:13); app khởi tạo List rỗng rồi
// AddRange SelectStock/FindList (DrugStorageApp.cs:168-182,
// DrugStoragePartDmnService.cs:367,386), riêng yplist null/rỗng
// trả data null (DrugStorageApp.cs:170; field siết ở dot-2291).
// PharmacyDept:
// EmpowermentPharmacyDepartmentQuery
// (PharmacyDepartmentController.cs:174,180) ->
// List<SysPharmacyDepartmentVEntity> qua FindList
// (SysPharmacyDepartmentDmnService.cs:27,44), rỗng thật [] khi
// thuốc chưa ủy quyền dược nào. Phần tử luôn là object
// entity/VO/DTO dựng từ query/Adapt/FindList, không bao giờ
// null/số/chuỗi/mảng/bool. Lọc lặng biến payload lệch spec
// thành danh sách thiếu dòng giả thành công. Nay fail-closed:
// dòng rác ném lỗi để caller hiện lỗi tường minh. Rỗng thật []
// giữ nguyên; không siết tầng field ngoài rowSchema hiện có
// (field-level Medicine/PharmacyDept siết ở dot-2302, StockRow
// ở dot-2319, đều theo spec+probe).
// dot-2319: generic theo schema (mẫu PageDataSchema web-or) —
// output StockRow hết optional nên union schema ở test không
// còn suy được T chung; hành vi runtime z.array giữ nguyên.
export function typedRows<S extends z.ZodTypeAny>(rowSchema: S) {
  return z.array(rowSchema);
}

/**
 * Response Stock/query: { drugStockInfos: [...] } hoặc data null
 * (yplist rỗng — ep2). dot-2291 (partial-fix243, verify283): khi
 * DTO có mặt, drugStockInfos luôn là List khởi tạo + AddRange
 * (DrugStorageApp.cs:171-182), không bao giờ null/thiếu — field
 * null/thiếu/không mảng kèm SUCCESS là lệch spec → fail-closed
 * thay tồn kho rỗng giả. Riêng data null toàn phần là rỗng thật
 * theo spec (yplist null/rỗng, DrugStorageApp.cs:170, controller
 * StockController.cs:46-52 vẫn SUCCESS) nên queryStock giữ
 * data?.drugStockInfos fallback [] cho đúng nhánh đó.
 */
export const StockQueryDataSchema = z
  .object({ drugStockInfos: typedRows(StockRowSchema) })
  .passthrough();

const FULL_LIST_TTL_MS = 60_000;
interface CachedFullList {
  rows: unknown[];
  fetchedAtMs: number;
}
const fullListCache = new Map<string, CachedFullList>();

async function getCachedFullList<T>(key: string, loader: () => Promise<T[]>): Promise<T[]> {
  const cached = fullListCache.get(key);
  if (cached && Date.now() - cached.fetchedAtMs < FULL_LIST_TTL_MS) return cached.rows as T[];
  const rows = await loader();
  fullListCache.set(key, { rows, fetchedAtMs: Date.now() });
  return rows;
}

/**
 * dot-2295 (partial-fix247, verify287): guard Data của
 * GetMedicineList. Spec .NET trực tiếp:
 * BaseDataController.cs:52-65 BusResult<List<SysMedicineVVO>>,
 * itemData null → FAIL, SUCCESS chỉ khi Data = itemData non-null;
 * SysMedicineService.cs:20,41 list qua GetByWhereWithAttr rồi
 * Adapt<List<SysMedicineVVO>> — tổ chức không có thuốc zt="1"
 * nào là [] thật, không có nhánh SUCCESS+Data null. Envelope
 * BusResultSchema bọc data .nullable().optional() nên
 * SUCCESS+null/thiếu lọt qua ApiClient thành null đội lốt
 * Medicine[]; caller medicines/stock/pharmacy-departments gọi
 * .filter/.map/.find trên null → TypeError, route trả 502
 * không tường minh, và null còn bị cache 60s trong
 * getCachedFullList. Nay fail-closed ngay trong loader (ném
 * trước khi cache), [] thật giữ nguyên. Field-level siết ở
 * dot-2302 (dòng {}/all-null fail-closed).
 */
export function requireMedicineRows(data: Medicine[] | null | undefined): Medicine[] {
  if (!data) throw new Error('Dữ liệu danh mục thuốc trả về không đúng định dạng');
  return data;
}

/** Danh mục thuốc đầy đủ (300 dòng demo) qua 8016, cache 60s. */
export async function getMedicineList(organizeId: string): Promise<Medicine[]> {
  return getCachedFullList(`medlist:${organizeId}`, async () => {
    const token = await getAppToken();
    // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
    const data = await manageClient().post<Medicine[] | null>(
      '/api/BaseData/GetMedicineList',
      manageEnvelope({}, organizeId),
      typedRows(MedicineSchema),
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return requireMedicineRows(data);
  });
}

// ---------------------------------------------------------------------------
// Danh mục thuốc phân trang — dot-115 #127 (mẫu HOSP dot-81 manage-api.ts,
// gộp vào pds-api.ts vì PDS đã có sẵn app-token/envelope/client 8016 dot-73).
// Probe-gate 2026-12-14: AppId PDS → API.Manage GetMedicinePage code 10000,
// total 300; keyword 'Aspirin' → 1 (00001904-1); keyword/mã giả → total 0;
// queryParams.ypdm tra đúng 1 thuốc. Keyword khớp ypCode == keyword hoặc
// ypmc.Contains(keyword) phía vendor. Chỉ đọc — thêm/sửa thuốc chờ ghi #1.
// ---------------------------------------------------------------------------

// dot-2291 (partial-fix243, verify283): rows bắt buộc là mảng —
// đối chiếu service gán rows chứ không chỉ kiểu T? nullable ở
// PageResponse.cs:15: SysMedicineService.GetMedicinePage
// (SysMedicineService.cs:48,68-69) qua BaseDmnService.GetPageList
// (BaseDmnService.cs:208-213) rows = result của ToPageListAsync
// (luôn List, rỗng thật []+total 0, trang vượt cuối []+total>0)
// rồi Adapt<PageResponseRow<List<SysMedicineVVO>>>; controller
// BaseDataController.cs:73-88 itemData null → FAIL, SUCCESS thì
// Data là object trang đó. rows null/thiếu/không mảng kèm
// SUCCESS là lệch spec → fail-closed thay trang thuốc rỗng giả.
// total giữ nguyên; field dòng siết ở dot-2302.
export const MedicinePageDataSchema = z
  .object({ rows: typedRows(MedicineSchema), total: z.number().int().nonnegative() })
  .passthrough();

export interface MedicinePage {
  rows: Medicine[];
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

/** Body Data cho GetMedicinePage: offset/limit + keyword qua queryParams.keyword. */
export function buildMedicinePageQuery(keyword: string, page: number, pageSize: number) {
  const kw = keyword.trim();
  return {
    offset: (page - 1) * pageSize,
    limit: pageSize,
    queryParams: kw ? { keyword: kw } : {},
  };
}

/** Chọn đúng 1 thuốc theo mã trong các dòng trả về. */
export function findMedicineByCode(rows: Medicine[], ypCode: string): Medicine | null {
  return rows.find((r) => r.ypCode === ypCode) ?? null;
}

/** Trang thuốc — GetMedicinePage (phân trang server-side, total 300 demo). */
export async function getMedicinePage(
  organizeId: string,
  opts: { keyword?: string; page?: number; pageSize?: number } = {},
): Promise<MedicinePage> {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;
  const token = await getAppToken();
  const data = await manageClient().post<{ rows: Medicine[]; total: number }>(
    '/api/BaseData/GetMedicinePage',
    manageEnvelope(buildMedicinePageQuery(opts.keyword ?? '', page, pageSize), organizeId),
    MedicinePageDataSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  // dot-2291: envelope bọc data nullable — SUCCESS mà Data
  // null/thiếu là lệch spec (controller FAIL khi itemData null),
  // lỗi tường minh thay trang rỗng giả.
  if (!data) throw new Error('Dữ liệu danh mục thuốc trả về không đúng định dạng');
  return {
    rows: data.rows,
    total: data.total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(data.total / pageSize)),
  };
}

/** 1 thuốc theo mã — GetMedicinePage với queryParams.ypdm (đã verify live). */
export async function getMedicineByCode(organizeId: string, ypCode: string): Promise<Medicine | null> {
  const token = await getAppToken();
  const data = await manageClient().post<{ rows: Medicine[]; total: number }>(
    '/api/BaseData/GetMedicinePage',
    manageEnvelope({ offset: 0, limit: 20, queryParams: { ypdm: ypCode } }, organizeId),
    MedicinePageDataSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  // dot-2291: như getMedicinePage — Data null/thiếu kèm SUCCESS
  // là lệch spec, không phải "không tìm thấy thuốc" (rỗng thật
  // là rows [] + total 0 → findMedicineByCode trả null như cũ).
  if (!data) throw new Error('Dữ liệu danh mục thuốc trả về không đúng định dạng');
  return findMedicineByCode(data.rows, ypCode);
}

/**
 * Tồn kho 1 kho: Stock/query với toàn bộ ypCode của danh mục.
 * Body KHÔNG kèm TokenType (kèm → 40004 TOKEN_TYPE_NOT_MATCH với JWT app-token).
 */
export async function queryStock(organizeId: string, yfbm: string, ypCodes: string[]): Promise<StockRow[]> {
  const token = await getAppToken();
  const data = await pdsClient().post<{ drugStockInfos: StockRow[] } | null>(
    '/api/Stock/query',
    {
      AppId: PDS_APP_ID,
      OrganizeId: organizeId,
      Timestamp: formatPdsTimestamp(),
      yplist: ypCodes.map((ypCode) => ({ ypCode, lyyf: yfbm })),
    },
    StockQueryDataSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return data?.drugStockInfos ?? [];
}

/**
 * dot-2294 (partial-fix246, verify286): guard Data của
 * EmpowermentPharmacyDepartmentQuery. Spec .NET trực tiếp:
 * PharmacyDepartmentController.cs:174-182 gán
 * resp.data = SelectEmpowermentYfbmByYp(...) rồi SUCCESS;
 * SysPharmacyDepartmentDmnService.cs:27,44 trả
 * FindList<SysPharmacyDepartmentVEntity> (DmnServiceBase.cs:90-94
 * → SqlSugar Ado.SqlQuery, DbShims.cs:25-28) — luôn List, thuốc
 * chưa ủy quyền dược nào / ypId không tồn tại là [] thật, lỗi
 * SQL/auth/validate đi nhánh FAIL của CommonExecute
 * (ApiControllerBase.cs:54-91), không có nhánh SUCCESS+Data null.
 * Envelope BusResultSchema bọc data .nullable().optional() nên
 * SUCCESS+null/thiếu vẫn lọt qua ApiClient thành null đội lốt
 * PharmacyDept[]; `data ?? []` cũ biến lệch spec thành "chưa ủy
 * quyền dược nào" giả. Nay fail-closed, [] thật giữ nguyên.
 * Field-level siết ở dot-2302 (dòng {}/all-null fail-closed).
 */
export function requirePharmacyDeptRows(data: PharmacyDept[] | null | undefined): PharmacyDept[] {
  if (!data) throw new Error('Dữ liệu bộ phận nhà thuốc trả về không đúng định dạng');
  return data;
}

/** Bộ phận nhà thuốc theo ypId. */
export async function queryPharmacyDepartments(organizeId: string, ypId: string): Promise<PharmacyDept[]> {
  const data = await pdsClient().post<PharmacyDept[] | null>(
    '/api/PharmacyDepartment/EmpowermentPharmacyDepartmentQuery',
    { AppId: PDS_APP_ID, organizeId, ypId, Timestamp: formatPdsTimestamp() },
    typedRows(PharmacyDeptSchema),
  );
  return requirePharmacyDeptRows(data);
}

// ---------------------------------------------------------------------------
// Hàm thuần (unit-test được): join + lọc + phân trang.
// ---------------------------------------------------------------------------

export interface EnrichedStockRow {
  ypCode: string;
  ypmc: string;
  lyyf: string;
  lyyfmc: string;
  kscl: number;
  djsl: number;
  kysl: number;
  ypId: number | null;
  ypgg: string | null;
  zxdw: string | null;
  ycmc: string | null;
  lsj: number | null;
  py: string | null;
}

/** Join dòng tồn với danh mục thuốc theo ypCode (thuốc không có trong danh mục giữ nguyên, ypId null). */
export function joinStockWithMedicines(stockRows: StockRow[], medicines: Medicine[]): EnrichedStockRow[] {
  const byCode = new Map<string, Medicine>();
  for (const m of medicines) {
    const code = (m.ypCode ?? '').trim();
    if (code && !byCode.has(code)) byCode.set(code, m);
  }
  return stockRows.map((r) => {
    const m = byCode.get((r.ypCode ?? '').trim());
    return {
      ypCode: r.ypCode ?? '',
      ypmc: r.ypmc ?? '',
      lyyf: r.lyyf ?? '',
      lyyfmc: r.lyyfmc ?? '',
      kscl: r.kscl ?? 0,
      djsl: r.djsl ?? 0,
      kysl: r.kysl ?? 0,
      ypId: m?.ypId ?? null,
      ypgg: m?.ypgg ?? null,
      zxdw: m?.zxdw ?? null,
      ycmc: m?.ycmc ?? null,
      lsj: m?.lsj ?? null,
      py: m?.py ?? null,
    };
  });
}

/** Lọc theo từ khóa (tên/mã/mã PY) + chỉ thuốc sắp hết (kysl <= ngưỡng). */
export function filterStockRows(
  rows: EnrichedStockRow[],
  keyword: string,
  lowOnly: boolean,
  lowThreshold: number,
): EnrichedStockRow[] {
  const q = keyword.trim().toLowerCase();
  return rows.filter((r) => {
    if (lowOnly && r.kysl > lowThreshold) return false;
    if (!q) return true;
    return (
      r.ypmc.toLowerCase().includes(q) ||
      r.ypCode.toLowerCase().includes(q) ||
      (r.py ?? '').toLowerCase().includes(q)
    );
  });
}

/** Phân trang BFF-side (API gốc không có phân trang). */
export function paginateRows<T>(rows: T[], page: number, pageSize: number): { rows: T[]; total: number; page: number; pageSize: number; totalPages: number } {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    rows: rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

/**
 * Nhãn cờ ngoại trú/nội trú của dược (xt_yfbm.mzzybz) — dot-105 #107.
 * Nghĩa lấy từ chính form vendor PDS
 * (Newtouch.PDS.Web/Views/PharmacyDepartment/Form.cshtml, select #mzzybz —
 * đã dịch trong cây .NET): 0 = Không phát thuốc, 1 = Thuốc ngoại trú,
 * 2 = Thuốc nội trú, 3 = Dùng chung ngoại trú/nội trú. Giá trị lạ/null
 * trả nguyên như API trả (không bịa nhãn).
 */
export function formatMzzybz(value: unknown): string {
  // dot-2066: qua identityText — mảng ['1']/bool/object/Infinity
  // (JSON runtime lệch kiểu khai) thành '—' thay nhãn giả
  // 'Thuốc ngoại trú'/'true'/'[object Object]'; cờ lạ thật ('9')
  // vẫn trả nguyên như API trả.
  const flag = identityText(value);
  switch (flag) {
    case '0':
      return 'Không phát thuốc';
    case '1':
      return 'Thuốc ngoại trú';
    case '2':
      return 'Thuốc nội trú';
    case '3':
      return 'Dùng chung ngoại trú/nội trú';
    default:
      return flag === '' ? '—' : flag;
  }
}

// ---------------------------------------------------------------------------
// Chi tiết thuốc 360° — #112 (dot-106): 2 tab trên trang chi tiết thuốc.
// Tab (a) "Nhà thuốc cấp phát" (#107, dữ liệu thật, không cần token).
// Tab (b) "Tồn kho theo nhà thuốc" (#106) — CHƯA MỞ ĐƯỢC, xem hằng dưới:
// Stock/query cần app-token đúng đích PDS (friend row His.NextJS→PDS);
// quyết này đang chờ user (hỏi ~18:45 ICT 2026-12-13, chưa trả lời).
// Token cross-aud AppId PDS → API.Manage (PDS.API không kiểm aud) CHỈ
// dùng để probe, KHÔNG dùng làm đường production cho tính năng mới —
// nên tab (b) hiện thông báo chờ quyết trung thực, KHÔNG gọi Stock/query,
// KHÔNG hiện số 0 giả, KHÔNG bịa dữ liệu.
// ---------------------------------------------------------------------------

/** Dạng tối thiểu của 1 dược mà tab (a) cần — khớp cả PharmacyDept lẫn DeptRow nội bộ của StockSearch. */
export interface DeptRowLike {
  yfbmCode: string | null | undefined;
  yfbmmc: string | null | undefined;
  mzzybz: string | number | null | undefined;
  yjbmjb: number | null | undefined;
  ksCode: string | null | undefined;
  zt: string | null | undefined;
}

/** 1 dược đã chuẩn hóa để hiển thị ở tab (a) — nhãn mzzybz theo form vendor (dot-105). */
export interface DeptDisplayRow {
  yfbmCode: string;
  yfbmmc: string;
  typeLabel: string;
  yjbmjb: number | null;
  ksCode: string;
  zt: string;
}

/** Map danh sách dược thô → dòng hiển thị tab (a); null/rỗng → "—" (không bịa). */
export function toDeptDisplayRows(depts: DeptRowLike[]): DeptDisplayRow[] {
  return depts.map((d) => ({
    yfbmCode: d.yfbmCode ?? '—',
    yfbmmc: d.yfbmmc ?? '—',
    typeLabel: formatMzzybz(d.mzzybz),
    yjbmjb: d.yjbmjb ?? null,
    ksCode: d.ksCode ?? '—',
    zt: d.zt ?? '—',
  }));
}

/**
 * Nội dung chờ quyết của tab (b) "Tồn kho theo nhà thuốc" — #112/#106.
 * Một nguồn duy nhất cho component + test, để nội dung không lệch nhau.
 * Khi có quyết friend row, tab (b) sẽ gọi Stock/query lặp theo từng yfbmCode
 * của tab (a) và hiện kysl + djsl từng dược, gắn cờ "Hết hàng" khi kysl = 0;
 * thuốc mồ côi (vd ypCode 00001949 — có kcxx nhưng không có trong danh mục
 * chuẩn V_S_xt_yp nên Stock/query trả []) hiện danh sách rỗng kèm ghi chú
 * "thuốc chưa có trong danh mục chuẩn", không báo lỗi.
 */
export const STOCK_BY_PHARMACY_WAITING = {
  title: 'Chưa xem được tồn kho theo nhà thuốc',
  endpoint: 'API gốc — tồn kho theo nhà thuốc (cần mã truy cập đúng đích PDS)',
  unlock:
    'Chờ quyết đường mã truy cập: đăng ký quan hệ ứng dụng cổng mới tới PDS rồi đổi máy chủ sang xin mã truy cập đúng đích.',
  lines: [
    'Tồn kho theo nhà thuốc chưa mở được vì máy chủ chưa có quyền gọi API gốc bằng mã truy cập đúng đích — quyết đăng ký quan hệ ứng dụng đang chờ người dùng.',
    'Khi mở khóa, mục này hiện tồn khả dụng + lượng đóng băng của thuốc ở từng nhà thuốc, gắn cờ "Hết hàng" khi khả dụng bằng 0; chỉ hiện hai lượng này (lượng còn lại của điểm cuối luôn bằng 0 nên không hiện).',
    'Thuốc chưa có trong danh mục chuẩn (ví dụ mã thuốc 00001949) sẽ hiện danh sách rỗng kèm ghi chú, không báo lỗi.',
    'Trong lúc chờ, mục này không hiện số 0 giả và không gọi điểm cuối tồn kho. Tồn của thuốc này ở kho đang xem đã hiện ở mục "Tồn kho / Đóng băng / Khả dụng" phía trên.',
  ],
} as const;
