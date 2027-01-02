import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp, requireWriteActorCode, TOKEN_CACHE_MAX_TTL_MS } from './user-token';
import { stripJsonString, stripPayload } from './strip-payload';
import { compareSentNoticeCreateTimeDesc } from './notice-group';
import { rejectSecretFields } from './secret-guard';

/**
 * Client BFF gọi WebAPI.Manage 8016 (central API MRQC) — dot-60.
 *
 * Luồng xác thực (đúng mẫu vendor `AuthenManageHelper.GetToken()`):
 * - BFF gọi AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"His.NextJS", Data:"API.Manage"}` → app-token target `API.Manage`,
 *   TTL 1h (đã verify ở vòng probe dot-60: BusData.code=10000, JWT 3 phần,
 *   aud=API.Manage). Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * - Mỗi request 8016 bọc envelope vendor `RequestBus<T>`:
 *   `{AppId:"MRQC", OrganizeId, Timestamp:"yyyy-MM-dd HH:mm:ss", Data}`
 *   + header `Authorization: Bearer <app-token>` (ApiClient tự redact
 *   header này khi log lỗi).
 * - BFF KHÔNG tự mint JWT, KHÔNG dùng token user cho central API (token app
 *   không mang user — đúng phạm vi chỉ-đọc dữ liệu trung tâm).
 * - Chỉ 11 endpoint đọc đã probe PASS mới có hàm ở đây. #5 kiểm tra/CĐHA và
 *   #6 NoticeQuery DỪNG (0 dữ liệu demo) — không có hàm, không có route.
 *   dot-104 thêm #101 (NoticeJob, 2 đọc, probe PASS 0 tin — xem cuối file).
 *   dot-64 thêm #8/#9 (loại + mẫu bệnh án, probe PASS 6/14 dòng); cây mẫu
 *   bệnh án (MedicalbllxTreeRecord) đã có từ dot-60 — KHÔNG thêm lại.
 *   dot-64 DỪNG: GetNoticeInfo (Msg_NoticeQueue 0 dòng → 40004) và
 *   GetMrqcScore (Mr_Qc_Score 0 dòng → 10000, danh sách rỗng) — không hàm,
 *   không route, không trang.
 *   dot-86 thêm #90 (Nhóm DRG qua DRGGrouper, probe PASS 3/3 endpoint):
 *   DrgGroupByMedRecord + DrgGroupByMedRecordList — chỉ mã nhóm
 *   mdc/adrg/drg + status/messages, KHÔNG tên DRG (377 tên vẫn chặn).
 *   dot-86 DỪNG: DrgGroupByXls (cần file upload thật) — không hàm, không route.
 */

/** AppId BFF His.NextJS — friend → API.Manage (Sys_Auth_AppFriend zt=1, parent đăng ký 2026-12-13 theo lệnh user; trước đây mượn tạm 'MRQC'). */
export const MANAGE_APP_ID = 'His.NextJS';
/** Target token cho WebAPI.Manage. */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/** Tổ chức demo đã probe — chỉ còn hằng tham chiếu cho test/probe;
 * vòng 63 S1 bỏ mọi fallback về tổ chức này khi phiên thiếu tổ chức. */
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

// mrqc r2 s4: token trắng lọt min(1) cũ thành Bearer trắng/cache
// token giả — AuthCenter SUCCESS chỉ trả JWT thật không trắng.
// mrqc r5 s4: Token cấp trên cùng là giá trị hợp lệ duy nhất;
// field bí mật lạ khác (apiKey/sessionId...) chặn fail-closed.
// mrqc r23 s4: response GetAppToken thật là JWTToken {Token,
// MustChangePassword} (vendor JWTTokenRequest.cs) — cờ bool
// MustChangePassword chứa mảnh 'password' và chuỗi JWT của Token
// từng bị guard chặn oan (live vòng 23); cho phép đúng hai khóa
// gốc này ở schema GetAppToken, bí mật khác/lồng vẫn fail-closed.
export const AppTokenSchema = rejectSecretFields(
  z.object({ Token: z.string().regex(/^[!-~]+$/, 'token không hợp lệ') }).passthrough(),
  ['Token', 'MustChangePassword'],
);

// Vòng 43 S1 (residual vòng 42): ApiClient khóa theo host
// hiện tại (mẫu EMR vòng 38 / AuthCenter vòng 42) — singleton
// `??=` cũ giữ baseUrl lần đầu nên đổi AUTHCENTER_URL/
// MANAGE_API_URL trong lúc tiến trình còn chạy vẫn gửi
// token/dữ liệu sang host cũ, gỡ env cũng không fail-closed
// vì client cũ không đọc env.
let _authClient: { baseUrl: string; api: ApiClient } | null = null;
function authClient(): ApiClient {
  const baseUrl = authCenterUrl();
  if (_authClient?.baseUrl !== baseUrl) {
    _authClient = {
      baseUrl,
      api: new ApiClient({ baseUrl, timeoutMs: 15000, maxRetries: 1 }),
    };
  }
  return _authClient.api;
}

let _manageClient: { baseUrl: string; api: ApiClient } | null = null;
function manageClient(): ApiClient {
  const baseUrl = manageApiUrl();
  if (_manageClient?.baseUrl !== baseUrl) {
    _manageClient = {
      baseUrl,
      api: new ApiClient({ baseUrl, timeoutMs: 15000, maxRetries: 1 }),
    };
  }
  return _manageClient.api;
}

