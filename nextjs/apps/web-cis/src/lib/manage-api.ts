import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp } from './user-token';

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
    { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET },
    AppTokenSchema,
  );
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

/** Timestamp envelope vendor: "yyyy-MM-dd HH:mm:ss" (đúng format probe đã gọi thành công). */
export function formatManageTimestamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** Envelope `RequestBus<T>` gửi WebAPI.Manage. */
export function manageEnvelope<T>(data: T, organizeId: string) {
  return { AppId: MANAGE_APP_ID, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data };
}

async function callManage<T>(path: string, data: unknown, schema: z.ZodType<T>, organizeId: string): Promise<T> {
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

const nullableStr = z.string().nullable().optional();
const nullableNum = z.number().nullable().optional();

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
    yjbz: z.boolean().nullable().optional(),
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
  return callManage('/api/lis/HisDeptQuery', {}, z.array(HisDeptSchema), organizeId);
}

export async function getHisDoctor(organizeId: string): Promise<HisDoctor[]> {
  return callManage('/api/lis/HisDoctorQuery', {}, z.array(HisDoctorSchema), organizeId);
}

export async function getHisDiagnose(organizeId: string): Promise<HisDiagnose[]> {
  return callManage('/api/lis/HisDiagnoseQuery', {}, z.array(HisDiagnoseSchema), organizeId);
}

export async function getHisOperation(organizeId: string): Promise<HisOperation[]> {
  return callManage('/api/lis/HisOperationQuery', {}, z.array(HisOperationSchema), organizeId);
}

export async function getHisPatientInfo(organizeId: string): Promise<HisPatientInfo[]> {
  return callManage('/api/lis/HisPatientInfoQuery', {}, z.array(HisPatientInfoSchema), organizeId);
}

export async function getHisUserDept(organizeId: string): Promise<HisUserDept[]> {
  return callManage('/api/lis/HisUserDeptQuery', {}, z.array(HisUserDeptSchema), organizeId);
}

export async function getLisDept(organizeId: string): Promise<LisDept[]> {
  return callManage('/api/lis/LisDeptQuery', {}, z.array(LisDeptSchema), organizeId);
}

export async function getLisDoctor(organizeId: string): Promise<LisDoctor[]> {
  return callManage('/api/lis/LisDoctorQuery', {}, z.array(LisDoctorSchema), organizeId);
}

export async function getLisFeeItem(organizeId: string): Promise<LisFeeItem[]> {
  return callManage('/api/lis/LisFeeItemQuery', {}, z.array(LisFeeItemSchema), organizeId);
}

export async function getPacsDept(keyword: string, organizeId: string): Promise<PacsDept[]> {
  return callManage('/api/pacs/PacsDeptQuery', { keyword }, z.array(PacsDeptSchema), organizeId);
}

export async function getPacsDoc(keyword: string, organizeId: string): Promise<PacsDoc[]> {
  return callManage('/api/pacs/PacsDocQuery', { keyword }, z.array(PacsDocSchema), organizeId);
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
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((row) =>
    fields.some((f) => {
      const v = row[f];
      return v !== null && v !== undefined && String(v).toLowerCase().includes(kw);
    }),
  );
}

/** Phân trang server-side: page>=1, pageSize 1..100. Trả {data, total, count}. */
export function paginateRows<T>(rows: T[], page: number, pageSize: number): { data: T[]; total: number; count: number } {
  const total = rows.length;
  const start = (page - 1) * pageSize;
  const data = rows.slice(start, start + pageSize);
  return { data, total, count: data.length };
}

const FULL_LIST_TTL_MS = 60_000;
interface CachedFullList {
  rows: unknown[];
  fetchedAtMs: number;
}
const fullListCache = new Map<string, CachedFullList>();

/**
 * Lấy full list có cache 60s (chỉ dùng cho bảng lớn HisDiagnose/HisOperation).
 * Cache key = tên action + OrganizeId; hết 60s gọi lại 8016.
 */
export async function getCachedFullList<T>(key: string, loader: () => Promise<T[]>): Promise<T[]> {
  const cached = fullListCache.get(key);
  if (cached && Date.now() - cached.fetchedAtMs < FULL_LIST_TTL_MS) return cached.rows as T[];
  const rows = await loader();
  fullListCache.set(key, { rows, fetchedAtMs: Date.now() });
  return rows;
}
