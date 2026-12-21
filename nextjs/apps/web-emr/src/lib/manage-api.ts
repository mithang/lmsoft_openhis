import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp } from './user-token';
import {
  BlmbDataSchema,
  MedDiagSchema,
  MedRecordTreeSchema,
  MedicalHomeSchema,
  MedicalPatientSchema,
  typedRows,
  type BlmbRecord,
  type MedDiag,
  type MedRecordTreeNode,
  type MedicalPatient,
  type PatientQuery,
} from './emr-record';

export { typedRows };


/**
 * Client BFF gọi WebAPI.Manage 8016 — dot-120 (#132, EMR), rút gọn từ
 * web-cis manage-api dot-72 + web-mrqc dot-60/64. App-token AuthCenter 8015
 * His.NextJS → API.Manage, cache in-memory theo exp, KHÔNG ghi file/log,
 * KHÔNG trả ra browser. Envelope {AppId, OrganizeId, Timestamp, Data}.
 * Probe-gate dot-120: HisDoctorQuery 14 dòng (trùng 1 người 000000 theo
 * chức vụ), MedicalbllxTreeRecord/MedicalbllxRecord 6/6, HisDiagnoseQuery
 * 37781, HisOperationQuery 13470 — code 10000. Tên tiếng Trung giữ nguyên.
 * Bảng lớn (chẩn đoán/phẫu thuật) cache full list 60s ở BFF, lọc + phân
 * trang server-side, TUYỆT ĐỐI không trả full list về browser.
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

// dot-2074: schema transform có input unknown (nullableStr/Num) —
// ZodType<T> cũ suy T thành kiểu input nên tsc đỏ ở mọi caller;
// khai rõ input unknown để T là kiểu output sau transform.
async function callManage<T>(
  path: string,
  data: unknown,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  organizeId: string,
): Promise<T> {
  const token = await getAppToken();
  return manageClient().post(path, manageEnvelope(data, organizeId), schema, {
    headers: { Authorization: `Bearer ${token}` },
  });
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
// dot-2074: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
// thành giá/tỉ lệ/điểm giả (JSON hóa null lặng lẽ), chuỗi/bool/
// object/mảng từng ném vỡ cả danh sách. Sai kiểu thành null.
const nullableNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );
// dot-2074: mã/trạng thái chuỗi|số giữ nguyên kiểu (chuỗi nguyên
// văn, số hữu hạn) — bool/Infinity/NaN/object/mảng thành null thay
// mã giả 'true'/'Infinity' hoặc ném vỡ cả danh sách.
const nullableStrNum = z
  .unknown()
  .optional()
  .transform((v): string | number | null | undefined =>
    v === null || v === undefined || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? (v as string | number | null | undefined)
      : null,
  );

/** Bác sĩ HIS — 14 dòng probe; RYLXDH toàn null. */
export const HisDoctorSchema = z
  .object({
    RYDM: nullableStr, RYXM: nullableStr, RYGW: nullableStr, RYDM_HIS: nullableStr,
    RYLXDH: nullableStr, RYKSJS: nullableStr, RYZC: nullableStr,
  })
  .passthrough();
export type HisDoctor = z.infer<typeof HisDoctorSchema>;

/** Chẩn đoán HIS — 37781 dòng; ZDMC tiếng Trung giữ nguyên, ZDDM_ICD10 = ZDDM. */
export const HisDiagnoseSchema = z
  .object({ ZDDM: nullableStr, ZDMC: nullableStr, ZDDM_ICD10: nullableStr })
  .passthrough();
export type HisDiagnose = z.infer<typeof HisDiagnoseSchema>;

/** Phẫu thuật HIS — 13470 dòng; SSJB string, SSMC tiếng Trung giữ nguyên. */
export const HisOperationSchema = z
  .object({ SSDM: nullableStr, SSMC: nullableStr, SSJB: nullableStr, SSDM_HIS: nullableStr })
  .passthrough();
export type HisOperation = z.infer<typeof HisOperationSchema>;

/** Cây loại bệnh án — bllxmbRecord 6 dòng. */
export const BllxTreeRecordSchema = z
  .object({
    Id: nullableStr, OrganizeId: nullableStr, parentId: nullableStr,
    bllx: nullableStr, bllxmc: nullableStr, isroot: nullableStrNum, ly: nullableStrNum,
  })
  .passthrough();