interface CachedAppToken {
  key: string;
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;
/** Vòng 30 S1: gộp các lần xin app-token song song thành 1 request (mẫu dot-185). */
let inflightAppToken: { key: string; promise: Promise<string> } | null = null;

/**
 * App-token target API.Manage; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s).
 * Vòng 30 S1 (residual vòng 22): trần tuổi cache 1 giờ của vòng
 * 22 mới kẹp đường user/dịch vụ ở user-token, app-token ở đây
 * còn nhận exp xa bất thường vào thẳng hạn cache nên token đã
 * thu hồi nằm cache gần như vĩnh viễn; nay kẹp cùng
 * TOKEN_CACHE_MAX_TTL_MS, không đọc được exp vẫn dự phòng 60s.
 */
export async function getAppToken(): Promise<string> {
  // Vòng 43 S1: khóa cache/inflight gồm host AuthCenter cấp
  // token + tài khoản app/target (mẫu vòng 37–38, 42) — đổi
  // AUTHCENTER_URL (chuyển máy/khóa ký khác) không còn trúng
  // JWT do host cũ cấp tới hết tuổi cache, đọc host TRƯỚC khi
  // xét cache nên gỡ AUTHCENTER_URL fail-closed thay vì trả
  // token cũ. Host Manage đích khóa riêng ở manageClient().
  const key = JSON.stringify([authCenterUrl(), MANAGE_APP_ID, MANAGE_TOKEN_TARGET]);
  if (
    cachedAppToken?.key === key &&
    cachedAppToken.expiresAtMs - Date.now() > 60_000
  ) {
    return cachedAppToken.token;
  }
  if (inflightAppToken?.key === key) return inflightAppToken.promise;
  const promise = (async (): Promise<string> => {
    const res = await authClient().post(
      '/api/Auth/GetAppToken',
      { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET },
      AppTokenSchema,
    );
    const now = Date.now();
    const exp = decodeJwtExp(res.Token);
    // Host đổi giữa lúc xin token: lần xin mới đã thay ô
    // inflight, kết quả cũ không ghi đè cache của khóa mới.
    if (inflightAppToken?.key === key) {
      cachedAppToken = {
        key,
        token: res.Token,
        expiresAtMs: exp
          ? Math.min(exp * 1000, now + TOKEN_CACHE_MAX_TTL_MS)
          : now + 60_000,
      };
    }
    return res.Token;
  })();
  inflightAppToken = { key, promise };
  try {
    return await promise;
  } finally {
    if (inflightAppToken?.promise === promise) inflightAppToken = null;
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
  return { AppId: MANAGE_APP_ID, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data };
}

// dot-2075: schema transform có input unknown (nullableStr/Num/
// StrNum) — khai rõ input unknown để T là kiểu output (mẫu EMR).
async function callManage<T>(
  path: string,
  data: unknown,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  organizeId: string,
  appId: string = MANAGE_APP_ID,
): Promise<T> {
  const attempt = (token: string): Promise<T> =>
    manageClient().post(
      path,
      { AppId: appId, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data },
      schema,
      { headers: { Authorization: `Bearer ${token}` } },
    );
  const token = await getAppToken();
  try {
    return await attempt(token);
  } catch (e) {
    // Vòng 40 S1 (residual vòng 39): app-token bị thu hồi phía
    // Manage trước hạn cache thì mọi gọi hỏng 401 tới khi cache
    // tự hết hạn. 401 là từ chối xác thực (action chưa chạy)
    // nên hủy đúng token hỏng trong cache, xin lại 1 lần (gộp
    // inflight sẵn có) và thử lại đúng 1 lần — không vòng lặp.
    // Thử lại vẫn 401 thì hủy luôn token mới hỏng và ném lỗi
    // tường minh; lỗi khác 401 giữ nguyên, không hủy cache.
    if (!(e instanceof ApiError && e.status === 401)) throw e;
    if (cachedAppToken?.token === token) cachedAppToken = null;
    const fresh = await getAppToken();
    try {
      return await attempt(fresh);
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401 && cachedAppToken?.token === fresh) {
        cachedAppToken = null;
      }
      throw retryError;
    }
  }
}

/**
 * AppId gốc của web .NET MRQC (BusinessConfig.AppId). MsgQueue lọc/ghi theo
 * AppId trong envelope nên tin QC phải gửi/truy vấn bằng "MRQC" như gốc,
 * nếu không cổng Next.js và web .NET không thấy tin của nhau (dot-143).
 * Token vẫn là app-token His.NextJS→API.Manage (Manage không đối chiếu
 * aud với AppId trong body — đúng hành vi AuthenManageHelper gốc).
 */
export const MRQC_APP_ID = 'MRQC';

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (raw JSON /tmp/dot60-probe/).
// Mọi field đều nullable/optional theo đúng dữ liệu trả về; KHÔNG đổi tên,
// KHÔNG dịch giá trị dữ liệu (tên thuốc/chẩn đoán tiếng Trung, Yzlb mojibake
// "Dài h?n" giữ nguyên như API trả).
// ---------------------------------------------------------------------------

// dot-2075 (mẫu dot-2073/2074): chỉ chuỗi thật (nguyên văn) + số hữu
// hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên giả
// ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì 1 dòng.
// Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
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
// dot-2075: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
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
// dot-2075: mã/trạng thái chuỗi|số giữ nguyên kiểu (chuỗi nguyên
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

// dot-2248 (partial-fix200, đảo lọc lặng dot-2120; mẫu dot-2245
// web-base-web / dot-2246 web-mrms / dot-2247 web-cis): spec .NET
// trực tiếp cho mọi consumer —
// - MedicalBlController.cs:36-43/52-59/68-75 (bllx/blmb/bllxmb
//   lồng), :84/102-103 CenterPatient, :113/127-128 CenterDiag,
//   :137/151-152 CenterBlwsTree: SUCCESS Data=data không kiểm
//   null, nhưng service MedicalBlDmnService.cs:31/50/69/121/146/
//   229 đều GetListBySqlQuery<VO> → SugarRepository.cs:571-578
//   SqlQueryAsync<T> trả List (rỗng thật [], không null). Riêng
//   3 list lồng chỉ được gán khi Count>0 (MedicalBlDmnService.cs:
//   34-39/53-58/79-84, VO MedicalBllxItemVo.cs:14/32/52 không
//   khởi tạo) nên SUCCESS+list-lồng null/thiếu là rỗng thật —
//   .nullish().transform(?? []) ở 3 DataSchema dưới (mẫu web-emr
//   dot-2222), trước đây null ném vỡ oan.
// - MedicalDoctorsAdviceController.cs:39/53-54 DoctorAdvice,
//   :63/89-90 InspectionExam: service
//   MedicalDoctorsAdviceService.cs:88-93/159-166
//   GetListBySqlQuery<VO> như trên — SUCCESS+null không có thật,
//   bỏ .nullable() cũ ở InspectionExam.
// - NoticeJobController.cs:55/80 WaitProc: SUCCESS Data=
//   msg.Count==0?null:msg — SUCCESS+null là rỗng thật, GIỮ
//   .nullable(). :90/116 UnReadProc: SUCCESS Data=msg (list,
//   rỗng []) — bỏ .nullable() cũ.
// - MsgQueueController.cs:52/59-64 GetNoticeGroup, :120/127-132
//   NoticeQuery (SentNotice): rỗng → FAIL, SUCCESS chỉ khi
//   Data=data có dòng (service MsgQueueDmnService.cs:95-99
//   Adapt<List<VO>>, :512/523-530 GetListBySqlQuery) — bỏ
//   .nullable() cũ; FAIL 40004 vẫn được caller bắt như cũ.
// - LISController.cs:80/84-88 HisDoctorQuery: result null →
//   FAIL, SUCCESS Data=result (LisHisDoctorDmnService.cs:14-17
//   FindAll) — bỏ .nullable() cũ.
// - mrqc-api consumer (QcItem x3/ScoreItem/DutyStaff/SysConfig):
//   QcController.cs:148-151/163-164/177-178 IQueryable().ToList(),
//   :218 Getybbxbldata (QcBlzkDmnService.cs:97/109
//   SqlQueryable<ScoreItemVo>.ToList()), :245 GetStaffByDutyCode
//   (ApplyAndCommon.cs:135/163 SqlQueryable<SysDutyStaffVO>
//   .ToList()), DefaultController.cs:55-59 SysConfigList
//   IQueryable().ToList() — SUCCESS luôn list thật, không null.
// Phần tử luôn object entity/VO từ ORM/SQL mapping, không bao
// giờ null/số/chuỗi/mảng/bool. Mọi field rowSchema đều guard
// nullable/optional nên dòng hợp lệ không trượt; không siết
// field-level vòng này — dòng {} vẫn qua, residual riêng. Lọc
// lặng biến payload lệch spec thành danh sách thiếu dòng giả
// thành công. Nay fail-closed z.array(rowSchema): dòng rác ném
// lỗi để route BFF trả 502 sẵn có; rỗng thật [] giữ nguyên.
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

/** #1 — DS bệnh nhân trung tâm (ep1-patinfo.json, 1 dòng demo). */
export const CenterPatientSchema = rejectSecretFields(
  z
  .object({
    DeptCode: nullableStr,
    DeptName: nullableStr,
    BedCode: nullableStr,
    BedName: nullableStr,
    Xm: nullableStr,
    Sex: nullableStrNum,
    Age: nullableStr,
    Ryrq: nullableStr,
    Cyrq: nullableStr,
    HealthCardNo: nullableStr,
    Zyh: nullableStr,
    Fylb: nullableStr,
    TotalFee: nullableStrNum,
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
  .passthrough()
);
export type CenterPatient = z.infer<typeof CenterPatientSchema>;

/** #2 — Chẩn đoán (ep2-diaglist.json, 1 dòng demo). */
export const CenterDiagSchema = rejectSecretFields(
  z
  .object({
    Zyh: nullableStr,
    ZdOrder: nullableStrNum,
    ZdType: nullableStrNum,
    Zddm: nullableStr,
    Zdmc: nullableStr,
    Zdrq: nullableStr,
    Zdys: nullableStr,
  })
  .passthrough()
);
export type CenterDiag = z.infer<typeof CenterDiagSchema>;

/** #3 — Cây bệnh án (ep3-blwstree.json, 7 node: 6 gốc + 1 văn bản). */
export const CenterBlwsNodeSchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    Blzt: nullableStrNum,
    Blmc: nullableStr,
    ParentId: nullableStr,
    Bllx: nullableStr,
    Zyh: nullableStr,
    BlId: nullableStr,
    MbId: nullableStr,
    Doccode: nullableStr,
    Docname: nullableStr,
    Blrq: nullableStr,
    Mblj: nullableStr,
    IsRoot: nullableStrNum,
  })
  .passthrough()
);
export type CenterBlwsNode = z.infer<typeof CenterBlwsNodeSchema>;

