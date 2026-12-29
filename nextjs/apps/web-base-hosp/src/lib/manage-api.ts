import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { intParamOf } from './int-param';

/**
 * Client BFF gọi WebAPI.Manage 8016 (`BaseData`) — dot-81 #81, CHỈ ĐỌC.
 * Danh mục thuốc / nhóm thu phí / hạng mục thu phí / vật tư, dữ liệu thật demo.
 *
 * Luồng xác thực (probe-gate dot-81, `tmp-dot81-probe/probe-results.json`
 * + xác minh bổ sung 2026-12-13 trong lúc build):
 * - AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"PDS", Data:"API.Manage"}` → app-token (JWT), TTL 1h.
 *   **AppId `His.NextJS` KHÔNG được cấp cho target này** (code 40004
 *   "Ứng dụng đích chưa cấp quyền mở quyền" — đã đăng ký app nhưng chưa có
 *   friend-relation tới `API.Manage`); `PDS`/`CIS`/`Sett`/`EMR`/`MRQC`
 *   đều 10000. Dùng tạm AppId `PDS` (đã chứng minh cho đúng endpoint này
 *   ở dot-73; PDS và CIS trả số dòng giống hệt nhau). Phương án đúng lâu
 *   dài: cấp friend-relation `His.NextJS → API.Manage` (quyết admin/vendor,
 *   KHÔNG tự ghi DB). Token CHỈ giữ trong bộ nhớ (cache in-memory theo
 *   `exp`), KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * - Envelope gửi 8016: `{AppId:"PDS", OrganizeId, Timestamp:"yyyy-MM-dd HH:mm:ss",
 *   Data:{...}}`, header `Authorization: Bearer <token>`. Response:
 *   `{HttpStatus:200, Message, BusData:{code:10000, msg, data}}` — code nằm
 *   trong `BusData.code` (ApiClient tự unwrap `BusData`).
 * - Tổ chức demo lấy từ session (TopOrganizeId), fallback hằng demo dưới đây
 *   như dot-73 (ghi rõ trong code).
 *
 * GIỚI HẠN THẬT (probe + đọc code vendor `SysMedicineService.cs:20-42`):
 * - Thuốc `GetMedicineList` → 300 dòng; `GetMedicinePage` phân trang server-side
 *   (total 300). Keyword khớp `ypCode == keyword || ypmc.Contains(keyword)`.
 *   Lấy 1 thuốc theo mã qua `GetMedicinePage` với `queryParams.ypdm == ypCode`
 *   (đã verify live: ypdm 01002022 → total 1, đúng "Hong hoa").
 * - `GetMedicinePage` với `queryParams.keyword` đã verify live ("Hong hoa" → 1,
 *   "Hong" → 4). `queryParams.code` khớp `dlCode` (mã đại loại thuốc; "01" → 78).
 * - Nhóm thu phí `GetChargeCategory` → 57 dòng; keyword "Phi" → 54 dòng.
 * - Hạng mục thu phí: **KHÔNG dùng action `List`** — quirk vendor: `GetChargeItemList`/
 *   `GetMaterialItemList` dùng SQL `sfxmmc like '%'+@keyword+'%'`, keyword null/rỗng
 *   → 0 dòng (LIKE NULL). Dùng `GetChargeItemPage` cho cả list lẫn tìm kiếm
 *   (total 23949; từ khóa tiếng Trung nghĩa "ngoại trú" trong
 *   dữ liệu gốc → 72, đã verify live; nguyên văn từ khóa nằm ở
 *   e2e dot81, mã nguồn giữ 0 ký tự CJK theo dot-3115).
 *   `queryParams.code` khớp `sfdlCode == code || sfxmCode == code` (đã verify live:
 *   code "04" → 16560, code "20240613" → 5; code "104" → 0 vì KHÔNG có hạng mục
 *   nào mang sfdlCode 104 — tập dlCode của nhóm và tập sfdlCode của hạng mục chỉ
 *   giao nhau một phần, UI hiện 0 dòng trung thực, không suy ra nhóm).
 *   Chi tiết 1 hạng mục: `GetChargeItemPage` với `queryParams.keyword = sfxmCode`
 *   rồi chọn dòng khớp đúng sfxmCode (đã verify: 5 dòng, trùng mã do join nhiều
 *   `dllx` — xem `findChargeItemByCode`).
 * - Vật tư `GetMaterialItemPage` → total 0, 0 dòng (sfdlCode='18', demo không có
 *   vật tư); endpoint chạy đúng (code 10000). Trang vật tư hiện empty-state
 *   trung thực, không bịa số. Row vật tư chưa verify live (0 dòng) nên dùng chung
 *   `ChargeItemSchema` (cùng SysChargeItemVO theo code vendor).
 * - Thuốc KHÔNG có: dạng bào chế dạng tên (chỉ mã `jx` — UI hiện mã, không dịch
 *   mã thành tên), giá trúng thầu/BHYT (chỉ `lsj`/`pfj`/`ybdm` nếu có), tương tác thuốc.
 * - TUYỆT ĐỐI KHÔNG dùng HOSP.API `Medicine/Get`, `MedicineFormulation/Get`,
 *   `ChargeCategory/Get` — scaffold hardcode "value1"/"value2", không đọc DB.
 */