export type BllxTreeRecord = z.infer<typeof BllxTreeRecordSchema>;
// dot-2222: MedicalBlDmnService chỉ gán list wrapper khi Count>0
// (MedicalbllxTreeRecord/MedicalbllxRecord) — null là rỗng thật
// hợp lệ, quy về []; không phải mảng / dòng rác fail-closed.
// dot-2271: thiếu khóa KHÔNG thể xảy ra theo spec serialize —
// WebAPI.Manage Program.cs AddNewtonsoftJson để
// NullValueHandling.Ignore bị comment (mặc định Include),
// DefaultContractResolver, VO MedicalBllxItemVo.cs:14/52 không
// [JsonIgnore]; khóa luôn hiện diện, 0 dòng = null tường minh.
// Thiếu khóa là payload lệch spec -> fail-closed (.nullable()
// bắt khóa có mặt) thay rỗng giả [] che mất lỗi backend/proxy.
export const BllxTreeDataSchema = z
  .object({ bllxmbRecord: typedRows(BllxTreeRecordSchema).nullable().transform((rows) => rows ?? []) })
  .passthrough();

/** Loại bệnh án — bllxRecord 6 dòng. */
export const BllxRecordSchema = z
  .object({
    Id: nullableStr, OrganizeId: nullableStr, Bllx: nullableStr,
    Bllxmc: nullableStr, ParentId: nullableStr, IsRoot: nullableStrNum,
  })
  .passthrough();
export type BllxRecord = z.infer<typeof BllxRecordSchema>;
export const BllxDataSchema = z
  // dot-2271: khóa bllxRecord luôn hiện diện (xem BllxTreeDataSchema) — thiếu khóa fail-closed, null = rỗng thật.
  .object({ bllxRecord: typedRows(BllxRecordSchema).nullable().transform((rows) => rows ?? []) })
  .passthrough();

/**
 * Y lệnh bệnh nhân (dot-134 #147) — copy nguyên DoctorAdviceSchema MRQC
 * dot-60. Probe-gate dot-134: zyh 01000 yzlx cq = 4 dòng, code 10000, keys
 * khớp schema. Yzlb mojibake "Dài h?n" + tên thuốc tiếng Trung gốc giữ
 * nguyên văn API trả, không tự dịch/sửa.
 */
