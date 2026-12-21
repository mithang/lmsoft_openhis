import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { tokenCacheExpiresAtMs } from './user-token';
import { stripCisSensitive } from './cis-sensitive';
import { firstNonBlank, normalizeNumericCode, normalizeOptBool, parseDecimalNumber, searchText } from './text-normalize';

/**
 * Client BFF gọi WebAPI.Manage 8016 — dot-72 #89: tra cứu LIS / PACS thật
 * (api/lis/*, api/pacs/*), portal CIS. COPY pattern dot-62
 * (web-base-web/src/lib/manage-api.ts):
 *
 * Luồng xác thực (đúng mẫu vendor `AuthenManageHelper.GetToken()`):
 * - BFF gọi AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"CIS", Data:"API.Manage"}` → app-token target `API.Manage`,
 *   TTL 1h (đã verify ở probe dot-72: BusData.code=10000, có token).
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * - Mỗi request 8016 bọc envelope vendor `RequestBus<T>`:
 *   `{AppId:"CIS", OrganizeId, Timestamp:"yyyy-MM-dd HH:mm:ss", Data}`
 *   + header `Authorization: Bearer <app-token>` (ApiClient tự redact
 *   header này khi log lỗi).
 * - BFF KHÔNG tự mint JWT, KHÔNG dùng token user cho central API (token app
 *   không mang user — đúng phạm vi chỉ-đọc tra cứu trung tâm).
 * - Route thật: LIS `POST api/lis/<Action>` với Data={} (không tham số);
 *   PACS `POST api/pacs/<Action>` với Data={keyword} (Request<QueryParamsBase>).
 *   OrganizeId trong envelope là BẮT BUỘC (thiếu → code 40004, ep18).
 * - ApiClient tự unwrap `{HttpStatus, BusData:{code,msg,data}}` và throw khi
 *   code != 10000, nên schema ở đây validate thẳng `data` (array).
 *
 * DỪNG — KHÔNG có hàm/route cho các action này (probe dot-72, raw JSON
 * /tmp/dot72-probe/ep*.json):
 * - `HisFeeItemQuery` (ep04): 200/code 10000 nhưng list=0 — view
 *   V_HIS_FEE_ITEM lọc sfdlCode 104/00000045, demo 0 dòng.
 * - `PacsFeeitemQuery` (ep13/ep14): 200/code 20000 "Không kết nối được cơ sở
 *   dữ liệu" — lỗi vendor: entity PacsFeeitemVEntity đòi cột
 *   OrganizeId/fymc/fydm/pym/money/sfbz nhưng view v_pacs_feeitem chỉ có
 *   hosCode/name/price/useCount/source/sourceCode.
 * - `PACSPatientReportV2` (ep16): body là stub trả list rỗng (mzzybz=2,
 *   ywlsh=zyh thật 01000 vẫn 0 dòng); route nghiên cứu
 *   `PACSgetPatientReportV2` → 404 (ep17).
 * - LisReport x3 `OutPatientLisReport` / `InHosPatientLisReport` /
 *   `PatientLisReportDetail` (ep19–ep22): code 40004 — Lis_Report_MZ/ZY
 *   0 dòng demo+STG ("Không tìm thấy báo cáo xét nghiệm").
 */

/** AppId BFF His.NextJS — friend → API.Manage (Sys_Auth_AppFriend zt=1, parent đăng ký 2026-12-13 theo lệnh user; trước đây mượn tạm 'CIS'). */
export const MANAGE_APP_ID = 'His.NextJS';
/** Target token cho WebAPI.Manage. */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/** Tổ chức demo — giá trị mặc định đã probe (dùng khi session thiếu TopOrganizeId). */
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

// dot-1607: token đệm trim, trắng bị chặn (trước qua min(1) rồi Bearer đệm/trắng).
const AppTokenSchema = z.object({ Token: z.string().trim().min(1) }).passthrough();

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

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;
let appTokenInflight: Promise<string> | null = null;

/** App-token target API.Manage; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s).
 * dot-1619: gộp xin song song + hạn cache tokenCacheExpiresAtMs như catalog. */
export async function getAppToken(): Promise<string> {
  // dot-1767: prune token hết hạn ngay khi vào như catalog/user-token.
  if (cachedAppToken && cachedAppToken.expiresAtMs <= Date.now()) cachedAppToken = null;
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  if (appTokenInflight) return appTokenInflight;
  appTokenInflight = (async (): Promise<string> => {
    const res = await authClient().post(
      '/api/Auth/GetAppToken',
      { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET },
      AppTokenSchema,
    );
    cachedAppToken = { token: res.Token, expiresAtMs: tokenCacheExpiresAtMs(res.Token) };
    return res.Token;
  })();
  try {
    return await appTokenInflight;
  } finally {
    appTokenInflight = null;
  }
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
  // dot-1607: OrganizeId đệm trim như catalogEnvelope dot-1563.
  return { AppId: MANAGE_APP_ID, OrganizeId: organizeId.trim(), Timestamp: formatManageTimestamp(), Data: data };
}


