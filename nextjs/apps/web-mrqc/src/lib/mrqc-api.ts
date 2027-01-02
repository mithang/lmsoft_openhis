import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import { mrqcApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { stripPayload } from './strip-payload';
import { typedRows } from './manage-api';
import { normalizedIdentityText, requireWriteActorCode } from './user-token';
import { rejectSecretFields } from './secret-guard';

/**
 * Client BFF gọi MRQC.API 5320 — dot-143 (parity web .NET MRQC).
 *
 * MRQC.API QcController bọc đúng domain service/repository mà web .NET gốc
 * gọi (Apply/MedicalCenter/SysItem) nên dữ liệu giống hệt gốc. Xác thực
 * theo mẫu CIS.API dot-76: `Auth/GetToken` bằng tài khoản dịch vụ
 * `svc-nextjs` (credential chỉ qua env `SVC_NEXTJS_*`, BFF tự MD5 lúc gọi;
 * token GUID Redis TTL 20 phút trượt, chỉ giữ in-memory server-side,
 * không log/file/browser). Mỗi request bọc envelope RequestBase
 * `{Token, TokenType:"MRQC", Timestamp, OrganizeId, ...}`.
 * Người dùng thật (userCode/deptCode) BFF truyền từ phiên đã kiểm chứng.
 */

export const MRQC_TOKEN_TYPE = 'MRQC';

// dot-2073 (tương tự hosp-api verify68): chỉ chuỗi thật (nguyên văn)
// + số hữu hạn mới thành chuỗi — bool/Infinity/NaN từng String(v)
// thành Id/Code/zt giả ('true'/'Infinity'); object/mảng từng ném vỡ
// cả danh sách. Sai kiểu thành null (thiếu) như CIS dot-1662/1775.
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
// dot-2073: số không hữu hạn/sai kiểu thành null thay lọt Infinity
// (JSON hóa thành null lặng lẽ/điểm giả) hoặc ném vỡ cả danh sách.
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

/** MedicalApplyVo — Apply/GetBlApplyList gốc. */
export const MedicalApplySchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    ApplyDept: nullableStr,
    ApplyDeptName: nullableStr,
    Bed: nullableStr,
    PatName: nullableStr,
    ApplyDoctor: nullableStr,
    ApplyDoctorName: nullableStr,
    ApplyType: nullableNum,
    MedicalName: nullableStr,
    CompletionDate: nullableStr,
    ApplyDate: nullableStr,
    ApplyCompletionDate: nullableStr,
    ApplyReason: nullableStr,
    ApplyStatus: nullableNum,
    Approver: nullableStr,
    ApproverName: nullableStr,
    ApproverDept: nullableStr,
    ApproverDeptName: nullableStr,
    ApprovalDate: nullableStr,
    Ryrq: nullableStr,
    Cyrq: nullableStr,
  })
  .passthrough()
);
export type MedicalApply = z.infer<typeof MedicalApplySchema>;

// dot-2113: total/page/records là int? ở Pagination.cs (records tổng
// bản ghi, total tổng trang) nhưng nullableNum trần cho lẻ/âm/1e21
// qua thành phân trang giả, records nhỏ hơn dòng thật/total 0 cạnh
// dòng thật thành tổng giả — chốt như HerpPaged dot-2108/BasePaged
// dot-2112: safe-int, records >= dòng thật, total >= 1 khi có dòng.
// dot-2248 (đảo lọc lặng dòng rác dot-2113): spec QcController.cs:
// 53-72 SUCCESS resp.data={rows,total,page,records}, rows từ
// ApplyAndCommon.cs:26/68-73 SqlQueryable<MedicalApplyVo>
// .ToPageList(...) — list thật (rỗng []), phần tử luôn object VO,
// không bao giờ null/số/chuỗi/mảng/bool. Lọc lặng biến payload
// lệch spec thành trang thiếu dòng giả (records/total còn chốt
// theo dòng đã lọc nên che lệch). Nay rows strict
// z.array(MedicalApplySchema) fail-closed như typedRows.
const pageCount = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
        ? v
        : null,
  );
const pageNumber = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isSafeInteger(v) && v >= 1
        ? v
        : null,
  );
const applyRows = z.array(MedicalApplySchema);