/** #4 — Y lệnh (ep4-advice.json, 4 dòng demo, yzlx=cq). */
export const DoctorAdviceSchema = rejectSecretFields(
  z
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
  .passthrough()
);
export type DoctorAdvice = z.infer<typeof DoctorAdviceSchema>;

/** #7 — Cây loại mẫu bệnh án (ep7-bllxtree.json, bllxmbRecord 6 dòng). */
export const BllxTreeRecordSchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    parentId: nullableStr,
    bllx: nullableStr,
    bllxmc: nullableStr,
    isroot: nullableStrNum,
    ly: nullableStrNum,
  })
  .passthrough()
);
export type BllxTreeRecord = z.infer<typeof BllxTreeRecordSchema>;
// dot-2248: list lồng null/thiếu = rỗng thật (chỉ gán khi Count>0, xem typedRows).
export const BllxTreeDataSchema = rejectSecretFields(
  z.object({ bllxmbRecord: typedRows(BllxTreeRecordSchema).nullish().transform((rows) => rows ?? []) })
  .passthrough()
);

/**
 * #8 (dot-64) — Loại bệnh án (ep1-bllx.json, bllxRecord 6 dòng: bl_bllx zt=1).
 * Cùng 6 loại với cây dot-60 nhưng là bản ghi loại đầy đủ (có ParentId).
 */
export const BllxRecordSchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    Bllx: nullableStr,
    Bllxmc: nullableStr,
    ParentId: nullableStr,
    IsRoot: nullableStrNum,
  })
  .passthrough()
);
export type BllxRecord = z.infer<typeof BllxRecordSchema>;
export const BllxDataSchema = rejectSecretFields(
  z.object({ bllxRecord: typedRows(BllxRecordSchema).nullish().transform((rows) => rows ?? []) })
  .passthrough()
);