export const DoctorAdviceSchema = z
  .object({
    Yzlb: nullableStr,
    Yzlx: nullableStrNum,
    Kssj: nullableStr,
    Ysmc: nullableStr,
    Yzmc: nullableStr,
    Yzjl: nullableStr,
    Yfmc: nullableStr,
    Yzpcmc: nullableStr,
    Zh: nullableStr,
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

/** Y lệnh theo số nhập viện + loại (cq/ls/dr/zx) — chỉ đọc, mẫu MRQC dot-60. */
export async function getDoctorAdviceRecord(
  zyh: string,
  yzlx: string,
  organizeId: string,
): Promise<DoctorAdvice[]> {
  return callManage(
    '/api/MedicalDoctorsAdvice/GetDoctorAdviceRecore',
    { zyh, yzlx },
    typedRows(DoctorAdviceSchema),
    organizeId,
  );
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

export async function getBllxTreeRecord(organizeId: string): Promise<BllxTreeRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalbllxTreeRecord', '', BllxTreeDataSchema, organizeId);
  return data.bllxmbRecord;
}

export async function getBllxRecord(organizeId: string): Promise<BllxRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalbllxRecord', '', BllxDataSchema, organizeId);
  return data.bllxRecord;
}

function searchableText(value: unknown): string {
  // dot-2069: chỉ chuỗi thật/số hữu hạn mới tìm được — String(v) cũ
  // biến mảng ['abc']/bool/Infinity/object-toString thành khớp giả.
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

/** Lọc contains, không phân biệt hoa/thường, trên các field cho trước. */
export function filterByKeyword<T extends Record<string, unknown>>(
  rows: T[],
  keyword: string,
  fields: readonly string[],
): T[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((row) =>
    fields.some((f) => searchableText(row[f]).toLowerCase().includes(kw)),
  );
}

/** Phân trang server-side: page>=1, pageSize 1..100. Trả {data,total,count}. */
export function paginateRows<T>(rows: T[], page: number, pageSize: number): { data: T[]; total: number; count: number } {
  const total = rows.length;
  const start = (page - 1) * pageSize;
  const data = rows.slice(start, start + pageSize);
  return { data, total, count: data.length };
}

const FULL_LIST_TTL_MS = 60_000;
const fullListCache = new Map<string, { rows: unknown[]; fetchedAtMs: number }>();

/** Full list có cache 60s (bảng lớn chẩn đoán/phẫu thuật). Loader tiêm được để test. */
export async function getCachedFullList<T>(key: string, loader: () => Promise<T[]>): Promise<T[]> {
  const cached = fullListCache.get(key);
  if (cached && Date.now() - cached.fetchedAtMs < FULL_LIST_TTL_MS) return cached.rows as T[];
  const rows = await loader();
  fullListCache.set(key, { rows, fetchedAtMs: Date.now() });
  return rows;
}

/** Bệnh án EMR chỉ-đọc (dot-144 parity) — xem lib/emr-record.ts. */

export async function getMedicalPatients(q: PatientQuery, organizeId: string): Promise<MedicalPatient[]> {
  return callManage('/api/MedicalBl/MedicalCenterPatInfo', q, typedRows(MedicalPatientSchema), organizeId);
}

export async function getMedicalDiaglist(zyh: string, organizeId: string): Promise<MedDiag[]> {
  return callManage('/api/MedicalBl/MedicalCenterDiaglist', { zyh }, typedRows(MedDiagSchema), organizeId);
}

export async function getMedicalBlwsTree(zyh: string, organizeId: string): Promise<MedRecordTreeNode[]> {
  return callManage('/api/MedicalBl/MedicalCenterBlwsTree', { zyh }, typedRows(MedRecordTreeSchema), organizeId);
}

export async function getMedicalTemplates(organizeId: string): Promise<BlmbRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalblmbRecord', '', BlmbDataSchema, organizeId);
  return data.blmbRecord;
}

/**
 * Trang bìa BASY theo zyh. BN chưa có trang bìa → Manage trả code 40004,
 * api-client ném lỗi chứa mã đó; BFF bắt và trả rỗng trung thực.
 */
export async function getMedicalHomeRecord(
  zyh: string,
  organizeId: string,
): Promise<Record<string, unknown> | null> {
  try {
    return await callManage(
      '/api/MedicalHome/MedicalHomeRecord',
      { zyh, orgId: organizeId },
      MedicalHomeSchema,
      organizeId,
    );
  } catch (e) {
    const code = (e as { code?: unknown })?.code;
    if (code === 40004 || (e instanceof Error && e.message.includes('trang đầu bệnh án'))) return null;
    throw e;
  }
}

/**
 * Điểm QC bệnh án (dot-162) — Manage api/MRQCScore/GetMrqcScore, đúng đường
 * gốc EMR Web PatInfoController.GetMrqcScore gọi sang WebAPI.Manage (MrqcAdd
 * gốc chỉ là View, không tạo hồ sơ QC). Data {orgId,zyh,bllxId}; orgId do BFF
 * điền từ session. MR_QC_Score demo có thể 0 dòng → mảng rỗng là thật.
 */
export const MrqcScoreSchema = z
  .object({
    Id: nullableStr, BlmbId: nullableStr, Blmbmc: nullableStr, zklx: nullableStr,
    Code: nullableStr, Name: nullableStr, Score: nullableStr, Remark: nullableStr,
    Px: nullableNum, zt: nullableStr, zyh: nullableStr, sl: nullableStr,
    bllxmc: nullableStr, TotalScore: nullableStr,
  })
  .passthrough();
export type MrqcScore = z.infer<typeof MrqcScoreSchema>;

export async function getMrqcScore(
  zyh: string,
  bllxId: string,
  organizeId: string,
): Promise<MrqcScore[]> {
  return callManage(
    '/api/MRQCScore/GetMrqcScore',
    { orgId: organizeId, zyh, bllxId },
    typedRows(MrqcScoreSchema),
    organizeId,
  );
}