/** AppId BFF His.NextJS — friend → API.Manage (Sys_Auth_AppFriend zt=1, parent đăng ký 2026-12-13 theo lệnh user; trước đây mượn tạm 'PDS'). */
export const MANAGE_APP_ID = 'His.NextJS';
/** Target token cho WebAPI.Manage. */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/* dot-2540 (X-08): hằng org demo fallback đã gỡ — session thiếu org
 * fail-closed 403 NO_ORGANIZE qua lib/org-scope, không đọc cơ sở demo. */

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

/** App-token target API.Manage (AppId PDS); tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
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
// Schemas — khớp đúng field response thật đã probe (raw JSON tmp-dot81-probe/).
// Mọi field nullable/optional + `.passthrough()`; chỉ khai field dùng tới.
// Tên tiếng Trung (vd ycmc, sfxmmc) giữ nguyên văn, không tự dịch.
// ---------------------------------------------------------------------------

// dot-2265 (verify257 partial-fix217, đóng residual field-level
// Medicine/ChargeItem; tiền lệ dot-2227 ChargeCategory, dot-2251
// strict nullable-string): đối chiếu spec .NET trực tiếp —
// BaseDataController.GetMedicinePage/GetChargeItemPage/
// GetMaterialItemPage (cs:73-86,116-129,158+) BusResult<
// PageResponseRow<List<SysMedicineVVO/SysChargeItemVO>>>, service
// null -> FAIL; SysMedicineService.GetMedicinePage (cs:44-68)
// lọc OrganizeId + zt="1" trên view V_C_xt_yp rồi Adapt VO;
// ChargeItemService.GetChargeItemPage/GetMaterialItemPage
// (cs:62-121,137-196) join trái dllx (c.Name) nhưng where
// a.sfdlCode=b.dlCode + zt="1", chiếu từng field VO từ entity
// xt_sfxm. VO/entity (SysMedicineVVO/SysMedicineVEntity,
// SysChargeItemVO/SysChargeItemEntity) khớp nhau từng field:
// - Chỉ siết required (reqStr/reqInt/reqNum) field [Required]/
//   PK identity Nullable:False CÓ fixture probe thật đủ field
//   và không bằng chứng rỗng: Medicine ypId int (probe 822 và
//   0 thật), ypCode/ypmc, zt (lọc zt="1" cả hai nhánh), lsj
//   decimal; ChargeItem sfxmId int PK identity, sfxmCode/
//   sfxmmc, sfdlCode (where join dlCode), dj/zfbl decimal
//   (zfbl âm hợp lệ theo VO, không chặn dấu; 0 thật giữ).
// - Field [Required] còn lại (Medicine py/ycmc/zxdw/djdw/bzdw/
//   dlCode/zfxz/ybbz + bzs/zfbl decimal; ChargeItem py/dw/
//   zfxz/mzzybz/sfbz) lúc dot-2265 KHÔNG req vì chưa probe
//   toàn bảng. dot-2272 (verify264 partial-fix224) probe
//   read-only toàn tập superset reachable (NewtouchHIS_Base,
//   zt='1' mọi OrganizeId; endpoint còn lọc org/keyword/join
//   category nên subset hẹp hơn): Medicine V_C_xt_yp 300 dòng
//   py/zxdw/djdw/bzdw/dlCode/zfxz/ybbz null/trắng = 0, bzs/
//   zfbl null = 0 (zfbl=0 thật 300/300, bzs 1..180) -> reqStr/
//   reqNum; ChargeItem xt_sfxm 5854 dòng py/zfxz/mzzybz/sfbz
//   null/trắng = 0 -> reqStr. Fixture py='' Hong hoa dot-81
//   đã stale: dòng 01002022 hiện py='hh' đủ field. Chỉ ycmc
//   (6/300 trắng) và dw (386/5854 trắng) có rỗng thật chứng
//   minh -> giữ nullableStr, không req.
// - Field Nullable:True (jx/yfCode/ypgg/jldw/ybdm, jl/pfj
//   decimal?; ybdm/gg/sccj string?, dllx string? LEFT JOIN
//   c.Name) -> nullableStr/nullableNum, null/thiếu giữ nguyên.
// Trước đây mọi field qua optStr/optNum: số ở field string bị
// ép thành mã/tên giả ('42'), bool/object/mảng/chuỗi ở field
// số bị nuốt thành null, thiếu/null/trắng ở field định danh
// qua lặng — BFF trả 200 dòng thiếu định danh/giá giả. Nay sai
// kiểu fail-closed ở schema (route thuoc/thu-phi/vat-tu catch
// -> 502 tường minh); rỗng thật [] (PageDataSchema dot-2190),
// 0 thật và ycmc/dw trắng, dllx null giữ nguyên.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
// decimal non-nullable .NET: số hữu hạn thật (kể cả 0/âm),
// thiếu/null/sai kiểu fail-closed thay vì nuốt thành null.
const reqNum = z.number().finite();
// string/decimal? nullable: null/thiếu giữ nguyên, sai kiểu
// (số/bool/object/mảng ở string; chuỗi/bool/object/mảng/
// Infinity/NaN ở số) fail-closed thay vì ép chuỗi/nuốt null.
const nullableStr = z.string().nullable().optional();
const nullableNum = z.number().finite().nullable().optional();
// int? .NET: null/thiếu giữ nguyên, sai kiểu (lẻ/chuỗi/bool/
// object/mảng, ngoài int32) fail-closed thay vì nuốt thành null.
const nullableInt = reqInt.nullable().optional();

// dot-2190 (verify183, thay lọc lặng dot-2120): spec .NET chứng minh
// phần tử rác bất khả thi hợp lệ ở mọi consumer — BaseDataController
// List<SysChargeCategoryVO>/PageResponseRow<List<...>> (service null
// → FAIL, không nhánh SUCCESS+null), LIS List<HisDiagnose/HisDoctor
// Entity>, SysOrg List<SysOrgIndexVo>, MsgQueue List<MsgNotice*VO>
// (Count==0 → FAIL 40004, BFF đã map → []), HOSP Supplier ToList()
// → List<Dictionary<string,object>>. Dòng null/số/chuỗi/mảng lồng
// hay thiếu field bắt buộc là upstream hỏng → fail-closed tường minh
// (BFF catch → 502) thay vì lọc lặng thành danh sách thiếu dòng giả;
// rỗng thật [] giữ nguyên, .nullable() ở notice giữ nguyên (mẫu
// dot-2188 baseApiTypedRows).
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

/** 1 thuốc — SysMedicineVVO, GetMedicineList/GetMedicinePage (field-level dot-2265/2272). */
export const MedicineSchema = z
  .object({
    ypId: reqInt,
    ypCode: reqStr,
    ypmc: reqStr,
    py: reqStr,
    zxdw: reqStr,
    djdw: reqStr,
    lsj: reqNum,
    pfj: nullableNum,
    jx: nullableStr,
    yfCode: nullableStr,
    // ycmc [Required] nhưng 6/300 dòng zt='1' trắng thật (probe
    // dot-2272) -> nullableStr, không reqStr.
    ycmc: nullableStr,
    ypgg: nullableStr,
    jl: nullableNum,
    jldw: nullableStr,
    bzs: reqNum,
    bzdw: reqStr,
    ybdm: nullableStr,
    zt: reqStr,
    ybbz: reqStr,
    dlCode: reqStr,
    zfxz: reqStr,
    zfbl: reqNum,
  })
  .passthrough();