/**
 * #9 (dot-64) — Mẫu bệnh án (ep2-blmb.json, blmbRecord 14 dòng: bl_mblb zt=1).
 * Mblj là đường dẫn template gốc (còn tiếng Trung, vd \\File\\Template\\住院文书\\...),
 * hiển thị đúng như API trả, không dịch, không suy ra file thật.
 */
export const BlmbRecordSchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    Mbbm: nullableStr,
    Mbmc: nullableStr,
    BllxId: nullableStr,
    Bllxmc: nullableStr,
    Mblj: nullableStr,
    Bllx: nullableStr,
  })
  .passthrough()
);
export type BlmbRecord = z.infer<typeof BlmbRecordSchema>;
export const BlmbDataSchema = rejectSecretFields(
  z.object({ blmbRecord: typedRows(BlmbRecordSchema).nullish().transform((rows) => rows ?? []) })
  .passthrough()
);

// ---------------------------------------------------------------------------
// 7 hàm đọc — mỗi hàm = 1 endpoint probe PASS. Param mặc định lấy từ probe.
// ---------------------------------------------------------------------------

export interface CenterPatientQuery {
  brbz: string;
  ksrq: string;
  jsrq: string;
  srz: string;
}

export async function getCenterPatients(q: CenterPatientQuery, organizeId: string): Promise<CenterPatient[]> {
  // dot-1361: strip field kỹ thuật/credential thừa; Sfzh/HealthCardNo giữ nguyên (cột tường minh).
  return stripPayload(await callManage('/api/MedicalBl/MedicalCenterPatInfo', q, typedRows(CenterPatientSchema), organizeId));
}

export async function getCenterDiaglist(zyh: string, organizeId: string): Promise<CenterDiag[]> {
  return stripPayload(await callManage('/api/MedicalBl/MedicalCenterDiaglist', { zyh }, typedRows(CenterDiagSchema), organizeId));
}

export async function getCenterBlwsTree(zyh: string, organizeId: string): Promise<CenterBlwsNode[]> {
  return stripPayload(await callManage('/api/MedicalBl/MedicalCenterBlwsTree', { zyh }, typedRows(CenterBlwsNodeSchema), organizeId));
}

export async function getDoctorAdviceRecord(
  zyh: string,
  yzlx: string,
  organizeId: string,
): Promise<DoctorAdvice[]> {
  return stripPayload(
    await callManage(
      '/api/MedicalDoctorsAdvice/GetDoctorAdviceRecore',
      { zyh, yzlx },
      typedRows(DoctorAdviceSchema),
      organizeId,
    ),
  );
}

export async function getBllxTreeRecord(organizeId: string): Promise<BllxTreeRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalbllxTreeRecord', '', BllxTreeDataSchema, organizeId);
  return stripPayload(data.bllxmbRecord, ['OrganizeId']);
}

/**
 * dot-64 #8 — Loại bệnh án. Route thật là `MedicalbllxRecord` (method vendor
 * `MedicalbllxRecordAsync`); Data="" vì MedicalTypeItemRequest là class rỗng
 * (đúng mẫu SysItemController đã dùng cho cây dot-60).
 */
export async function getBllxRecord(organizeId: string): Promise<BllxRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalbllxRecord', '', BllxDataSchema, organizeId);
  // OrganizeId là cột tường minh "Tổ chức" (loai-benh-an/BllxTree) — giữ.
  return stripPayload(data.bllxRecord, ['OrganizeId']);
}

/**
 * dot-64 #9 — Mẫu bệnh án. Route thật là `MedicalblmbRecord` (method vendor
 * `MedicalblmbRecordgAsync` — tên method có hậu tố "g", route thì không).
 * Data="" vì MedicalTypeItemRequest là class rỗng.
 */
export async function getBlmbRecord(organizeId: string): Promise<BlmbRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalblmbRecord', '', BlmbDataSchema, organizeId);
  // OrganizeId là cột tường minh "Tổ chức" (mau-benh-an/BllxTree) — giữ.
  return stripPayload(data.blmbRecord, ['OrganizeId']);
}

// ---------------------------------------------------------------------------
// #90 — Nhóm DRG (dot-86, DRGGrouper, engine chs_drg_11). Route THẬT là
// `DrgGroupByMedRecord` / `DrgGroupByMedRecordList` — tên method nghiên cứu
// `GroupRecord`/`GroupRecordList` trả 404 (đã chứng minh ở dot-83), KHÔNG dùng.
// Probe PASS 2026-12-13 (raw JSON tests/fixtures/dot86-probe/): hồ sơ thật
// 01000 → status "无法入组", mdc 0000/adrg 00/drg 0000 (chẩn đoán demo 0.001
// không phải mã ICD-10 thật nên engine không vào được nhóm — đó là kết quả
// trung thực của engine, không phải lỗi); ví dụ vendor 22058878 → MDCH/HC1/HC15.
// Chỉ hiện MÃ nhóm do engine trả — KHÔNG có tên DRG, KHÔNG tự dịch
// status/messages (chuỗi engine tiếng Trung giữ nguyên văn).
// ---------------------------------------------------------------------------

/**
 * Record đầu vào engine DRG — khớp đúng field payload đã probe.
 * mrqc r6 s4 fail-closed: schema strip-unknown cũ strip thầm field
 * bí mật lạ thành record hợp lệ và cho Index/gender/dept/
 * leavingType/version trắng, age/ageDay/weight/inHospitalTime
 * âm-lẻ (kết quả engine r3: các số này int non-nullable), mã
 * zdList/ssList trắng qua thành record gửi engine giả. Nay guard
 * bí mật trên input gốc (kể cả chuỗi JSON lồng trong remark), mã
 * không trắng, số int safe >= 0 (age/weight 0 thật của sơ sinh/
 * probe giữ, ssList [] + remark '' thật giữ), extra lành tính
 * vẫn strip như cũ.
 */