export const ApplyListSchema = rejectSecretFields(
  z.object({
    rows: applyRows,
    total: pageCount,
    page: pageNumber,
    records: pageCount,
  })
  .passthrough()
  .transform((v) => ({
    ...v,
    total: v.total != null ? Math.max(v.total, v.rows.length > 0 ? 1 : 0) : v.rows.length,
    page: v.page ?? 1,
    records: Math.max(v.records ?? v.total ?? v.rows.length, v.rows.length),
  }))
);
export type ApplyList = z.infer<typeof ApplyListSchema>;

/** QcItemDataEntity — SysItem/GetZkxmList, GetItemMXData, GetTyzkxm gốc. */
export const QcItemSchema = rejectSecretFields(
  z
  .object({
    Id: nullableNum,
    BlmbId: nullableStr,
    Bllmbmc: nullableStr,
    zklx: nullableStr,
    Code: nullableStr,
    Name: nullableStr,
    Score: nullableNum,
    Remark: nullableStr,
    Px: nullableNum,
    zt: nullableStr,
    OrganizeId: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: nullableStr,
  })
  .passthrough()
);
export type QcItem = z.infer<typeof QcItemSchema>;

/** ScoreItemVo — MedicalCenter/Getybbxbldata gốc. */
export const ScoreItemSchema = rejectSecretFields(
  z
  .object({
    Zyh: nullableStr,
    Code: nullableStr,
    Name: nullableStr,
    Remark: nullableStr,
    qxs: nullableNum,
    ysc: nullableNum,
    Score: nullableNum,
    BlmbId: nullableStr,
  })
  .passthrough()
);
export type ScoreItem = z.infer<typeof ScoreItemSchema>;

/** SysDutyStaffVO — Common/GetStaffListByDutyCode gốc. */
export const DutyStaffSchema = rejectSecretFields(
  z
  .object({
    StaffName: nullableStr,
    StaffPY: nullableStr,
    StaffGh: nullableStr,
    ks: nullableStr,
    kspy: nullableStr,
    ksmc: nullableStr,
  })
  .passthrough()
);
export type DutyStaff = z.infer<typeof DutyStaffSchema>;

// mrqc r2 s4: token GUID trắng lọt min(1) cũ thành envelope Token
// trắng/cache giả — MRQC.API SUCCESS chỉ trả GUID thật không trắng.
// mrqc r5 s4: token cấp trên cùng hợp lệ duy nhất, bí mật lạ chặn.
export const GetTokenDataSchema = rejectSecretFields(
  z.object({ token: z.string().regex(/^[!-~]+$/, 'token không hợp lệ') }).passthrough(),
  ['token'],
);

// Vòng 43 S1 (residual vòng 42): ApiClient khóa theo
// MRQC_API_URL hiện tại (mẫu EMR vòng 38) — singleton `??=`
// cũ giữ baseUrl lần đầu nên đổi host trong env vẫn gửi
// token/credential sang host cũ, gỡ env cũng không
// fail-closed vì client cũ không đọc env.
let _client: { baseUrl: string; api: ApiClient } | null = null;
function client(): ApiClient {
  const baseUrl = mrqcApiUrl();
  if (_client?.baseUrl !== baseUrl) {
    _client = {
      baseUrl,
      api: new ApiClient({ baseUrl, timeoutMs: 15000, maxRetries: 1 }),
    };
  }
  return _client.api;
}