export type Medicine = z.infer<typeof MedicineSchema>;

// dot-2227 (verify219 partial-fix179, đóng residual field-level
// optStr/optNum của cụm ChargeCategory; tiền lệ dot-2221 notice,
// dot-2223 ward-bed, dot-2225 users): đối chiếu spec .NET trực
// tiếp — BaseDataController.GetChargeCategoryAsync (cs:30-43)
// BusResult<List<SysChargeCategoryVO>>, service null -> FAIL;
// ChargeItemService.GetChargeCategory (cs:17-32) GetByWhere
// SysChargeCategoryEntity (OrganizeId=orgId && zt="1") rồi
// Adapt<List<SysChargeCategoryVO>>. VO (SysChargeCategoryVO.cs):
// dlId int PK identity Nullable:False (cs:15-18), dlCode/dlmc/
// mzzybz/py [Required] string Nullable:False (cs:23-27,32-36,
// 47-52,55-79) -> reqInt/reqStr; ParentId int? Nullable:True
// (cs:40-43, probe null) và dllb int? Nullable:True (cs:99-101,
// probe 2) -> nullableInt strict kiểu (trước ParentId qua optStr
// nên số bị ép thành chuỗi, dllb lẻ/chuỗi bị nuốt thành null).
// Trước đây mọi field qua optStr/optNum: thiếu/null/trắng/sai
// kiểu ở field [Required]/PK bị nuốt thành null, số ở field
// string bị ép thành chuỗi giả — BFF nhom-thu-phi trả 200 dòng
// thiếu định danh/mã/tên giả. Nay fail-closed ở schema
// (getChargeCategories ném -> route nhom-thu-phi 502 tường
// minh); ParentId/dllb null/thiếu hợp lệ và [] rỗng thật
// (typedRows dot-2190) giữ nguyên.
// (reqStr/reqInt/nullableInt định nghĩa ở khối dot-2265 trên.)
// dot-2251 (verify243 partial-fix203, đóng residual field-level
// HisDiagnose/HisDoctor/SysOrg của verify242; KHÔNG chạm
// Medicine/ChargeItem — field [Required] có rỗng thật, chờ probe
// riêng): đối chiếu spec .NET trực tiếp —
// - LISController.HisDiagnoseQuery/HisDoctorQuery (cs:80-106)
//   BusResult<List<HisDiagnose/HisDoctorEntity>>, service null ->
//   FAIL; LisHisDiagnose/HisDoctorDmnService (cs:14-18) FindAll()
//   trên view V_HIS_DIAGNOSE/V_HIS_DOCTOR. Entity
//   HisDiagnoseEntity.cs:15-18 (ZDDM/ZDMC/ZDDM_ICD10) và
//   HisDoctorEntity.cs:16-23 (RYDM/RYXM/RYGW/RYDM_HIS/RYLXDH/
//   RYKSJS/RYZC) đều `string` thường, chỉ PK annotation
//   [SugarColumn(IsPrimaryKey=true)] ở ZDDM/RYDM, KHÔNG [Required]/
//   Nullable:False — không chứng minh được bắt buộc (probe
//   dot-131 RYLXDH toàn null) nên KHÔNG reqStr.
// - SysOrgController.GetOrgListAsync (cs:31-38)
//   BusResult<List<SysOrgIndexVo>>, orgData null -> FAIL;
//   SysOrgVo.cs:19-20 OrganizeId/Name đều `string?` (probe
//   dot-124 OrganizeId:null).
// Serializer .NET chỉ phát chuỗi hoặc null cho các field này;
// số/bool/object/mảng là upstream hỏng. Trước đây optStr ép số
// thành chuỗi giả ('42') và nuốt bool/object/mảng thành null —
// BFF trả 200 mã/tên giả hoặc thiếu lặng. Nay nullableStr strict
// kiểu: sai kiểu fail-closed (route chan-doan/co-so/nhan-vien
// catch -> 502 tường minh), null/thiếu/trắng và [] rỗng thật
// (typedRows dot-2190) giữ nguyên.
// (nullableStr định nghĩa ở khối dot-2265 trên.)