const drgRecordNonBlank = z
  .string()
  .refine((v) => v.trim().length > 0, 'field record DRG không được trắng');
const drgRecordNonNegInt = z
  .number()
  .int()
  .nonnegative()
  .refine(Number.isSafeInteger);
export const DrgMedRecordSchema = rejectSecretFields(
  z.object({
    Index: drgRecordNonBlank,
    gender: drgRecordNonBlank,
    age: drgRecordNonNegInt,
    ageDay: drgRecordNonNegInt,
    weight: drgRecordNonNegInt,
    dept: drgRecordNonBlank,
    inHospitalTime: drgRecordNonNegInt,
    leavingType: drgRecordNonBlank,
    zdList: z.array(drgRecordNonBlank),
    ssList: z.array(drgRecordNonBlank),
    remark: z.string(),
    version: drgRecordNonBlank,
  }),
);
export type DrgMedRecord = z.infer<typeof DrgMedRecordSchema>;

/**
 * Kết quả 1 dòng engine trả — khớp đúng field response thật đã probe
 * (90-group-real.json / 90-group-example.json). `record` luôn null ở probe.
 *
 * mrqc r3 s4 siết fail-closed họ này (DrgGroupResult.cs /
 * DrgMedicalRecord.cs): Index/status/mdc/adrg/drg chuỗi trần cũ cho
 * rỗng/trắng qua thành kết quả nhóm giả (engine luôn trả mã thật,
 * kể cả 0000/00 khi không vào nhóm, QY/*QY khi mơ hồ);
 * `record: z.unknown().nullable()` nhận mọi non-null. Nay mã/status
 * không trắng, record đúng shape DrgMedicalRecord (age/ageDay/
 * weight/inHospitalTime int non-nullable — giữ 0 thật; string/
 * zdList/ssList nullable — giữ null/[] thật), và field bí mật
 * non-null (password/secret/token/apiKey/authorization/cookie/
 * credential/session... mọi hoa-thường/dấu phân cách, kể cả
 * ''/0/false/[]) ở tầng ngoài lẫn trong record fail tường minh
 * thay vì lọt passthrough chờ stripPayload (denylist strip không
 * phủ apiKey/authorization/sessionId). Bí mật null/thiếu và
 * []/0/null/false của field nghiệp vụ lạ giữ nguyên.
 */
const drgNonBlank = z
  .string()
  .refine((v) => v.trim().length > 0, 'mã/trạng thái DRG không được trắng');
const drgInt = z.number().int().refine(Number.isSafeInteger);
const DrgResultRecordSchema = z
  .object({
    Index: z.string().nullable(),
    gender: z.string().nullable(),
    age: drgInt,
    ageDay: drgInt,
    weight: drgInt,
    dept: z.string().nullable(),
    inHospitalTime: drgInt,
    leavingType: z.string().nullable(),
    zdList: z.array(z.string()).nullable(),
    ssList: z.array(z.string()).nullable(),
    remark: z.string().nullable(),
  })
  .passthrough();

// mrqc r5 s4: dùng guard chung secret-guard (quét cả chuỗi JSON
// lồng, residual r3) thay bản sao cục bộ chỉ quét object/mảng.
export const DrgGroupResultSchema = rejectSecretFields(
  z.object({
    Index: drgNonBlank,
    status: drgNonBlank,
    messages: z.array(z.string()),
    mdc: drgNonBlank,
    adrg: drgNonBlank,
    drg: drgNonBlank,
    record: DrgResultRecordSchema.nullable(),
  }).passthrough(),
);
export type DrgGroupResult = z.infer<typeof DrgGroupResultSchema>;

const DrgGroupListSchema = z.array(DrgGroupResultSchema);

/** Nhóm DRG 1 hồ sơ: POST api/DRGGrouper/DrgGroupByMedRecord. */
export async function groupByMedRecord(record: DrgMedRecord, organizeId: string): Promise<DrgGroupResult> {
  return stripPayload(await callManage('/api/DRGGrouper/DrgGroupByMedRecord', record, DrgGroupResultSchema, organizeId));
}

/** Nhóm DRG hàng loạt: POST api/DRGGrouper/DrgGroupByMedRecordList. */
export async function groupByMedRecordList(
  records: DrgMedRecord[],
  organizeId: string,
): Promise<DrgGroupResult[]> {
  return stripPayload(
    await callManage(
      '/api/DRGGrouper/DrgGroupByMedRecordList',
      { medicalList: records, medicalArr: [], version: 'chs_drg_11' },
      DrgGroupListSchema,
      organizeId,
    ),
  );
}

// ---------------------------------------------------------------------------
// #101 — Thông báo chưa đọc / chờ xử lý (dot-104, NoticeJobController,
// HisJob, Areas/HisJob/Controllers/NoticeJobController.cs). Cả 2 action đọc
// đều [AllowAnonymous] — KHÔNG cần JWT/app-token (khác MsgQueue/NoticeQuery
// cần token). Probe-gate dot-104 (2026-12-13, KHÔNG token, raw JSON
// tests/fixtures/dot104-probe/): WaitProc → 10000 + data=null (0 tin chờ xử
// lý); UnReadProc → 10000 + data=[] (0 tin chưa đọc). Đối chiếu SQL:
// Msg_NoticeQueue = 0 dòng toàn bảng ở demo Base DB (cùng blocker dữ liệu
// với #86 #5/#6). BFF vẫn đi qua callManage (app-token chuẩn) cho đồng nhất
// với mọi hàm khác — probe đợt 9 đã chứng minh đường có token cũng PASS.
// CHỈ ĐỌC: NoticeRead/NoticeListRead (ghi NoticeStu=Read) + NoticeProcSuccess/
// Failed + NoticeSendSuccess/Failed là GHI, chờ quyết #1 — KHÔNG có hàm.
// ---------------------------------------------------------------------------