/** Timestamp MRQC.API: ISO local "yyyy-MM-ddTHH:mm:ss" (mẫu CIS.API). */
export function formatMrqcTimestamp(d = new Date()): string {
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

const TOKEN_TTL_MS = 20 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;
/**
 * Vòng 37 S1: ô cache/inflight khóa theo đúng đầu vào cấp
 * token (mẫu getServiceToken vòng 10) — trước đây một ô dùng
 * chung mọi credential nên đổi SVC_NEXTJS_ACCOUNT/mật khẩu
 * trong env vẫn trả GUID token mint cho credential cũ tới khi
 * cache hết hạn (~19 phút), đường cache-hit còn không đọc env
 * nên tài khoản đã gỡ/bẩn vẫn dùng token cũ. Khóa gồm tài
 * khoản đã chuẩn hóa hai đầu (cùng luật normalizedIdentityText
 * vòng 13–14 như getServiceToken cùng env đó) và dấu vân tay
 * SHA-256 của mật khẩu — chỉ để nhận biết xoay credential,
 * không lưu mật khẩu/MD5 mật khẩu (MD5 mới là credential gửi
 * Auth/GetToken) vào trạng thái cache.
 * Vòng 43 S1 (residual vòng 42): khóa còn gồm MRQC_API_URL —
 * GUID token do host cũ cấp không được trả tiếp sau khi đổi
 * host (cùng tài khoản/mật khẩu vẫn là token của máy khác),
 * đọc host trước khi xét cache nên gỡ MRQC_API_URL
 * fail-closed thay vì trúng cache cũ.
 */
let cachedToken: { key: string; token: string; expiresAtMs: number } | null = null;
/** Vòng 30 S1: gộp các lần xin token song song thành 1 request (mẫu dot-185). */
let inflightToken: { key: string; promise: Promise<string> } | null = null;

/**
 * GUID token MRQC.API qua tài khoản dịch vụ; tự xin lại khi sắp hết hạn.
 * Vòng 30 S1: hạn cache tính từ lúc mint, trúng cache KHÔNG đẩy
 * hạn thêm 20 phút như trước — cổng dùng liên tục thì token
 * không bao giờ xin lại, token đã thu hồi/đá phiên hay tài khoản
 * dịch vụ đã khóa/đổi mật khẩu vẫn bị dùng mãi và mọi gọi QC
 * hỏng vĩnh viễn tới khi cổng rảnh gần 19 phút. Xin lại mỗi
 * ~19 phút là một request rẻ, đổi lấy chốt thu hồi có hiệu lực.
 * Vòng 37 S1: credential env được đọc + chuẩn hóa TRƯỚC khi xét
 * cache — tài khoản trắng/bẩn ký tự vô hình giữa chuỗi
 * fail-closed như thiếu cấu hình (không trả token cache cũ,
 * không gửi tài khoản lookalike cho Auth/GetToken), đổi tài
 * khoản/mật khẩu là xin token mới ngay dù cache chưa hết hạn.
 */
export async function getMrqcToken(): Promise<string> {
  const account = normalizedIdentityText(svcNextjsAccount());
  if (!account) {
    throw new Error('Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ BFF)');
  }
  const key = JSON.stringify([
    mrqcApiUrl(),
    account,
    createHash('sha256').update(svcNextjsPassword(), 'utf-8').digest('hex'),
  ]);
  if (
    cachedToken?.key === key &&
    cachedToken.expiresAtMs - Date.now() > TOKEN_REFRESH_BEFORE_MS
  ) {
    return cachedToken.token;
  }
  if (inflightToken?.key === key) return inflightToken.promise;
  const promise = (async (): Promise<string> => {
  const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
  const res = await client().post(
    '/api/Auth/GetToken',
    {
      Account: account,
      Password: passwordMd5,
      TokenType: MRQC_TOKEN_TYPE,
      Timestamp: formatMrqcTimestamp(),
    },
    GetTokenDataSchema,
  );
  // Host/credential đổi giữa lúc xin token: lần xin mới đã
  // thay ô inflight, kết quả cũ không ghi đè cache khóa mới.
  if (inflightToken?.key === key) {
    cachedToken = { key, token: res.token, expiresAtMs: Date.now() + TOKEN_TTL_MS };
  }
  return res.token;
  })();
  inflightToken = { key, promise };
  try {
    return await promise;
  } finally {
    if (inflightToken?.promise === promise) inflightToken = null;
  }
}

// dot-2083: ZodType<T, Def, unknown> để T là OUTPUT sau transform
// nullableStr/nullableNum (mẫu ApiClient.post dot-2081, wrapper dot-2082);
// ZodType<T> cũ suy T thành input nên caller phải cast as unknown as.
async function callQc<T>(path: string, data: Record<string, unknown>, schema: z.ZodType<T, z.ZodTypeDef, unknown>, organizeId: string): Promise<T> {
  const attempt = (token: string): Promise<T> =>
    client().post(
      path,
      { ...data, Token: token, TokenType: MRQC_TOKEN_TYPE, Timestamp: formatMrqcTimestamp(), OrganizeId: organizeId },
      schema,
    );
  const token = await getMrqcToken();
  try {
    return await attempt(token);
  } catch (e) {
    // Vòng 51 S1 (residual vòng 40): token cache chết phía
    // MRQC.API trước hạn ~19 phút (Redis bị xóa/flush, đổi
    // Redis, thu hồi) thì Authorize trả envelope FAIL
    // sub_code TOKEN_IS_EXPIRED trước khi action chạy — kể cả
    // đường ghi cũng chưa thực thi nên thử lại an toàn. Trước
    // đây lỗi ném thẳng lên và token hỏng còn nằm cache, mọi
    // gọi QC hỏng lặp lại tới khi cache tự hết hạn. Nay hủy
    // đúng token hỏng trong cache (không đá token mới của gọi
    // song song đã xin lại), xin lại 1 lần (gộp inflight vòng
    // 30) và thử lại đúng 1 lần; thử lại vẫn hết hạn thì hủy
    // luôn token mới hỏng và ném lỗi tường minh. Lỗi khác
    // TOKEN_IS_EXPIRED giữ nguyên, không hủy cache.
    if (!(e instanceof ApiError && e.subCode === 'TOKEN_IS_EXPIRED')) throw e;
    if (cachedToken?.token === token) cachedToken = null;
    const fresh = await getMrqcToken();
    try {
      return await attempt(fresh);
    } catch (retryError) {
      if (
        retryError instanceof ApiError &&
        retryError.subCode === 'TOKEN_IS_EXPIRED' &&
        cachedToken?.token === fresh
      ) {
        cachedToken = null;
      }
      throw retryError;
    }
  }
}

export interface ApplyListQuery {
  page?: number;
  rows?: number;
  sidx?: string;
  sord?: string;
  applyStutas?: string;
  ksrq: string;
  jsrq: string;
}

/** Apply/GetBlApplyList — danh sách đơn xin bệnh án. */
export async function getBlApplyList(q: ApplyListQuery, organizeId: string): Promise<ApplyList> {
  // dot-1361: strip đệ quy field kỹ thuật/credential thừa khỏi response đọc.
  return stripPayload(await callQc('/api/Qc/GetBlApplyList', { ...q }, ApplyListSchema, organizeId));
}

// mrqc r1 s4: kết quả ghi MRQC.API fail-closed theo spec gốc —
// QcController UpdateApplyStatus/SubmitForm/ZkDetailDel/SaveScoreDate
// đều resp.data=true + SUCCESS sau domain call (domain throw khi lỗi;
// web gốc SysItemController/MedicalCenterController trả Success() vô
// điều kiện sau domain). SUCCESS+false không có thật nhưng schema
// boolean trần cũ cho qua, route hang-muc/cham-diem bỏ qua giá trị
// trả về nên báo "Đã lưu/Đã xóa" giả. Chỉ true thật mới qua; lệch
// spec ném BAD_SCHEMA để route trả 502 tường minh (phe-duyet: bước
// cục bộ false cũ 409 nay vào catch 502 cùng thông báo localError).
export const MrqcWriteResultSchema = z.literal(true);

/** Phần ghi cục bộ của Apply/ApprovalApply (sau ModifyApplyApprove ở Manage). */
export async function updateApplyStatus(shbhlist: string, deptCode: string, userCode: string, organizeId: string): Promise<boolean> {
  // Vòng 70 S1: mã người phê duyệt chuẩn hóa fail-closed
  // trước upstream (requireWriteActorCode, user-token).
  return callQc('/api/Qc/UpdateApplyStatus', { shbhlist, deptCode, userCode: requireWriteActorCode(userCode) }, MrqcWriteResultSchema, organizeId);
}

/** SysItem/GetZkxmList — hạng mục QC theo BlmbId (keyword gốc). */
export async function getZkxmList(keyword: string, organizeId: string): Promise<QcItem[]> {
  return stripPayload(await callQc('/api/Qc/GetZkxmList', { keyword }, typedRows(QcItemSchema), organizeId));
}

/** SysItem/GetItemMXData — chi tiết 1 hạng mục. */
export async function getItemMxData(id: number, organizeId: string): Promise<QcItem[]> {
  return stripPayload(await callQc('/api/Qc/GetItemMXData', { Id: id }, typedRows(QcItemSchema), organizeId));
}

/** MedicalCenter/GetTyzkxm — hạng mục theo loại + từ khóa tên. */
export async function getTyzkxm(bllx: string, keyword: string, organizeId: string): Promise<QcItem[]> {
  return stripPayload(await callQc('/api/Qc/GetTyzkxm', { bllx, keyword }, typedRows(QcItemSchema), organizeId));
}

export interface QcItemForm {
  Id?: number | null;
  BlmbId?: string;
  Bllmbmc?: string;
  zklx?: string;
  Code?: string;
  Name?: string;
  Remark?: string;
  Score: number;
  Px?: number | null;
  czlx: 'insert' | 'update';
}

/** SysItem/SubmitForm — thêm/cập nhật hạng mục QC. */
export async function submitQcItem(item: QcItemForm, userCode: string, organizeId: string): Promise<boolean> {
  return callQc('/api/Qc/SubmitForm', { item, userCode: requireWriteActorCode(userCode) }, MrqcWriteResultSchema, organizeId);
}

/** SysItem/ZkDetailDel — xóa hạng mục QC. */
export function deleteQcItem(id: number, organizeId: string): Promise<boolean> {
  return callQc('/api/Qc/ZkDetailDel', { Id: id }, MrqcWriteResultSchema, organizeId);
}

/** MedicalCenter/Getybbxbldata — hạng mục + điểm đã chấm của hồ sơ. */
export async function getScoreData(bllx: string, zyh: string, organizeId: string): Promise<ScoreItem[]> {
  return stripPayload(await callQc('/api/Qc/Getybbxbldata', { bllx, zyh }, typedRows(ScoreItemSchema), organizeId));
}

export interface ScoreFormItem {
  Code?: string;
  Name?: string;
  Remark?: string;
  Score?: number | null;
  qxs?: number | null;
  ysc?: number | null;
  BlmbId?: string;
  Zyh?: string;
}

/** MedicalCenter/SaveScoreDate — lưu điểm chấm (thay toàn bộ của hồ sơ). */
export async function saveScoreDate(
  entity: ScoreFormItem[],
  bllx: string,
  blmc: string,
  zyh: string,
  userCode: string,
  organizeId: string,
): Promise<boolean> {
  return callQc('/api/Qc/SaveScoreDate', { entity, bllx, blmc, zyh, userCode: requireWriteActorCode(userCode) }, MrqcWriteResultSchema, organizeId);
}

/** Common/GetStaffListByDutyCode — nhân viên theo chức vụ. */
export async function getStaffByDutyCode(dutyCode: string, keyword: string, organizeId: string): Promise<DutyStaff[]> {
  return stripPayload(
    await callQc(
      '/api/Qc/GetStaffByDutyCode',
      { dutyCode, keyword },
      typedRows(DutyStaffSchema),
      organizeId,
    ),
  );
}

/** SysConfigEntity — Default/SysConfigList (dot-160, Sys_Config DB Newtouch_MRQC). */
export const SysConfigSchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    Code: nullableStr,
    Name: nullableStr,
    Value: nullableStr,
    Memo: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: nullableStr,
    LastModifierCode: nullableStr,
    LastModifyTime: nullableStr,
    zt: nullableStr,
    px: nullableNum,
  })
  .passthrough()
);
export type SysConfig = z.infer<typeof SysConfigSchema>;