/** 1 nhóm thu phí — GetChargeCategory (57 dòng probe, field-level dot-2227). */
export const ChargeCategorySchema = z
  .object({
    dlId: reqInt,
    dlCode: reqStr,
    dlmc: reqStr,
    mzzybz: reqStr,
    py: reqStr,
    ParentId: nullableInt,
    dllb: nullableInt,
  })
  .passthrough();
export type ChargeCategory = z.infer<typeof ChargeCategorySchema>;

/** 1 hạng mục thu phí / vật tư — SysChargeItemVO, GetChargeItemPage (field-level dot-2265/2272). */
export const ChargeItemSchema = z
  .object({
    sfxmId: reqInt,
    sfxmCode: reqStr,
    sfxmmc: reqStr,
    sfdlCode: reqStr,
    py: reqStr,
    // dw [Required] nhưng 386/5854 dòng zt='1' trắng thật
    // (probe dot-2272) -> nullableStr, không reqStr.
    dw: nullableStr,
    dj: reqNum,
    zfbl: reqNum,
    zfxz: reqStr,
    mzzybz: reqStr,
    sfbz: reqStr,
    ybdm: nullableStr,
    gg: nullableStr,
    sccj: nullableStr,
    dllx: nullableStr,
  })
  .passthrough();
export type ChargeItem = z.infer<typeof ChargeItemSchema>;