/**
 * 1 tin trong hàng đợi thông báo — khớp đúng field `MsgNoticeQueueVO`
 * (NewtouchHIS.Base.Domain/ValueObjects/MsgQueue/MsgNoticeQueueVO.cs) +
 * field audit của entity (CreateTime/LastModifyTime/CreatorCode/zt — action
 * UnReadProc lọc bằng LastModifyTime nên field này có trong JSON trả về).
 * Demo 0 dòng nên shape thật chưa từng thấy 1 dòng nào — mọi field đều
 * nullable/optional + .passthrough() để dữ liệu thật về sau không vỡ parse.
 * Enum vendor (BaseEnum.cs, KHÔNG tự dịch giá trị): NoticeStu 0=Chưa gửi,
 * 1=Đã gửi, 2=Đã đọc, 9=Chờ xử lý; GroupYwlx 0=Chung, 1=Ngoại trú, 2=Nằm
 * viện; QueueExecType 1=Ngay lập tức, 2=Trì hoãn, 3=Định kỳ; RecipientType
 * 1=Người dùng, 2=Nhóm người dùng. `px` là thứ tự sắp xếp của vendor.
 */
const MsgNoticeQueueObjectSchema = z
  .object({
    Id: nullableStr,
    NoticeId: nullableStr,
    SendFrom: nullableStr,
    NoticeGroupId: nullableStr,
    GroupYwlx: nullableNum,
    NoticeRange: nullableNum,
    Title: nullableStr,
    Content: nullableStr,
    ContentData: nullableStr,
    OpenPath: nullableStr,
    OpenPathPara: nullableStr,
    Recipient: nullableStr,
    RecipientType: nullableNum,
    QueueExecType: nullableNum,
    ExecCron: nullableStr,
    NoticeStu: nullableNum,
    px: nullableNum,
    AppId: nullableStr,
    OrganizeId: nullableStr,
    CreateTime: nullableStr,
    LastModifyTime: nullableStr,
    CreatorCode: nullableStr,
    LastModifierCode: nullableStr,
    zt: nullableStr,
  })
  .passthrough();
export const MsgNoticeQueueSchema = rejectSecretFields(MsgNoticeQueueObjectSchema);
export type MsgNoticeQueue = z.infer<typeof MsgNoticeQueueSchema>;

/**
 * Tin chờ xử lý: POST api/NoticeJob/NoticeImmediatelyWaitProc
 * (NoticeStu=Wait=9, QueueExecType=Immediately). Data="" vì Request<string>.
 * Vendor trả Data=null khi 0 tin — chuẩn hóa về [] để UI không phân biệt.
 */
export async function getNoticeWaitProc(organizeId: string): Promise<MsgNoticeQueue[]> {
  const data = await callManage(
    '/api/NoticeJob/NoticeImmediatelyWaitProc',
    '',
    typedRows(MsgNoticeQueueSchema).nullable(),
    organizeId,
  );
  // AppId/CreatorCode là cột tường minh ở chi tiết NoticeTabs — giữ; OrganizeId/LastModifierCode strip.
  // dot-1375: ContentData là JSON lồng trong chuỗi — strip cả trong chuỗi gốc
  // (FE không dùng chuỗi này; malformed → null, xem stripJsonString).
  return stripPayload(data ?? [], ['AppId', 'CreatorCode']).map((n) => ({
    ...n,
    ContentData: stripJsonString(n.ContentData, ['AppId', 'CreatorCode'], 'null'),
  }));
}

/**
 * Tin đã gửi chưa đọc: POST api/NoticeJob/NoticeUnReadProc (NoticeStu=Send=1,
 * quá 1 giờ theo LastModifyTime). Data="" vì Request<string>. Vendor trả
 * Data=[] khi 0 tin (NoticeJobController.cs:116, không null — dot-2248
 * bỏ .nullable() cũ, SUCCESS+null lệch spec fail-closed).
 */
export async function getNoticeUnReadProc(organizeId: string): Promise<MsgNoticeQueue[]> {
  const data = await callManage(
    '/api/NoticeJob/NoticeUnReadProc',
    '',
    typedRows(MsgNoticeQueueSchema),
    organizeId,
  );
  // dot-1375: strip trong chuỗi ContentData như getNoticeWaitProc.
  return stripPayload(data, ['AppId', 'CreatorCode']).map((n) => ({
    ...n,
    ContentData: stripJsonString(n.ContentData, ['AppId', 'CreatorCode'], 'null'),
  }));
}

// ---------------------------------------------------------------------------
// #134 — Nhóm thông báo MRQC (dot-122, MsgQueue/GetNoticeGroup).
// Probe-gate dot-122 (2026-12-14, app-token His.NextJS, Data={}): 10000,
// 3 nhóm thật ZKNotice01 / ZKNotice02 / ZKNoticeBl000000 (AppId=MRQC,
// GroupYwlx=0, NoticeRange=2, zt=1). GetNoticeInfo cùng probe → 40004
// data=null (Msg_NoticeQueue=0) nên KHÔNG có hàm đọc hộp tin ở đây —
// trang hiện hộp tin rỗng trung thực. Gửi tin NewNotice/NewNoticeGroup
// là GHI, chờ quyết #1 — không có hàm, không nút giả.
// Giá trị dữ liệu nguyên văn (tên/mẫu tin không dấu như hệ thống lưu).
// ---------------------------------------------------------------------------

export const NoticeGroupSchema = rejectSecretFields(
  z
  .object({
    Id: nullableStr,
    GroupTag: nullableStr,
    GroupName: nullableStr,
    GroupDesc: nullableStr,
    GroupYwlx: nullableNum,
    NoticeRange: nullableNum,
    DefaultTitle: nullableStr,
    DefaultContent: nullableStr,
    DefaultContentData: nullableStr,
    DefaultOpenPath: nullableStr,
    DefaultOpenPathPara: nullableStr,
    AppId: nullableStr,
    OrganizeId: nullableStr,
    CreateTime: nullableStr,
    CreatorCode: nullableStr,
    LastModifyTime: nullableStr,
    LastModifierCode: nullableStr,
    zt: nullableStr,
  })
  .passthrough()
);
export type NoticeGroup = z.infer<typeof NoticeGroupSchema>;