/** Default/SysConfigList — cấu hình hệ thống của tổ chức (zt='1', lọc keyword). */
export async function getSysConfigList(keyword: string, organizeId: string): Promise<SysConfig[]> {
  // LastModifierCode là cột tường minh "Người sửa cuối" (SysConfigClient) — giữ;
  // OrganizeId/CreatorCode không hiển thị — strip.
  return stripPayload(
    await callQc('/api/Default/SysConfigList', { keyword }, typedRows(SysConfigSchema), organizeId),
    ['LastModifierCode'],
  );
}

// mrqc r1 s4: DefaultController.SysConfigSubmit n<=0 throw FAIL,
// SUCCESS chỉ khi updated>=1 và code=req.code.Trim() không trắng;
// schema cũ updated nonnegative + code chuỗi trần cho updated=0/code
// trắng qua thành "Đã cập nhật cấu hình" giả ở route cai-dat (route
// không kiểm updated). updated là số dòng C# int -> safe-int dương.
export const SysConfigSubmitResultSchema = rejectSecretFields(
  z.object({
    code: z.string().refine((v) => v.trim().length > 0, 'code cấu hình không được trắng'),
    updated: z.number().int().nonnegative().positive().refine(Number.isSafeInteger),
  })
  .passthrough()
);

/** Default/SysConfigSubmit — sửa Sys_Config.Value theo Code (đảo ngược được). */
export async function submitSysConfig(
  code: string,
  value: string,
  userCode: string,
  organizeId: string,
): Promise<{ code: string; updated: number }> {
  // Chỉ strip data của response ghi; request {code,value} giữ
  // nguyên, userCode chuẩn hóa fail-closed vòng 70 S1.
  return stripPayload(await callQc(
    '/api/Default/SysConfigSubmit',
    { code, value, userCode: requireWriteActorCode(userCode) },
    SysConfigSubmitResultSchema,
    organizeId,
  ));
}