// dot-2190: PageResponseRow<List<...>> — BaseDmnService.GetPageList/
// GetJoinPageList luôn rows=ToPageListAsync(PageIndexOffset(offset,
// limit),limit,totalNumber), total=totalNumber (int C#); controller
// service null → FAIL nên không nhánh SUCCESS rows null/thiếu. BFF
// gửi offset=(page-1)*pageSize, limit=pageSize (by-code 0/20) →
// rows.length xác định duy nhất theo (total,page,pageSize): rỗng
// thật 0/[] và trang vượt cuối []/total>0 hợp lệ, lệch invariant là
// upstream hỏng → fail-closed thay vì trang thiếu dòng giả.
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

/** Offset 0-based cho action Page từ page 1-based. */
export function pageOffset(page: number, pageSize: number): number {
  // dot-2086: mẫu sett — page/pageSize lẻ/NaN/<=0 không thành offset giả.
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeSize = Number.isInteger(pageSize) && pageSize >= 1 ? Math.min(100, pageSize) : 20;
  return (safePage - 1) * safeSize;
}

/** Gói kết quả Page thành CatalogPage (totalPages ≥ 1 kể cả total 0). */
export function toCatalogPage<T>(rows: T[], total: number, page: number, pageSize: number): CatalogPage<T> {
  return { rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Body Data cho GetMedicinePage: keyword qua queryParams.keyword (đã verify live). */
export function buildMedicinePageQuery(keyword: string, page: number, pageSize: number) {
  const kw = keyword.trim();
  return {
    offset: pageOffset(page, pageSize),
    limit: pageSize,
    queryParams: kw ? { keyword: kw } : {},
  };
}

/** Body Data cho GetChargeItemPage/GetMaterialItemPage: keyword + lọc nhóm qua queryParams.code. */
export function buildChargeItemPageQuery(
  keyword: string,
  categoryCode: string,
  page: number,
  pageSize: number,
) {
  const kw = keyword.trim();
  const cat = categoryCode.trim();
  return {
    offset: pageOffset(page, pageSize),
    limit: pageSize,
    queryParams: { ...(kw ? { keyword: kw } : {}), ...(cat ? { code: cat } : {}) },
  };
}

/** Chọn đúng 1 thuốc theo mã trong các dòng trả về (keyword khớp ypCode hoặc ypmc.Contains). */
export function findMedicineByCode(rows: Medicine[], ypCode: string): Medicine | null {
  // dot-1924: ma dem trang hai phía (char/URL) cung mot thuoc; khong gop hoa/thuong.
  const want = ypCode.trim();
  return rows.find((r) => (r.ypCode ?? '').trim() === want && want !== '') ?? null;
}

/**
 * Chọn 1 hạng mục thu phí theo mã. Cùng sfxmCode có thể lặp nhiều dòng (join nhiều
 * `dllx` — vd 20240613 trả 5 dòng) nên trả thêm số dòng trùng để UI ghi rõ.
 */
export function findChargeItemByCode(
  rows: ChargeItem[],
  sfxmCode: string,
): { item: ChargeItem; duplicateCount: number } | null {
  const want = sfxmCode.trim();
  const matches = want ? rows.filter((r) => (r.sfxmCode ?? '').trim() === want) : [];
  if (matches.length === 0) return null;
  return { item: matches[0] as ChargeItem, duplicateCount: matches.length };
}

/** Nhãn ngoại/nội trú từ mzzybz: 0 chung / 1 ngoại trú / 2 nội trú; khác → mã gốc. */
export function mzzybzLabel(code: string | null | undefined): string {
  // dot-1962: ma dem trang rot nhan / ma trang thanh 'Ma    '.
  const c = (code ?? '').trim();
  if (c === '0') return 'Chung (ngoại + nội trú)';
  if (c === '1') return 'Ngoại trú';
  if (c === '2') return 'Nội trú';
  return c ? `Mã ${c} (chưa xác minh ý nghĩa)` : 'Chưa có dữ liệu';
}

// ---------------------------------------------------------------------------
// Gọi WebAPI.Manage 8016 (qua app-token PDS).
// ---------------------------------------------------------------------------

// dot-2075: schema transform input unknown — khai rõ input unknown
// để T là kiểu output sau transform (mẫu EMR callManage).
async function postManage<T>(
  action: string,
  data: unknown,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  organizeId: string,
): Promise<T> {
  const token = await getAppToken();
  return manageClient().post(`/api/BaseData/${action}`, manageEnvelope(data, organizeId), schema, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Trang thuốc — GetMedicinePage (phân trang server-side, total 300 demo). */
export async function getMedicinePage(
  organizeId: string,
  opts: { keyword?: string; page?: number; pageSize?: number } = {},
): Promise<CatalogPage<Medicine>> {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;
  const data = await postManage(
    'GetMedicinePage',
    buildMedicinePageQuery(opts.keyword ?? '', page, pageSize),
    PageDataSchema(MedicineSchema, page, pageSize),
    organizeId,
  );
  return toCatalogPage(data.rows, data.total, page, pageSize);
}

/** 1 thuốc theo mã — GetMedicinePage với queryParams.ypdm (đã verify live). */
export async function getMedicineByCode(organizeId: string, ypCode: string): Promise<Medicine | null> {
  const data = await postManage(
    'GetMedicinePage',
    { offset: 0, limit: 20, queryParams: { ypdm: ypCode } },
    PageDataSchema(MedicineSchema, 1, 20),
    organizeId,
  );
  return findMedicineByCode(data.rows, ypCode);
}

/** Nhóm thu phí — GetChargeCategory (57 dòng), cache 60s (danh mục ít đổi). */
const FULL_LIST_TTL_MS = 60_000;
let cachedCategories: { rows: ChargeCategory[]; fetchedAtMs: number } | null = null;

export async function getChargeCategories(organizeId: string): Promise<ChargeCategory[]> {
  if (cachedCategories && Date.now() - cachedCategories.fetchedAtMs < FULL_LIST_TTL_MS)
    return cachedCategories.rows;
  const rows = await postManage('GetChargeCategory', {}, typedRows(ChargeCategorySchema), organizeId);
  cachedCategories = { rows, fetchedAtMs: Date.now() };
  return cachedCategories.rows;
}

/** Trang hạng mục thu phí — GetChargeItemPage (phân trang server-side, total 23949 demo). */
export async function getChargeItemPage(
  organizeId: string,
  opts: { keyword?: string; categoryCode?: string; page?: number; pageSize?: number } = {},
): Promise<CatalogPage<ChargeItem>> {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;
  const data = await postManage(
    'GetChargeItemPage',
    buildChargeItemPageQuery(opts.keyword ?? '', opts.categoryCode ?? '', page, pageSize),
    PageDataSchema(ChargeItemSchema, page, pageSize),
    organizeId,
  );
  return toCatalogPage(data.rows, data.total, page, pageSize);
}

/** 1 hạng mục thu phí theo mã — GetChargeItemPage với queryParams.keyword = sfxmCode. */
export async function getChargeItemByCode(
  organizeId: string,
  sfxmCode: string,
): Promise<{ item: ChargeItem; duplicateCount: number } | null> {
  const data = await postManage(
    'GetChargeItemPage',
    { offset: 0, limit: 20, queryParams: { keyword: sfxmCode } },
    PageDataSchema(ChargeItemSchema, 1, 20),
    organizeId,
  );
  return findChargeItemByCode(data.rows, sfxmCode);
}

/** Trang vật tư — GetMaterialItemPage (demo total 0, sfdlCode='18'). */
export async function getMaterialItemPage(
  organizeId: string,
  opts: { keyword?: string; page?: number; pageSize?: number } = {},
): Promise<CatalogPage<ChargeItem>> {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;
  const data = await postManage(
    'GetMaterialItemPage',
    buildChargeItemPageQuery(opts.keyword ?? '', '', page, pageSize),
    PageDataSchema(ChargeItemSchema, page, pageSize),
    organizeId,
  );
  return toCatalogPage(data.rows, data.total, page, pageSize);
}

// ---------------------------------------------------------------------------
// Danh mục chẩn đoán — dot-119 #131 (research-15, mẫu CIS dot-72/102).
// WebAPI.Manage 8016 `POST api/lis/HisDiagnoseQuery`, Data={}, app-token
// His.NextJS → API.Manage. Probe-gate dot-119: code 10000, 37781 dòng
// {ZDDM, ZDMC, ZDDM_ICD10}; ZDDM_ICD10 bằng đúng ZDDM cả 37781 dòng (không
// phải map ICD-10 quốc tế). Tên chẩn đoán tiếng Trung giữ nguyên văn.
// Endpoint không có tham số tìm kiếm/phân trang, trả toàn bộ mỗi lần gọi
// (~5 MB JSON) → BFF cache full list tối đa 60s, lọc + phân trang ở server,
// TUYỆT ĐỐI không trả full list về browser. Chỉ đọc; thêm/sửa chờ ghi #1.
// ---------------------------------------------------------------------------

/** 1 chẩn đoán HIS — probe dot-119; strict nullable-string dot-2251. */
export const HisDiagnoseSchema = z
  .object({
    ZDDM: nullableStr,
    ZDMC: nullableStr,
    ZDDM_ICD10: nullableStr,
  })
  .passthrough();
export type HisDiagnose = z.infer<typeof HisDiagnoseSchema>;

/** Field dùng lọc keyword chẩn đoán (mã + tên + mã ICD10 gốc). */
export const HIS_DIAGNOSE_SEARCH_FIELDS = ['ZDDM', 'ZDMC', 'ZDDM_ICD10'] as const;

/** Lọc contains, không phân biệt hoa/thường; keyword rỗng trả đủ danh sách. */
export function filterDiagnoseByKeyword(rows: HisDiagnose[], keyword: string): HisDiagnose[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((row) =>
    HIS_DIAGNOSE_SEARCH_FIELDS.some((f) => {
      const v: unknown = row[f];
      // dot-2072: chỉ chuỗi thật + số hữu hạn mới tìm được — String(v) cũ
      // biến mảng ['ZYXJ10']/bool/Infinity/object thành khớp giả. Chuỗi
      // thật 'Infinity' giữ nguyên văn (dot-2069/2070).
      const text =
        typeof v === 'string'
          ? v
          : typeof v === 'number' && Number.isFinite(v)
            ? String(v)
            : null;
      return text !== null && text.toLowerCase().includes(kw);
    }),
  );
}

/** Phân trang server-side chẩn đoán: page>=1, pageSize>=1. Trả {data,total,count}. */
export function paginateDiagnose(
  rows: HisDiagnose[],
  page: number,
  pageSize: number,
): { data: HisDiagnose[]; total: number; count: number } {
  const total = rows.length;
  const start = (page - 1) * pageSize;
  const data = rows.slice(start, start + pageSize);
  return { data, total, count: data.length };
}

/** Toàn bộ danh mục chẩn đoán từ 8016 (37781 dòng probe dot-119). */
export async function getHisDiagnose(organizeId: string): Promise<HisDiagnose[]> {
  const token = await getAppToken();
  const rows = await manageClient().post(
    '/api/lis/HisDiagnoseQuery',
    manageEnvelope({}, organizeId),
    typedRows(HisDiagnoseSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows;
}

const DIAGNOSE_CACHE_TTL_MS = 60_000;
const diagnoseCache = new Map<string, { rows: HisDiagnose[]; fetchedAtMs: number }>();

/**
 * Danh mục chẩn đoán có cache 60s theo OrganizeId — tránh gọi lại 8016
 * (full list ~5 MB) mỗi lần đổi trang/tìm kiếm. `loader` tiêm được để test.
 */
export async function getCachedHisDiagnose(
  organizeId: string,
  loader: () => Promise<HisDiagnose[]> = () => getHisDiagnose(organizeId),
): Promise<HisDiagnose[]> {
  const cached = diagnoseCache.get(organizeId);
  if (cached && Date.now() - cached.fetchedAtMs < DIAGNOSE_CACHE_TTL_MS) return cached.rows;
  const rows = await loader();
  diagnoseCache.set(organizeId, { rows, fetchedAtMs: Date.now() });
  return rows;
}

// ---------------------------------------------------------------------------
// Cơ sở y tế — dot-124 #136 (research-15).
// WebAPI.Manage 8016 `POST /api/SysOrg/GetOrgList`, Data={}, app-token
// His.NextJS → API.Manage. Probe-gate dot-124: code 10000, 1 dòng
// {OrganizeId:null, Name:"Benh vien Newtouch HIS"} — upstream không trả
// mã cơ sở ở dữ liệu demo, không chọn/chuyển cơ sở thật được. Chỉ đọc;
// thêm/sửa cơ sở chờ ghi #1. Tên giữ nguyên văn, không tự dịch.
// ---------------------------------------------------------------------------

/** 1 cơ sở y tế — probe dot-124; strict nullable-string dot-2251. */
export const SysOrgSchema = z
  .object({
    OrganizeId: nullableStr,
    Name: nullableStr,
  })
  .passthrough();
export type SysOrg = z.infer<typeof SysOrgSchema>;

/** Danh sách cơ sở y tế từ 8016 (1 dòng probe dot-124). */
export async function getOrgList(organizeId: string): Promise<SysOrg[]> {
  const token = await getAppToken();
  const rows = await manageClient().post(
    '/api/SysOrg/GetOrgList',
    manageEnvelope({}, organizeId),
    typedRows(SysOrgSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows;
}

// ---------------------------------------------------------------------------
// Nhân viên/bác sĩ theo chức vụ — dot-131 #144 (research-17, mẫu EMR
// dot-120 / OR dot-125). WebAPI.Manage 8016 `POST /api/lis/HisDoctorQuery`,
// Data={}, app-token His.NextJS → API.Manage. Probe-gate dot-131: 14 dòng /
// 6 người duy nhất, field RYDM/RYXM/RYGW/RYDM_HIS/RYLXDH(toàn null)/
// RYKSJS/RYZC. GIỚI HẠN: KHÔNG phải hồ sơ SysStaff đầy đủ (khoa/giường/hội
// chẩn/xuất Excel vẫn BLOCKED-NO-API). Chỉ đọc; ghi chờ quyết ghi #1.
// ---------------------------------------------------------------------------

/** 1 dòng nhân viên theo chức vụ — probe dot-131; strict nullable-string dot-2251. */
export const HisDoctorSchema = z
  .object({
    RYDM: nullableStr,
    RYXM: nullableStr,
    RYGW: nullableStr,
    RYDM_HIS: nullableStr,
    RYLXDH: nullableStr,
    RYKSJS: nullableStr,
    RYZC: nullableStr,
  })
  .passthrough();
export type HisDoctor = z.infer<typeof HisDoctorSchema>;

/** Toàn bộ danh sách nhân viên theo chức vụ từ 8016 (14 dòng probe dot-131). */
export async function getHisDoctor(organizeId: string): Promise<HisDoctor[]> {
  const token = await getAppToken();
  const rows = await manageClient().post(
    '/api/lis/HisDoctorQuery',
    manageEnvelope({}, organizeId),
    typedRows(HisDoctorSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows;
}