/** Nhóm thông báo: POST api/MsgQueue/GetNoticeGroup, Data={} như probe. */
export async function getNoticeGroups(organizeId: string): Promise<NoticeGroup[]> {
  const data = await callManage(
    '/api/MsgQueue/GetNoticeGroup',
    {},
    typedRows(NoticeGroupSchema),
    organizeId,
  );
  // AppId/CreatorCode là cột tường minh ở NoticeGroups — giữ.
  // dot-1375: DefaultContentData hiển thị nguyên chuỗi ("Dữ liệu mẫu") nên
  // strip trong chuỗi JSON, giữ field; chuỗi không phải JSON (mẫu hiển thị)
  // giữ nguyên văn — xem stripJsonString.
  return stripPayload(data, ['AppId', 'CreatorCode']).map((g) => ({
    ...g,
    DefaultContentData: stripJsonString(g.DefaultContentData, ['AppId', 'CreatorCode']),
  }));
}

// ---------------------------------------------------------------------------
// dot-143 — parity web .NET MRQC: cận lâm sàng, tin đã gửi, phê duyệt đơn,
// gửi tin QC, danh sách bác sĩ. Đúng endpoint + DTO mà MedicalCenter/
// Apply controller gốc gọi qua AuthenManageHelper.
// ---------------------------------------------------------------------------

/** MedicalInspectionExaminationVo — GetInspectionExaminationRecore gốc. */
export const InspectionExamSchema = rejectSecretFields(
  z
  .object({
    OrganizeId: nullableStr,
    Xm: nullableStr,
    Lissqdh: nullableStr,
    Sqdh: nullableStr,
    Sqys: nullableStr,
    Sqxm: nullableStr,
    SyncStatus: nullableStr,
    Sqsj: nullableStr,
    Bgrq: nullableStr,
  })
  .passthrough()
);
export type InspectionExam = z.infer<typeof InspectionExamSchema>;

export interface InspectionExamQuery {
  jzh: string;
  ksrq: string;
  jsrq: string;
  reportType: 'jy' | 'jc';
  mzzybz: 'mz' | 'zy';
}

/** MedicalCenter/GetInspectionExaminationRecore — đơn xét nghiệm/kiểm tra. */
export async function getInspectionExamination(q: InspectionExamQuery, organizeId: string): Promise<InspectionExam[]> {
  const data = await callManage(
    '/api/MedicalDoctorsAdvice/GetInspectionExaminationRecore',
    q,
    typedRows(InspectionExamSchema),
    organizeId,
  );
  return stripPayload(data);
}

/** Dòng tin đã gửi — MsgQueue/NoticeQuery (join nhóm, CreateTime của nhóm như gốc). */
export const SentNoticeSchema = rejectSecretFields(
  MsgNoticeQueueObjectSchema.extend({
  GroupTag: nullableStr,
  GroupName: nullableStr,
  GroupDesc: nullableStr,
  SendFromName: nullableStr,
  RecipientName: nullableStr,
  AppName: nullableStr,
}).passthrough()
);
export type SentNotice = z.infer<typeof SentNoticeSchema>;

/**
 * MedicalCenter/GetMessageSendData gốc: MsgQueue/NoticeQuery với envelope
 * AppId "MRQC" (lọc a.AppId), sắp CreateTime giảm dần như gốc. Rỗng →
 * Manage trả FAIL 40004 data=null (gốc trả literal "null") → chuẩn hóa [].
 */
export async function getSentNotices(
  status: string,
  ksrq: string,
  jsrq: string,
  organizeId: string,
): Promise<SentNotice[]> {
  try {
    const data = await callManage(
      '/api/MsgQueue/NoticeQuery',
      { NoticeStu: status === '' ? null : Number(status), ksrq, jsrq },
      typedRows(SentNoticeSchema),
      organizeId,
      MRQC_APP_ID,
    );
    // dot-1375: strip trong chuỗi ContentData gốc (route da-gui parse bản đã
    // strip này thành `parsed`; FE không dùng chuỗi gốc). Malformed → null,
    // `parsed` ở route vốn đã null trong trường hợp đó.
    return stripPayload(data)
      .map((n) => ({ ...n, ContentData: stripJsonString(n.ContentData, [], 'null') }))
      // dot-1890: gốc sắp theo CreateTime kiểu DateTime (giá trị, không đệm);
      // chuỗi đệm đầu ở đây trước đây bị đẩy xuống cuối khi sắp giảm dần.
      // Trim khóa khi so, bằng nhau tie-break nguyên văn, dòng gốc không đổi.
      // dot-2068: CreateTime rác/'Infinity' coi như vắng (notice-group).
      .sort((a, b) => compareSentNoticeCreateTimeDesc(a.CreateTime, b.CreateTime));
  } catch (e) {
    if (e instanceof ApiError && e.code === 40004) return [];
    throw e;
  }
}

/**
 * Bước central của Apply/ApprovalApply gốc:
 * POST api/MedicalApplyHandle/ModifyApplyApprove, ApproveStatus=1 (ysp).
 * Trả false khi không có đơn EMR nào khớp (gốc báo lỗi phê duyệt thất bại).
 */
export async function modifyApplyApprove(
  applyNos: string,
  approvePerson: string,
  approveDept: string,
  organizeId: string,
): Promise<boolean> {
  return callManage(
    '/api/MedicalApplyHandle/ModifyApplyApprove',
    { ApplyNos: applyNos, ApprovePerson: requireWriteActorCode(approvePerson), ApproveDept: approveDept, ApproveStatus: 1 },
    z.boolean(),
    organizeId,
    MRQC_APP_ID,
  );
}

/** MsgSendVo gốc — nội dung tin QC gửi bác sĩ điều trị. */
export interface QcMsgSendVo {
  xm: string;
  jzh: string;
  ks: string;
  ch: string;
  zyys: string;
  zklx: string;
  hzwd: string;
  fknr: string;
  wtdj: string;
  qxclsj: string;
  zkrq: string;
}