// dot-2247 (partial-fix199, đảo lọc lặng dot-2119; mẫu dot-2218
// web-or / dot-2245 web-base-web / dot-2246 web-mrms): spec .NET
// trực tiếp cho cả 15 consumer —
// - LIS 9 action (LISController.cs:63/80/97/131/148/182/199/217/234
//   BusResult<List<...Entity>>) + PACS 2 action
//   (PACSController.cs:39 List<HisDeptVO>, :59 List<HisStaffVO>):
//   service null → FAIL, SUCCESS chỉ khi Data=result (list thật);
//   OrgBaseDmnService.cs:19-27/33-40 dựng `new HisDeptVO/HisStaffVO`.
// - DoctorAdvice (MedicalDoctorsAdviceController.cs:39/53-54),
//   CenterPatient/CenterDiag (MedicalBlController.cs:84/102-103,
//   :113/127-128): controller SUCCESS Data=data không kiểm null,
//   nhưng service đều GetListBySqlQuery<VO>
//   (MedicalDoctorsAdviceService.cs:88-93;
//   MedicalBlDmnService.cs:121-127/146-150) →
//   SugarRepository.cs:571-578 SqlQueryAsync<T> trả List (rỗng
//   thật [], không null).
// - TreatmentInfo (PatientTreatmentInfoController.cs:33-36
//   SUCCESS resp.data=SelectTreatmentEntities):
//   TreatmentDmnService.cs:33/48 FindList<TreatmentVo> →
//   EFDbTransaction.cs:156-158 SqlQuery.ToList(), không null.
// Phần tử luôn object entity/VO từ ORM/SQL mapping hoặc `new VO`,
// không bao giờ null/số/chuỗi/mảng/bool; không consumer nào dùng
// .nullable()/.optional() tầng mảng nên không có SUCCESS+Data null
// thật để giữ — data null/không phải mảng fail-closed như cũ, rỗng
// thật [] giữ nguyên. Mọi field rowSchema đều guard
// nullable/optional nên dòng hợp lệ không trượt; không siết
// field-level vòng này — dòng {} vẫn qua, residual riêng. Lọc lặng
// biến payload lệch spec thành danh sách thiếu dòng giả thành công
// (total/count BFF tính trên rows đã lọc nên còn che lệch). Nay
// fail-closed z.array(rowSchema): dòng rác ném lỗi để route BFF
// trả 502 sẵn có.
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

