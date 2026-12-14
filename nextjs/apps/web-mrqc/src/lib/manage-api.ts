import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp } from './user-token';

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
  _manageClient ??= new ApiClient({ baseUrl: manageApiUrl(), timeoutMs: 15000, maxRetries: 1 });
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
// Schemas — khớp đúng field response thật đã probe (raw JSON /tmp/dot60-probe/).
// Mọi field đều nullable/optional theo đúng dữ liệu trả về; KHÔNG đổi tên,
// KHÔNG dịch giá trị dữ liệu (tên thuốc/chẩn đoán tiếng Trung, Yzlb mojibake
// "Dài h?n" giữ nguyên như API trả).
// ---------------------------------------------------------------------------

const nullableStr = z.string().nullable().optional();
const nullableNum = z.number().nullable().optional();
const nullableStrNum = z.union([z.string(), z.number()]).nullable().optional();

/** #1 — DS bệnh nhân trung tâm (ep1-patinfo.json, 1 dòng demo). */
export const CenterPatientSchema = z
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
  .passthrough();
export type CenterPatient = z.infer<typeof CenterPatientSchema>;

/** #2 — Chẩn đoán (ep2-diaglist.json, 1 dòng demo). */
export const CenterDiagSchema = z
  .object({
    Zyh: nullableStr,
    ZdOrder: nullableStrNum,
    ZdType: nullableStrNum,
    Zddm: nullableStr,
    Zdmc: nullableStr,
    Zdrq: nullableStr,
    Zdys: nullableStr,
  })
  .passthrough();
export type CenterDiag = z.infer<typeof CenterDiagSchema>;

/** #3 — Cây bệnh án (ep3-blwstree.json, 7 node: 6 gốc + 1 văn bản). */
export const CenterBlwsNodeSchema = z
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
  .passthrough();
export type CenterBlwsNode = z.infer<typeof CenterBlwsNodeSchema>;

/** #4 — Y lệnh (ep4-advice.json, 4 dòng demo, yzlx=cq). */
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

/** #7 — Cây loại mẫu bệnh án (ep7-bllxtree.json, bllxmbRecord 6 dòng). */
export const BllxTreeRecordSchema = z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    parentId: nullableStr,
    bllx: nullableStr,
    bllxmc: nullableStr,
    isroot: nullableStrNum,
    ly: nullableStrNum,
  })
  .passthrough();
export type BllxTreeRecord = z.infer<typeof BllxTreeRecordSchema>;
export const BllxTreeDataSchema = z.object({ bllxmbRecord: z.array(BllxTreeRecordSchema) }).passthrough();

/**
 * #8 (dot-64) — Loại bệnh án (ep1-bllx.json, bllxRecord 6 dòng: bl_bllx zt=1).
 * Cùng 6 loại với cây dot-60 nhưng là bản ghi loại đầy đủ (có ParentId).
 */
export const BllxRecordSchema = z
  .object({
    Id: nullableStr,
    OrganizeId: nullableStr,
    Bllx: nullableStr,
    Bllxmc: nullableStr,
    ParentId: nullableStr,
    IsRoot: nullableStrNum,
  })
  .passthrough();
export type BllxRecord = z.infer<typeof BllxRecordSchema>;
export const BllxDataSchema = z.object({ bllxRecord: z.array(BllxRecordSchema) }).passthrough();

/**
 * #9 (dot-64) — Mẫu bệnh án (ep2-blmb.json, blmbRecord 14 dòng: bl_mblb zt=1).
 * Mblj là đường dẫn template gốc (còn tiếng Trung, vd \\File\\Template\\住院文书\\...),
 * hiển thị đúng như API trả, không dịch, không suy ra file thật.
 */
export const BlmbRecordSchema = z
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
  .passthrough();
export type BlmbRecord = z.infer<typeof BlmbRecordSchema>;
export const BlmbDataSchema = z.object({ blmbRecord: z.array(BlmbRecordSchema) }).passthrough();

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
  return callManage('/api/MedicalBl/MedicalCenterPatInfo', q, z.array(CenterPatientSchema), organizeId);
}

export async function getCenterDiaglist(zyh: string, organizeId: string): Promise<CenterDiag[]> {
  return callManage('/api/MedicalBl/MedicalCenterDiaglist', { zyh }, z.array(CenterDiagSchema), organizeId);
}

export async function getCenterBlwsTree(zyh: string, organizeId: string): Promise<CenterBlwsNode[]> {
  return callManage('/api/MedicalBl/MedicalCenterBlwsTree', { zyh }, z.array(CenterBlwsNodeSchema), organizeId);
}