// mrqc r1 s4: kết quả ghi MsgQueue fail-closed theo spec gốc —
// MsgQueueController.NewNotice data.Count==0 -> FAIL, SUCCESS chỉ khi
// >=1 id (AddNotice sinh Guid không trắng); NewNoticeGroup
// IsNullOrWhiteSpace(data) -> FAIL. Schema cũ mảng chuỗi trần /
// chuỗi min(1) cho []/id trắng/groupId trắng qua: route tin-nhan/gui
// báo gửi thành công count 0, groupId trắng bị dùng tiếp cho
// NewNotice. Lệch spec ném BAD_SCHEMA -> route 502 tường minh.
const noticeIdStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'id thông báo không được trắng');
export const NoticeGroupIdSchema = noticeIdStr;
export const NoticeIdsSchema = z.array(noticeIdStr).min(1);

/**
 * MedicalCenter/SendMsg gốc, nguyên văn mẫu tin/nhóm:
 * nhóm "ZKNoticeBl"+UserCode (GetNoticeGroup, chưa có thì NewNoticeGroup),
 * rồi NewNotice tới Recipient=zyysgh, envelope AppId "MRQC".
 * Khác gốc một điểm có chủ đích: gốc trả state success kể cả khi Manage
 * lỗi; ở đây lỗi ném thật để UI không báo thành công giả.
 */
export async function sendQcNotice(
  sendvo: QcMsgSendVo,
  zyysgh: string,
  userCode: string,
  organizeId: string,
): Promise<string[]> {
  // Vòng 70 S1: mã người gửi chuẩn hóa fail-closed trước
  // upstream — GroupTag/CreatorCode/SendFrom dùng chung bản
  // sạch, mã trắng/bẩn không tạo nhóm/tin lookalike.
  const actorCode = requireWriteActorCode(userCode);
  const group = {
    GroupTag: `ZKNoticeBl${actorCode}`,
    GroupName: 'Tin nhắn nhóm kiểm soát chất lượng văn bản hồ sơ',
    GroupDesc: 'Dành riêng cho văn bản hồ sơ của hệ thống kiểm soát chất lượng',
    GroupYwlx: 0,
    NoticeRange: 2,
    DefaultTitle: 'Bạn có tin nhắn kiểm soát chất lượng hồ sơ mới cần tiếp nhận',
    DefaultContent:
      'Họ tên:{0}, số nhập viện:{1}, số giường:{2}, khoa:{3}, bác sĩ:{4}, hồ sơ bệnh án có bất thường kiểm soát chất lượng, loại hồ sơ:{5}, văn bản hồ sơ:{6}, nội dung phản hồi:{7}, mức độ vấn đề:{8}, vui lòng xử lý kịp thời, thời hạn xử lý:{9}',
    DefaultContentData: '',
    CreatorCode: actorCode,
  };
  let groupId = '';
  try {
    // dot-143: gốc truy vấn bằng toàn bộ object nhóm (khớp mọi trường) nên
    // nhóm seed sẵn ZKNoticeBl000000 không khớp mẫu tin hiện tại → tạo mới
    // trùng GroupTag và Manage ném "Nhãn nhóm đã được đăng ký". Tra theo
    // GroupTag trước để tái dùng đúng nhóm QC của người dùng (cùng ý định
    // gốc), chỉ tạo mới khi chưa có nhóm.
    const existing = await callManage(
      '/api/MsgQueue/GetNoticeGroup',
      { GroupTag: group.GroupTag },
      typedRows(NoticeGroupSchema),
      organizeId,
      MRQC_APP_ID,
    );
    if (existing.length > 0 && existing[0].Id) groupId = existing[0].Id;
  } catch (e) {
    if (!(e instanceof ApiError && e.code === 40004)) throw e;
  }
  if (!groupId) {
    groupId = await callManage('/api/MsgQueue/NewNoticeGroup', group, NoticeGroupIdSchema, organizeId, MRQC_APP_ID);
  }
  const content =
    'Họ tên:{xm}, số nhập viện:{jzh}, số giường:{ch}, khoa:{ks}, bác sĩ:{zyys}, hồ sơ bệnh án có bất thường kiểm soát chất lượng, ngày kiểm soát:{zkrq}, loại kiểm soát:{zklx}, văn bản hồ sơ:{hzwd}, nội dung phản hồi:{fknr}, mức độ vấn đề:{wtdj}, vui lòng xử lý kịp thời, thời hạn xử lý:{qxclsj}';
  return callManage(
    '/api/MsgQueue/NewNotice',
    {
      SendFrom: actorCode,
      NoticeGroupId: groupId,
      GroupYwlx: 0,
      NoticeRange: 2,
      Title: 'Bạn có tin nhắn kiểm soát chất lượng văn bản hồ sơ mới cần tiếp nhận',
      Content: content,
      ContentData: JSON.stringify(sendvo),
      CreatorCode: actorCode,
      Recipient: zyysgh,
    },
    NoticeIdsSchema,
    organizeId,
    MRQC_APP_ID,
  );
}

/** HisDoctorEntity — api/lis/HisDoctorQuery (selector bác sĩ). */
export const HisDoctorSchema = rejectSecretFields(
  z
  .object({
    RYDM: nullableStr,
    RYXM: nullableStr,
    RYGW: nullableStr,
    RYDM_HIS: nullableStr,
    RYLXDH: nullableStr,
    RYKSJS: nullableStr,
    RYZC: nullableStr,
  })
  .passthrough()
);
export type HisDoctor = z.infer<typeof HisDoctorSchema>;

/** Danh sách bác sĩ (không tham số, không lọc tổ chức — đúng gốc Manage). */
export async function getHisDoctors(organizeId: string): Promise<HisDoctor[]> {
  const data = await callManage('/api/lis/HisDoctorQuery', '', typedRows(HisDoctorSchema), organizeId);
  return stripPayload(data);
}