async function callManage<T>(
  path: string,
  data: unknown,
  // dot-1652: schema có transform kiểu số<->chuỗi nên Input khác Output.
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  organizeId: string,
): Promise<T> {
  const token = await getAppToken();
  return manageClient().post(path, manageEnvelope(data, organizeId), schema, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (raw JSON /tmp/dot72-probe/).
// Mọi field đều nullable/optional theo đúng dữ liệu trả về; KHÔNG đổi tên,
// KHÔNG dịch giá trị dữ liệu (tên chẩn đoán/phẫu thuật tiếng Trung giữ nguyên
// như API trả). `.passthrough()` giữ lại field chưa khai.
// Lệch so với kỳ vọng (xem báo cáo vòng): HisPatientInfo toàn bộ field là
// STRING kể cả số (BRNL "26", CHXH "0", ZYCS "1") — không dùng number;
// PacsDept.yjbz là boolean thật, mzzybz là number; LisFeeItem.money là number.
// ---------------------------------------------------------------------------

// dot-1652: field mã/tên/số của vendor đổi kiểu số<->chuỗi giữa các
// endpoint (E4/E5 int, HisPatientInfo string, Yzzt/Yzlx int) từng
// làm schema ném vỡ cả danh sách vì 1 dòng; ép về đúng kiểu dùng.
const nullableStr = z
  .unknown()
  .optional()
  .transform((v) =>
    // dot-1756: object/mảng thành thiếu như boolean dot-1662,
    // không ném vỡ cả danh sách vì 1 dòng sai kiểu.
    typeof v === 'string' ||
          (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const nullableNum = z
  .unknown()
  .optional()
  .transform((v) => {
    // dot-1756: '+5'/'.5'/'5.' đọc được; boolean/object -> null.
    return parseDecimalNumber(v);
  });

// dot-1756: field vô hướng giữ nguyên string/number (Sex/TotalFee/
// ZdOrder/ZdType) từng ném vỡ cả danh sách khi vendor trả boolean/
// object; sai kiểu thành null như thiếu, consumer đã fail-closed.
const looseScalar = z
  .unknown()
  .optional()
  .transform((v) =>
    v === undefined
      ? undefined
      : typeof v === 'string' ||
          (typeof v === 'number' && Number.isFinite(v))
        ? v
        : null,
  );

/** Khoa HIS — ep01 (18 dòng). */
export const HisDeptSchema = z
  .object({
    KSDM: nullableStr,
    KSMC: nullableStr,
    KSLX: nullableStr,
    KSDM_HIS: nullableStr,
    YLJGDM: nullableStr,
    KSZYLB: nullableStr,
    KSLXDH: nullableStr,
  })
  .passthrough();
export type HisDept = z.infer<typeof HisDeptSchema>;

/** Bác sĩ HIS — ep02 (14 dòng; RYLXDH toàn null, RYGW/RYKSJS/RYZC có null). */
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

/** Chẩn đoán HIS — ep03 (37781 dòng; ZDMC tiếng Trung giữ nguyên). */
export const HisDiagnoseSchema = z
  .object({ ZDDM: nullableStr, ZDMC: nullableStr, ZDDM_ICD10: nullableStr })
  .passthrough();
export type HisDiagnose = z.infer<typeof HisDiagnoseSchema>;

/** Phẫu thuật HIS — ep05 (13470 dòng; SSJB là string "1", SSMC tiếng Trung giữ nguyên). */
export const HisOperationSchema = z
  .object({ SSDM: nullableStr, SSMC: nullableStr, SSJB: nullableStr, SSDM_HIS: nullableStr })
  .passthrough();
export type HisOperation = z.infer<typeof HisOperationSchema>;

/**
 * Thông tin bệnh nhân HIS — ep06 (5 dòng). Toàn bộ field là STRING trong dữ
 * liệu thật (BRNL "26", CHXH "0", ngày "1900-01-01 00:00:00.000"); ZDMC/ZDDM/
 * SQYS/BRLX/BRLXDH có null.
 */
export const HisPatientInfoSchema = z
  .object({
    YLJGDM: nullableStr,
    BRBH: nullableStr,
    BRID: nullableStr,
    BRKH: nullableStr,
    ZYCS: nullableStr,
    RYRQ: nullableStr,
    BRXM: nullableStr,
    BRXB: nullableStr,
    BRCSRQ: nullableStr,
    BRNL: nullableStr,
    BRLX: nullableStr,
    SFLX: nullableStr,
    SQYS: nullableStr,
    SQKS: nullableStr,
    SQBQ: nullableStr,
    BRCWH: nullableStr,
    ZDMC: nullableStr,
    ZDDM: nullableStr,
    BRTXDZ: nullableStr,
    BRMZ: nullableStr,
    BRSFZH: nullableStr,
    BRLXDH: nullableStr,
    BRSG: nullableStr,
    BRTZ: nullableStr,
    ABO: nullableStr,
    RH: nullableStr,
    QTHM: nullableStr,
    SSDM: nullableStr,
    HZSSD: nullableStr,
    CHXH: nullableStr,
    SXS: nullableStr,
    RSS: nullableStr,
    YYCS: nullableStr,
    SCCS: nullableStr,
  })
  .passthrough();
export type HisPatientInfo = z.infer<typeof HisPatientInfoSchema>;

/** Khoa của người dùng HIS — ep07 (6 dòng, chỉ 2 field). */
export const HisUserDeptSchema = z.object({ RYDM: nullableStr, KSDM: nullableStr }).passthrough();
export type HisUserDept = z.infer<typeof HisUserDeptSchema>;

/** Khoa LIS — ep08 (18 dòng; mobile toàn null). */
export const LisDeptSchema = z
  .object({
    areaCode: nullableStr,
    name: nullableStr,
    code: nullableStr,
    source: nullableStr,
    isUse: nullableStr,
    mobile: nullableStr,
  })
  .passthrough();
export type LisDept = z.infer<typeof LisDeptSchema>;

/** Bác sĩ LIS — ep09 (2 dòng; mobile toàn null, có thêm dptCode). */
export const LisDoctorSchema = z
  .object({
    areaCode: nullableStr,
    name: nullableStr,
    code: nullableStr,
    source: nullableStr,
    isUse: nullableStr,
    mobile: nullableStr,
    dptCode: nullableStr,
  })
  .passthrough();
export type LisDoctor = z.infer<typeof LisDoctorSchema>;

/** Hạng mục thu phí LIS — ep10 (20 dòng; money là number thật, vd 19.44). */
export const LisFeeItemSchema = z
  .object({
    areaCode: nullableStr,
    name: nullableStr,
    code: nullableStr,
    source: nullableStr,
    isUse: nullableStr,
    money: nullableNum,
  })
  .passthrough();
export type LisFeeItem = z.infer<typeof LisFeeItemSchema>;

/** Khoa PACS — ep11/ep15 (3 dòng; yjbz boolean thật, mzzybz number). */
export const PacsDeptSchema = z
  .object({
    OrganizeId: nullableStr,
    ks: nullableStr,
    ksmc: nullableStr,
    // dot-1756: dùng chung normalizeOptBool (đệm/'01'/'+1'/'1.0'/'-0').
    yjbz: z.unknown().optional().transform((v) => normalizeOptBool(v)),
    mzzybz: nullableNum,
    zt: nullableStr,
  })
  .passthrough();
export type PacsDept = z.infer<typeof PacsDeptSchema>;

/** Bác sĩ PACS — ep12 (2 dòng; ks/ksmc null thật). */
export const PacsDocSchema = z
  .object({
    OrganizeId: nullableStr,
    code: nullableStr,
    name: nullableStr,
    dutyCode: nullableStr,
    dutyName: nullableStr,
    ks: nullableStr,
    ksmc: nullableStr,
  })
  .passthrough();
export type PacsDoc = z.infer<typeof PacsDocSchema>;

// ---------------------------------------------------------------------------
// Hàm đọc — mỗi hàm = 1 endpoint probe PASS (11 action).
// LIS: POST api/lis/<Action>, Data={}. PACS: POST api/pacs/<Action>, Data={keyword}.
// ---------------------------------------------------------------------------

export async function getHisDept(organizeId: string): Promise<HisDept[]> {
  return callManage('/api/lis/HisDeptQuery', {}, typedRows(HisDeptSchema), organizeId);
}

export async function getHisDoctor(organizeId: string): Promise<HisDoctor[]> {
  return callManage('/api/lis/HisDoctorQuery', {}, typedRows(HisDoctorSchema), organizeId);
}

export async function getHisDiagnose(organizeId: string): Promise<HisDiagnose[]> {
  return callManage('/api/lis/HisDiagnoseQuery', {}, typedRows(HisDiagnoseSchema), organizeId);
}

export async function getHisOperation(organizeId: string): Promise<HisOperation[]> {
  return callManage('/api/lis/HisOperationQuery', {}, typedRows(HisOperationSchema), organizeId);
}

export async function getHisPatientInfo(organizeId: string): Promise<HisPatientInfo[]> {
  return callManage('/api/lis/HisPatientInfoQuery', {}, typedRows(HisPatientInfoSchema), organizeId);
}

export async function getHisUserDept(organizeId: string): Promise<HisUserDept[]> {
  return callManage('/api/lis/HisUserDeptQuery', {}, typedRows(HisUserDeptSchema), organizeId);
}

export async function getLisDept(organizeId: string): Promise<LisDept[]> {
  return callManage('/api/lis/LisDeptQuery', {}, typedRows(LisDeptSchema), organizeId);
}

export async function getLisDoctor(organizeId: string): Promise<LisDoctor[]> {
  return callManage('/api/lis/LisDoctorQuery', {}, typedRows(LisDoctorSchema), organizeId);
}

export async function getLisFeeItem(organizeId: string): Promise<LisFeeItem[]> {
  return callManage('/api/lis/LisFeeItemQuery', {}, typedRows(LisFeeItemSchema), organizeId);
}

export async function getPacsDept(keyword: string, organizeId: string): Promise<PacsDept[]> {
  // dot-1607: keyword đệm/trắng trim trước upstream như lọc BFF-side.
  return callManage('/api/pacs/PacsDeptQuery', { keyword: keyword.trim() }, typedRows(PacsDeptSchema), organizeId);
}

export async function getPacsDoc(keyword: string, organizeId: string): Promise<PacsDoc[]> {
  return callManage('/api/pacs/PacsDocQuery', { keyword: keyword.trim() }, typedRows(PacsDocSchema), organizeId);
}

// ---------------------------------------------------------------------------
// Lọc + phân trang BFF-side (dùng chung cho 11 route) + cache full list 60s.
// - HisDiagnose (37781 dòng) + HisOperation (13470 dòng) TUYỆT ĐỐI không trả
//   full list về browser: route lọc theo keyword rồi phân trang server-side,
//   cache full list trong bộ nhớ tối đa 60s để không gọi lại 8016 mỗi lần
//   đổi trang (cache key = tên action + OrganizeId).
// - Các bảng nhỏ cũng lọc BFF-side theo cùng contract.
// ---------------------------------------------------------------------------

/** Field mã+tên dùng để lọc keyword cho từng bảng (contains, không phân biệt hoa/thường). */
export const LIS_PACS_SEARCH_FIELDS = {
  'his-dept': ['KSDM', 'KSMC', 'KSDM_HIS'],
  'his-doctor': ['RYDM', 'RYXM', 'RYDM_HIS', 'RYGW', 'RYZC'],
  'his-diagnose': ['ZDDM', 'ZDMC', 'ZDDM_ICD10'],
  'his-operation': ['SSDM', 'SSMC', 'SSDM_HIS'],
  'his-patient-info': ['BRBH', 'BRXM', 'BRKH', 'BRSFZH', 'ZDDM', 'ZDMC'],
  'his-user-dept': ['RYDM', 'KSDM'],
  'lis-dept': ['code', 'name'],
  'lis-doctor': ['code', 'name', 'dptCode'],
  'lis-fee-item': ['code', 'name'],
  'pacs-dept': ['ks', 'ksmc'],
  'pacs-doc': ['code', 'name', 'dutyName', 'ksmc'],
} as const;
export type LisPacsAction = keyof typeof LIS_PACS_SEARCH_FIELDS;

/** Lọc contains, không phân biệt hoa/thường, trên các field cho trước; keyword rỗng trả đủ. */
export function filterByKeyword<T extends Record<string, unknown>>(
  rows: T[],
  keyword: string,
  fields: readonly string[],
): T[] {
  // dot-1607: gộp khoảng trắng liên tiếp hai phía (searchText) —
  // 'khoa  noi' từng trượt 'Khoa Noi'.
  const kw = searchText(keyword);
  if (!kw) return rows;
  return rows.filter((row) =>
    fields.some((f) => {
      const v = row[f];
      return v !== null && v !== undefined && searchText(v).includes(kw);
    }),
  );
}

/** Phân trang server-side: page>=1, pageSize 1..100. Trả {data, total, count}.
 * dot-1376: strip denylist ở trang trả browser (sau lọc keyword BFF-side nên
 * tìm theo BRSFZH vẫn chạy server-side; BRSFZH/BRLXDH/BRTXDZ/RYLXDH/mobile/
 * OrganizeId PACS không còn lọt payload — không cột hiển thị nào dùng). */
export function paginateRows<T>(rows: T[], page: number, pageSize: number): { data: T[]; total: number; count: number } {
  const total = rows.length;
  // dot-1619: page/pageSize thập phân/NaN/Infinity/<=0 ở tầng lib từng
  // slice từ cuối (page=0 -> start âm) hoặc rỗng lệch; chuẩn hoá số
  // nguyên, pageSize kẹp 1..100 đúng contract. Trang vượt cuối vẫn
  // trả rỗng (contract dot-72 giữ nguyên, không kẹp trang cuối).
  const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
  const safeSize = Number.isFinite(pageSize)
    ? Math.min(100, Math.max(1, Math.trunc(pageSize)))
    : 1;
  const start = (safePage - 1) * safeSize;
  const data = stripCisSensitive(rows.slice(start, start + safeSize));
  return { data, total, count: data.length };
}

const FULL_LIST_TTL_MS = 60_000;
interface CachedFullList {
  rows: unknown[];
  fetchedAtMs: number;
}
const fullListCache = new Map<string, CachedFullList>();
const fullListInflight = new Map<string, Promise<unknown[]>>();

/**
 * Lấy full list có cache 60s (chỉ dùng cho bảng lớn HisDiagnose/HisOperation).
 * Cache key = tên action + OrganizeId; hết 60s gọi lại 8016.
 * dot-1619: key đệm trim (cùng bảng/tổ chức không thành 2 cache),
 * key trắng không dùng cache chung, và gộp loader song song cùng key
 * (bảng 37.781 dòng từng tải 2 lần khi 2 request cùng lúc cache lạnh).
 */
export async function getCachedFullList<T>(key: string, loader: () => Promise<T[]>): Promise<T[]> {
  const cacheKey = key.trim();
  if (!cacheKey) return loader();
  // dot-1756: prune full-list hết TTL khi vào — loader lỗi từng giữ
  // bảng 37.781 dòng hết hạn vô hạn vì prune chỉ chạy sau khi tải xong.
  for (const [k, v] of fullListCache) {
    if (Date.now() - v.fetchedAtMs >= FULL_LIST_TTL_MS) fullListCache.delete(k);
  }
  const cached = fullListCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAtMs < FULL_LIST_TTL_MS) return cached.rows as T[];
  const pending = fullListInflight.get(cacheKey);
  if (pending) return pending as Promise<T[]>;
  const promise = (async (): Promise<T[]> => {
    const rows = await loader();
    // dot-1652: dọn full-list hết TTL mỗi lần ghi — key theo tổ chức
    // từng giữ bảng 37.781 dòng của mọi tổ chức đã qua vô hạn.
    for (const [k, v] of fullListCache) {
      if (Date.now() - v.fetchedAtMs >= FULL_LIST_TTL_MS) fullListCache.delete(k);
    }
    fullListCache.set(cacheKey, { rows, fetchedAtMs: Date.now() });
    return rows;
  })();
  fullListInflight.set(cacheKey, promise as Promise<unknown[]>);
  try {
    return await promise;
  } finally {
    if (fullListInflight.get(cacheKey) === (promise as Promise<unknown[]>)) {
      fullListInflight.delete(cacheKey);
    }
  }
}

// ---------------------------------------------------------------------------
// Y lệnh nội trú — dot-101 #96 (MedicalDoctorsAdvice/GetDoctorAdviceRecore).
// Khớp đúng MedicalDoctorsAdviceVo (vendor) + probe dot-101 (101a–101d):
// Yzlb 'Dài hạn' (zy_cqyz) / 'Tạm thời' (zy_lsyz); Yzlx=2 thuốc; Yzjl =
// CONCAT(float ypjl, dw); DeptName null thật ở demo (zxksdm không join
// được); tên y lệnh tiếng Trung giữ nguyên văn, không dịch.
// Trạng thái Yzzt theo EnumYzzt (HisEnum.cs): 0 Chờ duyệt, 1 Duyệt,
// 2 Thực hiện, 3 đã lệnh dừng/hủy (DC gốc, rút lại được), 4 Dừng. Lọc yzlx ở service: cq → Yzlb='Dài hạn',
// ls → 'Tạm thời', dr → CreateTime hôm nay, zx → Yzzt=2; y lệnh XN/KT
// (yzlx 6/7) bị service `delete ... where yzlx='6' or yzlx='7'` —
// không bao giờ hiện ở trang này.
// ---------------------------------------------------------------------------

/** 1 y lệnh nội trú — field khớp đúng Vo + JSON probe thật. */
export const DoctorAdviceSchema = z
  .object({
    Yzlb: nullableStr,
    Yzlx: nullableNum,
    Kssj: nullableStr,
    Ysmc: nullableStr,
    Yzmc: nullableStr,
    Yzjl: nullableStr,
    Yfmc: nullableStr,
    Yzpcmc: nullableStr,
    Zh: nullableNum,
    Tzsj: nullableStr,
    Tzr: nullableStr,
    Zxr: nullableStr,
    Yzzt: nullableNum,
    Shsj: nullableStr,
    Zxsj: nullableStr,
    DeptName: nullableStr,
    Yztag: nullableStr,
    YztagName: nullableStr,
    Xmdm: nullableStr,
    Sl: nullableNum,
    Zycldw: nullableStr,
  })
  .passthrough();
export type DoctorAdvice = z.infer<typeof DoctorAdviceSchema>;

/** 4 tab y lệnh — đúng 4 giá trị yzlx service chấp nhận (xem service SQL). */
export const DOCTOR_ADVICE_YZLX = ['cq', 'ls', 'dr', 'zx'] as const;
export type DoctorAdviceYzlx = (typeof DOCTOR_ADVICE_YZLX)[number];
export const DOCTOR_ADVICE_TABS: { value: DoctorAdviceYzlx; label: string }[] = [
  { value: 'cq', label: 'Dài hạn' },
  { value: 'ls', label: 'Tạm thời' },
  { value: 'dr', label: 'Hôm nay' },
  { value: 'zx', label: 'Đã thực hiện' },
];

/**
 * Nhãn trạng thái y lệnh cho bộ lọc/chú thích — EnumYzzt gốc
 * (EnumDBzy.cs/HisEnum.cs): 0 Chờ duyệt, 1 Duyệt, 2 Thực hiện,
 * 3 DC, 4 Dừng. dot-1476: mã 3 không hiện thô "DC" nữa — gốc CIS
 * (AdviceList.cshtml) không bao giờ hiện "DC" ở cột trạng thái:
 * y lệnh đã ra lệnh dừng/hủy nhưng rút lại được (Advicedc khôi phục
 * Duyệt/Thực hiện, xóa giờ dừng), nên nhãn lọc là "Đã lệnh dừng/hủy"
 * và ô bảng hiện theo yzztLabel có ngữ cảnh dòng bên dưới.
 */
export const YZZT_LABELS: Record<number, string> = {
  0: 'Chờ duyệt',
  1: 'Duyệt',
  2: 'Thực hiện',
  3: 'Đã lệnh dừng/hủy',
  4: 'Dừng',
};

/**
 * Nhãn trạng thái 1 dòng y lệnh — đúng formatter gốc CIS
 * (AdviceList/ZyyzQueryAdviceList/MedicalorderQuery.cshtml):
 * mã 3 (đã lệnh dừng/hủy, rút lại được) hiện "Thực hiện" nếu đã có
 * giờ thực hiện cuối, chưa có thì "Duyệt"; mã 4 (TZ) đúng nhánh gốc
 * `yzlb == "Dài hạn"` → "Dừng", còn lại (else: "Tạm thời" và mọi
 * Yzlb lạ/thiếu mà dot-1491 giữ nguyên văn ở tab dr/zx) → "Hủy bỏ"
 * (dot-1507: trước đây đảo nhánh, Yzlb lạ mặc định "Dừng" trái gốc).
 * Không có ngữ cảnh dòng thì dùng nhãn lọc/chú thích ở trên.
 * Giá trị mã và Yzlb của dòng không đổi.
 */
export function yzztLabel(
  v: number | string | null | undefined,
  row?: { Yzlb?: string | null; Zxsj?: string | null },
): string {
  // dot-1619: Yzzt NaN/Infinity hiện 'Không rõ' thay 'Không rõ (NaN)'.
  // dot-1662: Yzzt chuỗi số ('3') từng mất ngữ cảnh dòng mã 3/4;
  // boolean/object không phải mã trạng thái.
  // dot-1743: '+3'/'3.0'/'3.' là mã 3 như '03' đã nhận.
  const codeText = normalizeNumericCode(v);
  const code = /^-?\d+$/.test(codeText)
    ? Number(codeText)
    : typeof v === 'number' && Number.isFinite(v)
      ? v
      : NaN;
  if (!Number.isFinite(code)) return 'Không rõ';
  v = code;
  // dot-1607: Zxsj chỉ-khoảng-trắng = chưa thực hiện (trước truthy nên
  // hiện 'Thực hiện'); Yzlb đệm trim trước so nhánh gốc.
  if (row && v === 3) return firstNonBlank(row.Zxsj) ? 'Thực hiện' : 'Duyệt';
  if (row && v === 4) return firstNonBlank(row.Yzlb) === 'Dài hạn' ? 'Dừng' : 'Hủy bỏ';
  return YZZT_LABELS[v] ?? `Không rõ (${v})`;
}

/** Lọc theo trạng thái Yzzt (BFF-side, trên dữ liệu 1 tab đã lấy về). */
export function filterByYzzt(rows: DoctorAdvice[], yzzt: number | null): DoctorAdvice[] {
  if (yzzt === null) return rows;
  // dot-1743: Yzzt chuỗi '04'/'+4' từng bị lọc trượt dù nhãn đọc được.
  return rows.filter((r) => normalizeNumericCode(r.Yzzt) === String(yzzt));
}

/**
 * Chuẩn hóa `Yzlb` trả về (dot-101, verify live; dot-1491 sửa cách chuẩn
 * hóa): service trả Yzlb bị lỗi mã hóa — `ạ` (U+1EA1) thành `?`, vd
 * `'Dài h?n'` thay vì `'Dài hạn'` (cùng họ lỗi mojibake C-G39-2).
 * Sửa mojibake THEO GIÁ TRỊ GỐC từng dòng, KHÔNG ghi đè nhãn tab: SQL
 * service gộp #yzdata = 'Dài hạn' (zy_cqyz) ∪ 'Tạm thời' (zy_lsyz) rồi
 * mới lọc — cq theo yzlb='Dài hạn', ls theo yzlb='Tạm thời', nhưng dr
 * lọc CreateTime hôm nay và zx lọc Yzzt=2 nên 2 tab này chứa CẢ HAI
 * loại. Ghi đè nhãn tab ('Hôm nay'/'Đã thực hiện') làm mất 'Tạm thời'
 * nên yzztLabel mã 4 hiện 'Dừng' thay 'Hủy bỏ', trái formatter gốc
 * AdviceList.cshtml (yzzt TZ: yzlb='Dài hạn' → 'Dừng', còn lại →
 * 'Hủy bỏ'). Khớp khung 2 literal gốc với `?`/`�` thay ký tự có dấu bị
 * lỗi (ạ/ờ) hoặc mất dấu → trả literal chuẩn. Giá trị lạ/thiếu: cq/ls
 * dùng loại SQL đã lọc sẵn (chắc chắn đúng), dr/zx giữ nguyên văn,
 * không bịa loại. Field/key khác của dòng không đổi.
 */
function canonicalDoctorAdviceYzlb(v: string | null | undefined): string | null {
  if (!v) return null;
  const folded = v
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');
  if (/^d[?�a]i h[?�a]n$/.test(folded)) return 'Dài hạn';
  if (/^t[?�a]m th[?�o]i$/.test(folded)) return 'Tạm thời';
  return null;
}

export function normalizeDoctorAdviceYzlb(
  rows: DoctorAdvice[],
  yzlx: DoctorAdviceYzlx,
): DoctorAdvice[] {
  const fallback = yzlx === 'cq' ? 'Dài hạn' : yzlx === 'ls' ? 'Tạm thời' : null;
  return rows.map((r) => {
    const canonical = canonicalDoctorAdviceYzlb(r.Yzlb);
    if (canonical) return canonical === r.Yzlb ? r : { ...r, Yzlb: canonical };
    return fallback ? { ...r, Yzlb: fallback } : r;
  });
}

/** Y lệnh nội trú của 1 số nhập viện (zyh) theo loại (yzlx). */
export async function getDoctorAdvice(
  zyh: string,
  yzlx: DoctorAdviceYzlx,
  organizeId: string,
): Promise<DoctorAdvice[]> {
  return callManage(
    '/api/MedicalDoctorsAdvice/GetDoctorAdviceRecore',
    // dot-1607: zyh đệm trim trước upstream.
    { zyh: zyh.trim(), yzlx },
    typedRows(DoctorAdviceSchema),
    organizeId,
  );
}

// ---------------------------------------------------------------------------
// Nhóm DRG — dot-108 #116 (DRGGrouper, engine chs_drg_11). Sao chép đúng
// mẫu dot-86 web-mrqc (lib/manage-api.ts + lib/drg-group.ts): route THẬT là
// `DrgGroupByMedRecord` — tên method nghiên cứu `GroupRecord` trả 404
// (đã chứng minh ở dot-83), KHÔNG dùng. Probe PASS dot-86 + probe-gate
// dot-108 (2026-12-13): hồ sơ thật 01000 → status "无法入组",
// mdc 0000/adrg 00/drg 0000 (chẩn đoán demo 0.001 không phải mã ICD-10 thật
// nên engine không vào được nhóm — kết quả trung thực của engine, không
// phải lỗi). Chỉ hiện MÃ nhóm do engine trả — KHÔNG có tên DRG, KHÔNG tự
// dịch status/messages (chuỗi engine tiếng Trung giữ nguyên văn).
// ---------------------------------------------------------------------------

/** #1 — DS bệnh nhân trung tâm (MedicalCenterPatInfo, 1 dòng demo zyh 01000). */
export const CenterPatientSchema = z
  .object({
    DeptCode: nullableStr,
    DeptName: nullableStr,
    BedCode: nullableStr,
    BedName: nullableStr,
    Xm: nullableStr,
    Sex: looseScalar,
    Age: nullableStr,
    Ryrq: nullableStr,
    Cyrq: nullableStr,
    HealthCardNo: nullableStr,
    Zyh: nullableStr,
    Fylb: nullableStr,
    TotalFee: looseScalar,
    RyysGh: nullableStr,
    Zyys: nullableStr,
    Zzys1: nullableStr,
    Zrys: nullableStr,
    Sfzh: nullableStr,
    Csrq: nullableStr,
    Csd: nullableStr,
    Lxrxm: nullableStr,
    Lxrdh: nullableStr,
    Lxrdz: nullableStr,
    Gzdwjdz: nullableStr,
    Bazt: nullableStr,
    Ylzh: nullableStr,
    Sbkh: nullableStr,
  })
  .passthrough();
export type CenterPatient = z.infer<typeof CenterPatientSchema>;

/** #2 — Chẩn đoán (MedicalCenterDiaglist, 1 dòng demo: Zddm 0.001). */
export const CenterDiagSchema = z
  .object({
    Zyh: nullableStr,
    ZdOrder: looseScalar,
    ZdType: looseScalar,
    Zddm: nullableStr,
    Zdmc: nullableStr,
    Zdrq: nullableStr,
    Zdys: nullableStr,
  })
  .passthrough();
export type CenterDiag = z.infer<typeof CenterDiagSchema>;

export interface CenterPatientQuery {
  brbz: string;
  ksrq: string;
  jsrq: string;
  srz: string;
}

export async function getCenterPatients(q: CenterPatientQuery, organizeId: string): Promise<CenterPatient[]> {
  // dot-1619: trim mọi field query ở tầng lib như zyh getCenterDiaglist.
  const clean: CenterPatientQuery = {
    brbz: q.brbz.trim(),
    ksrq: q.ksrq.trim(),
    jsrq: q.jsrq.trim(),
    srz: q.srz.trim(),
  };
  return callManage('/api/MedicalBl/MedicalCenterPatInfo', clean, typedRows(CenterPatientSchema), organizeId);
}

export async function getCenterDiaglist(zyh: string, organizeId: string): Promise<CenterDiag[]> {
  return callManage('/api/MedicalBl/MedicalCenterDiaglist', { zyh: zyh.trim() }, typedRows(CenterDiagSchema), organizeId);
}

/** Record đầu vào engine DRG — khớp đúng field payload đã probe (dot-86). */
export const DrgMedRecordSchema = z.object({
  Index: z.string(),
  gender: z.string(),
  age: z.number(),
  ageDay: z.number(),
  weight: z.number(),
  dept: z.string(),
  inHospitalTime: z.number(),
  leavingType: z.string(),
  zdList: z.array(z.string()),
  ssList: z.array(z.string()),
  remark: z.string(),
  version: z.string(),
});
export type DrgMedRecord = z.infer<typeof DrgMedRecordSchema>;

/**
 * Kết quả 1 dòng engine trả — khớp đúng field response thật đã probe
 * (90-group-real.json). `record` luôn null ở probe.
 */
// dot-1767: Index/status/messages boolean/object/null từng ném vỡ
// kết quả DRG (union chỉ string/number); sai kiểu thành rỗng như
// số không hữu hạn, không hiện 'true'/'[object Object]'.
// dot-1795 (verify dot-1767 §4): refine undefined — field DRG thiếu
// hẳn (Index/status/mdc/...) ném tường minh thay qua parse thành
// ''/[] che lỗi contract engine; field có mặt sai kiểu vẫn rỗng như cũ.
const drgStr = z.unknown().refine((v) => v !== undefined).transform((v) =>
  typeof v === 'string' ||
  (typeof v === 'number' && Number.isFinite(v))
    ? String(v)
    : '',
);
// dot-1767: messages chuỗi đơn/object từng vỡ parse; chuỗi/số đơn
// thành 1 thông điệp, mảng lọc phần tử sai kiểu, lạ thành rỗng.
const drgMessages = z.unknown().refine((v) => v !== undefined).transform((v) => {
  const one = (x: unknown): string =>
    typeof x === 'string' ||
    (typeof x === 'number' && Number.isFinite(x))
      ? String(x)
      : '';
  if (Array.isArray(v)) return v.map(one).filter((s) => s !== '');
  const s = one(v);
  return s === '' ? [] : [s];
});
export const DrgGroupResultSchema = z
  .object({
    Index: drgStr,
    status: drgStr,
    messages: drgMessages,
    mdc: drgStr,
    adrg: drgStr,
    drg: drgStr,
    // dot-1652: engine bỏ field record khi không có hồ sơ từng vỡ
    // parse thành 502 thay vì kết quả nhóm thật.
    record: z.unknown().nullable().optional().transform((v) => v ?? null),
  })
  .passthrough();
export type DrgGroupResult = z.infer<typeof DrgGroupResultSchema>;

/** Nhóm DRG 1 hồ sơ: POST api/DRGGrouper/DrgGroupByMedRecord. */
export async function groupByMedRecord(record: DrgMedRecord, organizeId: string): Promise<DrgGroupResult> {
  return callManage('/api/DRGGrouper/DrgGroupByMedRecord', record, DrgGroupResultSchema, organizeId);
}

// ---------------------------------------------------------------------------
// Tra cứu đăng ký khám — dot-126 #139 (Outpatient/OutpRegQuery).
// Probe-gate dot-126 khớp research-16 16f: kh demo → 4 dòng, mzh demo →
// 1 dòng, code 10000; Data rỗng → code 40004 "Thông tin quan trọng
// (kh/mzh) không được để trống tất cả" (controller vendor bắt buộc ít
// nhất 1 trong kh/mzh — không liệt kê toàn viện được).
// Nhãn ghzt có bằng chứng vendor: OutpatientRegistEntity.cs —
// "0 Chờ quyết toán 1 Đã quyết toán 2 Đã trả". Các mã khác (brxz, xb,
// ghly, mjzbz) hiển thị thô, không suy diễn nhãn.
// ---------------------------------------------------------------------------

/** 1 đăng ký khám ngoại trú — field khớp đúng JSON probe 16f/dot-126. */
export const OutpRegSchema = z
  .object({
    ghnm: nullableNum,
    mzh: nullableStr,
    kh: nullableStr,
    patid: nullableNum,
    ks: nullableStr,
    ys: nullableStr,
    ghly: nullableStr,
    mjzbz: nullableStr,
    ghzt: nullableStr,
    ghf: nullableNum,
    zlf: nullableNum,
    ckf: nullableNum,
    gbf: nullableNum,
    xm: nullableStr,
    xb: nullableStr,
    blh: nullableStr,
    ghrq: nullableStr,
    jsrq: nullableStr,
    ScheduId: nullableNum,
    brxz: nullableStr,
  })
  .passthrough();
export type OutpReg = z.infer<typeof OutpRegSchema>;

/** Nhãn trạng thái đăng ký ghzt — đúng comment entity vendor. */
export const GHZT_LABELS: Record<string, string> = {
  '0': 'Chờ quyết toán',
  '1': 'Đã quyết toán',
  '2': 'Đã trả',
};
export function ghztLabel(v: unknown): string {
  // dot-1662: ghzt 'constructor'/'toString' lấy hàm kế thừa từ
  // prototype làm nhãn; mã số vẫn đọc, boolean/object là thiếu.
  const raw =
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? String(v).trim()
      : '';
  if (raw === '') return 'Không rõ';
  // dot-1743: '01'/'+1'/'0.0' là mã ghzt thật; mã lạ giữ nguyên văn.
  const code = normalizeNumericCode(raw);
  return Object.hasOwn(GHZT_LABELS, code)
    ? GHZT_LABELS[code]
    : `Không rõ (${raw})`;
}

export interface OutpRegQuery {
  kh?: string;
  mzh?: string;
}

/** Tra đăng ký khám theo kh và/hoặc mzh: POST api/Outpatient/OutpRegQuery. */
export async function getOutpReg(q: OutpRegQuery, organizeId: string): Promise<OutpReg[]> {
  // dot-1607: kh/mzh đệm trim, trắng bỏ như thiếu (route đã validate
  // nhưng tầng lib không gửi nguyên văn mã đệm/trắng upstream).
  const data: OutpRegQuery = {};
  const kh = firstNonBlank(q.kh);
  const mzh = firstNonBlank(q.mzh);
  if (kh) data.kh = kh;
  if (mzh) data.mzh = mzh;
  return callManage('/api/Outpatient/OutpRegQuery', data, z.array(OutpRegSchema), organizeId);
}