export async function getDoctorAdviceRecord(
  zyh: string,
  yzlx: string,
  organizeId: string,
): Promise<DoctorAdvice[]> {
  return callManage(
    '/api/MedicalDoctorsAdvice/GetDoctorAdviceRecore',
    { zyh, yzlx },
    z.array(DoctorAdviceSchema),
    organizeId,
  );
}

export async function getBllxTreeRecord(organizeId: string): Promise<BllxTreeRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalbllxTreeRecord', '', BllxTreeDataSchema, organizeId);
  return data.bllxmbRecord;
}

/**
 * dot-64 #8 — Loại bệnh án. Route thật là `MedicalbllxRecord` (method vendor
 * `MedicalbllxRecordAsync`); Data="" vì MedicalTypeItemRequest là class rỗng
 * (đúng mẫu SysItemController đã dùng cho cây dot-60).
 */
export async function getBllxRecord(organizeId: string): Promise<BllxRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalbllxRecord', '', BllxDataSchema, organizeId);
  return data.bllxRecord;
}

/**
 * dot-64 #9 — Mẫu bệnh án. Route thật là `MedicalblmbRecord` (method vendor
 * `MedicalblmbRecordgAsync` — tên method có hậu tố "g", route thì không).
 * Data="" vì MedicalTypeItemRequest là class rỗng.
 */
export async function getBlmbRecord(organizeId: string): Promise<BlmbRecord[]> {
  const data = await callManage('/api/MedicalBl/MedicalblmbRecord', '', BlmbDataSchema, organizeId);
  return data.blmbRecord;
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

/** Record đầu vào engine DRG — khớp đúng field payload đã probe. */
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
 * (90-group-real.json / 90-group-example.json). `record` luôn null ở probe.
 */
export const DrgGroupResultSchema = z
  .object({
    Index: z.string(),
    status: z.string(),
    messages: z.array(z.string()),
    mdc: z.string(),
    adrg: z.string(),
    drg: z.string(),
    record: z.unknown().nullable(),
  })
  .passthrough();
export type DrgGroupResult = z.infer<typeof DrgGroupResultSchema>;

const DrgGroupListSchema = z.array(DrgGroupResultSchema);

/** Nhóm DRG 1 hồ sơ: POST api/DRGGrouper/DrgGroupByMedRecord. */
export async function groupByMedRecord(record: DrgMedRecord, organizeId: string): Promise<DrgGroupResult> {
  return callManage('/api/DRGGrouper/DrgGroupByMedRecord', record, DrgGroupResultSchema, organizeId);
}

/** Nhóm DRG hàng loạt: POST api/DRGGrouper/DrgGroupByMedRecordList. */
export async function groupByMedRecordList(
  records: DrgMedRecord[],
  organizeId: string,
): Promise<DrgGroupResult[]> {
  return callManage(
    '/api/DRGGrouper/DrgGroupByMedRecordList',
    { medicalList: records, medicalArr: [], version: 'chs_drg_11' },
    DrgGroupListSchema,
    organizeId,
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
export const MsgNoticeQueueSchema = z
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
    z.array(MsgNoticeQueueSchema).nullable(),
    organizeId,
  );
  return data ?? [];
}

/**
 * Tin đã gửi chưa đọc: POST api/NoticeJob/NoticeUnReadProc (NoticeStu=Send=1,
 * quá 1 giờ theo LastModifyTime). Data="" vì Request<string>. Vendor trả
 * Data=[] khi 0 tin — chuẩn hóa null về [] cho đồng nhất với WaitProc.
 */
export async function getNoticeUnReadProc(organizeId: string): Promise<MsgNoticeQueue[]> {
  const data = await callManage(
    '/api/NoticeJob/NoticeUnReadProc',
    '',
    z.array(MsgNoticeQueueSchema).nullable(),
    organizeId,
  );
  return data ?? [];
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

export const NoticeGroupSchema = z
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
  .passthrough();
export type NoticeGroup = z.infer<typeof NoticeGroupSchema>;

/** Nhóm thông báo: POST api/MsgQueue/GetNoticeGroup, Data={} như probe. */
export async function getNoticeGroups(organizeId: string): Promise<NoticeGroup[]> {
  const data = await callManage(
    '/api/MsgQueue/GetNoticeGroup',
    {},
    z.array(NoticeGroupSchema).nullable(),
    organizeId,
  );
  return data ?? [];
}
