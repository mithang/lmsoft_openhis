import { createHash } from 'node:crypto';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import { sanitizeEmrValue } from './emr-sanitize';
import { emrApiUrl, svcNextjsAccount, svcNextjsPassword } from './env';
import { hljlSubmitPayload, templateDutyListJson } from './emr-ui-helpers';
import { isSrlSclData, type SrlSclData } from './srl-scl-payload';
import { isSysConfigRows, type SysConfigRow } from './sys-config-payload';
import {
  isPatientInsuranceFeeData, type PatientInsuranceFeeData,
} from './patient-insurance-fee-payload';
import { isPatientFeeData, type PatientFeeData } from './patient-fee-payload';

/**
 * Client BFF gọi EMR.API 5335 — dot-145 (parity web .NET EMR).
 * Contract: ~/workspace/goals/.../hidden_files/dot-145-contract.md
 *
 * Xác thực theo mẫu MRQC.API (web-mrqc src/lib/mrqc-api.ts, dot-143):
 * `Auth/GetToken` bằng tài khoản dịch vụ `svc-nextjs` (credential chỉ qua env
 * `SVC_NEXTJS_*`, BFF tự MD5 lúc gọi), TokenType='EMR'. Khác MRQC: token EMR
 * TTL CỐ ĐỊNH 2 giờ (không trượt) nên cache cố định 100 phút kể từ lúc xin,
 * KHÔNG gia hạn khi dùng; envelope thêm `AppId`.
 *
 * Mỗi request POST `api/Emr/<Name>` bọc envelope RequestBase
 * `{AppId, OrganizeId, Token, TokenType, Timestamp, ...}` kèm identity người
 * dùng thật (userCode/rygh/userName/deptCode/deptName/staffId) do BFF truyền
 * từ phiên đã kiểm chứng — client không tự khai identity/organizeId được
 * (payload không ghi đè được envelope/identity, xem buildEmrEnvelope).
 * Giới hạn đã ghi trong contract: backend tin identity do BFF truyền kèm
 * svc token, nên BFF là biên tin cậy duy nhất cho danh tính người dùng.
 *
 * Envelope trả `{code:10000,msg,data}` do ApiClient unwrap; list phân trang
 * trả `{rows,total,page,records}`.
 */

export const EMR_TOKEN_TYPE = 'EMR';
export const EMR_APP_ID = 'His.NextJS';
/** Cache token cố định 100 phút (TTL backend cố định 2h, không trượt). */
export const EMR_TOKEN_CACHE_MS = 100 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;

/** Identity người dùng thật BFF truyền từ session đã kiểm chứng. */
export interface EmrIdentity {
  userCode: string;
  rygh: string;
  userName: string;
  deptCode: string;
  deptName: string;
  staffId: string;
}

/** Rút identity từ OperatorModel của session; thiếu trường thì để rỗng, không bịa. */
export function identityFromOperator(operator: OperatorModel): EmrIdentity {
  const extra = operator as Record<string, unknown>;
  // dot-459: trim để mã người dùng toàn khoảng trắng không lọt guard ghi
  // (CreatorCode backend suy từ userCode ?? rygh, cả hai trống → rỗng).
  // dot-2050: identity object/bool/không hữu hạn -> '' thay
  // '[object Object]'; chuỗi/số hữu hạn + trim như cũ (dot-459).
  const str = (v: unknown) =>
    (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '').trim();
  return {
    userCode: str(operator.userCode),
    rygh: str(operator.rygh),
    userName: str(operator.userName),
    deptCode: str(operator.departmentCode ?? extra.deptCode),
    deptName: str(extra.departmentName ?? extra.deptName),
    staffId: str(operator.staffId),
  };
}

/**
 * dot-459: identity có mã người dùng để backend suy CreatorCode không
 * (UserCode(req) = userCode ?? rygh, trim, cả hai trống → '').
 * Thiếu cả hai thì BFF phải chặn ghi, không bịa user.
 */
export function hasEmrIdentityCode(identity: EmrIdentity): boolean {
  return identity.userCode.trim() !== '' || identity.rygh.trim() !== '';
}

/** Timestamp EMR.API: ISO local "yyyy-MM-ddTHH:mm:ss" (mẫu MRQC/CIS.API). */
export function formatEmrTimestamp(d = new Date()): string {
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

/**
 * Envelope request: payload nghiệp vụ (đã sanitize đệ quy identity/envelope
 * mọi biến thể hoa-thường — dot-521: khóa USERCODE/organizeid/token/appid
 * không được sống sót cạnh khóa canonical vì backend .NET binding không phân
 * biệt hoa-thường) trước, envelope + identity canonical sau để payload (dù
 * lọt qua BFF) không ghi đè được Token/AppId/identity/OrganizeId.
 */
export function buildEmrEnvelope(
  payload: Record<string, unknown>,
  token: string,
  identity: EmrIdentity,
  organizeId: string,
  now = new Date(),
): Record<string, unknown> {
  return {
    ...sanitizeEmrValue(payload),
    AppId: EMR_APP_ID,
    OrganizeId: organizeId,
    Token: token,
    TokenType: EMR_TOKEN_TYPE,
    Timestamp: formatEmrTimestamp(now),
    userCode: identity.userCode,
    rygh: identity.rygh,
    userName: identity.userName,
    deptCode: identity.deptCode,
    deptName: identity.deptName,
    staffId: identity.staffId,
  };
}

/** Dòng dữ liệu domain gốc — giữ nguyên trường API trả, UI hiển thị nguyên văn. */
export const EmrRowSchema = z.record(z.string(), z.unknown());
export type EmrRow = z.infer<typeof EmrRowSchema>;

/**
 * List phân trang {rows,total,page,records} — dot-2220 fail-closed
 * (đảo lọc lặng/nâng tổng dot-2076/2108/2114, residual rowsOf
 * đa-shape). Spec .NET trực tiếp EMR.API EmrController:
 * - Mọi endpoint paged() (GetMyPatients/GetZbqPatients/
 *   GetYcqPatients/GetPatList/GetAdvice/GetNursingGrid/GetHljlData/
 *   GetElementDetail/GetBlctglDiag/GetBlysGrid/GetOutpatientList/
 *   GetHomePageList) đều `resp.data = Paged(rows, pagination)` =
 *   {rows,total,page,records} — KHÔNG bao giờ mảng thuần, nên bỏ
 *   nhánh union mảng + total/page/records bịa theo độ dài mảng.
 * - Pagination.cs: ctor rows=15/page=1/records=0; Page() chỉ ghi
 *   page/rows khi >0; domain chỉ gán records=int (QueryWithPage/
 *   FindList(pagination) ToPageList ref total, controller
 *   Nursing/Hljl/BlysGrid gán count) — total là getter int>=0
 *   (records<=0 -> 0, còn lại ceil(records/rows), rows không bao
 *   giờ null trên đường này). total/page/records lệch int an toàn
 *   là payload lệch spec, không lùi fallback/nâng Math.max nữa.
 *   Không chốt chéo records>=rows.length/total>=1: service không
 *   qua QueryWithPage có thể để records=0/total=0 cạnh dòng thật.
 * - rows là List/IList<entity|VO> (domain FindList=SqlSugar
 *   ToList, IQueryable.ToList, Skip/Take.ToList) — phần tử luôn
 *   object, rỗng thật []; dòng null/số/chuỗi/mảng/bool là lệch
 *   spec, ném lỗi để BFF trả 502 thay danh sách thiếu dòng giả.
 */
const pageCount = z
  .number()
  .int()
  .min(0)
  .refine((v) => Number.isSafeInteger(v), 'Số phân trang không đúng định dạng');
const pageNumber = z
  .number()
  .int()
  .min(1)
  .refine((v) => Number.isSafeInteger(v), 'Số trang không đúng định dạng');

const pagedRows = z.array(EmrRowSchema);

export const EmrPagedSchema = z
  .object({
    rows: pagedRows,
    total: pageCount,
    page: pageNumber,
    records: pageCount,
  })
  .passthrough();
export type EmrPaged = z.infer<typeof EmrPagedSchema>;

// dot-2220: rows() cùng invariant List/IList<entity|VO> như trên
// (GetRecordTree/GetOutRecordTree/GetLisData/GetPacsData/
// GetNursingPatTree/GetElementTree/GetBlTable/GetBlysList/
// GetBlysmx/GetTableColumnList/GetRulesBllxTree/GetRulesList/
// GetRuleItem/GetBlctglTree/GetBlysTree/GetTemplateDuty/
// GetStaffList/GetPrintCqyz/GetPrintLsyz/GetPrintHljl — ToList/
// FindList/List<object> cây anonymous, rỗng thật [] kể cả
// GetTableColumnList bảng ngoài cấu hình List<object>()).
// Dòng rác fail-closed thay lọc lặng dot-2114.
export const EmrRowsSchema = pagedRows;

/**
 * dot-2267: tách schema nội dung theo endpoint, fail-closed (đảo
 * EmrContentSchema dùng chung dot-2076: html rác -> '' giả, meta/
 * template nullable+optional cho null/thiếu lọt ok:true). Spec .NET
 * trực tiếp EMR.API EmrController.cs:
 * - GetRecordContent (520, resp.data 528-532) luôn {html, meta}:
 *   html=ReadRecordHtml (503-516, thiếu tệp ném FailedException,
 *   còn lại File.ReadAllText — chuỗi, '' là tệp rỗng thật);
 *   meta=MetaOf (457-486) luôn anonymous object, rel không null vì
 *   RequireRelation (446-455) ném khi không tìm thấy.
 * - GetTemplateContent (538, resp.data 571-576) luôn
 *   {html, template, pat}: html=File.ReadAllText (573, chuỗi);
 *   template=mb (574) entity bl_mblb, mb null đã ném ở 546-547;
 *   pat (564-570) null hợp lệ khi zyh trống, còn lại BasyVO/
 *   blzybrjbxxVO object hoặc null từ service.
 * - Serialize mặc định JsonConvert.SerializeObject
 *   (ApiControllerBase.cs:166, không IgnoreNull) nên mọi khóa trên
 *   luôn có mặt; thiếu khóa/null ở html/meta/template là lệch spec,
 *   ném lỗi để BFF trả 502 thay văn bản rỗng giả (client nạp '' vào
 *   trình soạn có nguy cơ ghi đè). dot-2269 siết field-level meta
 *   (EmrRecordMetaSchema dưới); dot-2270 siết field-level template
 *   (EmrTemplateSchema dưới, entity bl_mblb đã rà từng field).
 */

/**
 * dot-2269: field-level meta (residual dot-2267, meta {} còn qua).
 * Spec .NET trực tiếp: MetaOf (EmrController.cs:457-486) là
 * anonymous object tập khóa CỐ ĐỊNH 22 khóa, serialize mặc định
 * JsonConvert.SerializeObject (ApiControllerBase.cs:166, không
 * IgnoreNull, không ContractResolver — converter ngày chỉ cho
 * deserialize, ViDateTimeJsonConverter.cs:25-31) nên mọi khóa
 * luôn có mặt, thiếu khóa là lệch spec. Kiểu theo
 * ZymeddocsrelationEntity.cs + medicalRecordVO.cs:21/28/29:
 * - id string khóa chính (IsPrimaryKey), blid=rel.blId khớp
 *   RequireRelation (446-455: Require(blid) IsNullOrWhiteSpace
 *   ném, FindEntity blId==blid) nên chuỗi không rỗng;
 *   createTime DateTime không nullable -> chuỗi ISO luôn.
 * - blzt/isParent/isLock int? -> số nguyên hoặc null;
 *   blrq/lastModifyTime DateTime? -> chuỗi hoặc null.
 * - còn lại string (zyh/blmc/blbt/bllx/mbId/ysgh/ysxm/parentId/
 *   planStu/doctype/creatorCode/lastModifierCode/blxtmc_yj/
 *   lockUserCode) nullable: null rỗng thật giữ nguyên, sai kiểu
 *   (số/object/mảng/bool) là lệch spec, fail-closed thay
 *   DetailList hiện meta rỗng/rác giả. Khóa thừa passthrough.
 */
const metaStr = z.string().nullable();
const metaInt = z.number().int().nullable();
export const EmrRecordMetaSchema = z
  .object({
    id: z.string(),
    blid: z.string().min(1),
    zyh: metaStr,
    blmc: metaStr,
    blbt: metaStr,
    bllx: metaStr,
    mbId: metaStr,
    blzt: metaInt,
    blrq: metaStr,
    ysgh: metaStr,
    ysxm: metaStr,
    parentId: metaStr,
    isParent: metaInt,
    planStu: metaStr,
    doctype: metaStr,
    creatorCode: metaStr,
    createTime: z.string(),
    lastModifierCode: metaStr,
    lastModifyTime: metaStr,
    blxtmc_yj: metaStr,
    isLock: metaInt,
    lockUserCode: metaStr,
  })
  .passthrough();
export type EmrRecordMeta = z.infer<typeof EmrRecordMetaSchema>;

export const EmrRecordContentSchema = z
  .object({ html: z.string(), meta: EmrRecordMetaSchema })
  .passthrough();
export type EmrRecordContent = z.infer<typeof EmrRecordContentSchema>;

/**
 * dot-2270: field-level template (residual dot-2267/2269, template
 * {} còn qua). Spec .NET trực tiếp: GetTemplateContent
 * (EmrController.cs:538, resp.data 571-576 template=mb) trả nguyên
 * entity BlmblbEntity ([SugarTable("bl_mblb")], 25 property, không
 * [Required]/[JsonIgnore]/kế thừa — BlmblbEntity.cs:11-130),
 * serialize mặc định JsonConvert.SerializeObject
 * (ApiControllerBase.cs:166, không IgnoreNull/ContractResolver)
 * nên mọi khóa luôn có mặt đúng tên property, thiếu khóa là lệch
 * spec. Kiểu theo entity:
 * - Id (18-19, PK string) khớp FindEntity Id==req.mbbh
 *   (544-545) mà Require(mbbh) (543, IsNullOrWhiteSpace ném
 *   253-257) nên chuỗi không rỗng; OrganizeId (24) khớp
 *   ==Org(req) (187-192, trim + không rỗng) hoặc =="*" (545);
 *   zt (103) khớp =="1" (545) — cả ba min(1), KHÔNG chốt literal
 *   zt/OrganizeId vì so sánh SQL bỏ qua khoảng trắng cuối.
 * - CreateTime (83) DateTime không nullable -> chuỗi ISO luôn;
 *   LastModifyTime (93) DateTime? -> chuỗi hoặc null.
 * - mbqx (29)/Isempty (73)/LoadWay (129) int? -> số nguyên|null.
 * - string còn lại (mbbm/mbmc/bllxId/bllxmc/ksbm/ysgh/mblj/py/
 *   Memo/CreatorCode/LastModifierCode/bllx/IsYB/Ybbm/mzbz/
 *   EnableDataLoad/DataSource) nullable, không [Required] chứng
 *   minh non-empty: null/'' rỗng thật giữ nguyên (mblj rỗng còn
 *   là nhánh fallback newFile.html 552-562, bllx null/rỗng đi
 *   nhánh GetBlZybrjbxx 567-570). Sai kiểu fail-closed thay
 *   template rỗng/rác giả lọt ok:true. Khóa thừa passthrough.
 */
export const EmrTemplateSchema = z
  .object({
    Id: z.string().min(1),
    OrganizeId: z.string().min(1),
    mbqx: metaInt,
    mbbm: metaStr,
    mbmc: metaStr,
    bllxId: metaStr,
    bllxmc: metaStr,
    ksbm: metaStr,
    ysgh: metaStr,
    mblj: metaStr,
    py: metaStr,
    Isempty: metaInt,
    Memo: metaStr,
    CreateTime: z.string(),
    CreatorCode: metaStr,
    LastModifyTime: metaStr,
    LastModifierCode: metaStr,
    zt: z.string().min(1),
    bllx: metaStr,
    IsYB: metaStr,
    Ybbm: metaStr,
    mzbz: metaStr,
    EnableDataLoad: metaStr,
    DataSource: metaStr,
    LoadWay: metaInt,
  })
  .passthrough();
export type EmrTemplate = z.infer<typeof EmrTemplateSchema>;

export const EmrTemplateContentSchema = z
  .object({ html: z.string(), template: EmrTemplateSchema, pat: EmrRowSchema.nullable() })
  .passthrough();
export type EmrTemplateContent = z.infer<typeof EmrTemplateContentSchema>;
// MergeRecords (EmrController.cs:841-856) resp.data={html:
// string.Join} — luôn chuỗi ('' không thể vì blids rỗng đã ném
// 848-849, mỗi part ReadRecordHtml), không meta/template.
export const EmrMergeContentSchema = z.object({ html: z.string() }).passthrough();
export type EmrMergeContent = z.infer<typeof EmrMergeContentSchema>;

/**
 * dot-2204: GetSrlScl data luôn {srl:[...],scl:[...]} (EMR.API dựng
 * object từ 2 IList entity) — schema riêng fail-closed thay
 * EmrRowSchema.nullable() cũ cho null/{}/nhánh rác lọt thành ok:true
 * rồi client nuốt thành "0 đoạn" giả. Rỗng thật [] giữ nguyên.
 */
export const EmrSrlSclSchema = z.custom<SrlSclData>(isSrlSclData, {
  message: 'Dữ liệu lượng vào/ra trả về không đúng định dạng',
});

/**
 * dot-2206: SysConfigList data luôn List<SysConfigEntity> (ToList,
 * rỗng thật []) — schema riêng fail-closed thay rows()/pagedRows cũ
 * lọc lặng dòng rác rồi client `data ?? []` nuốt thành 0 dòng giả.
 */
export const EmrSysConfigSchema = z.custom<SysConfigRow[]>(isSysConfigRows, {
  message: 'Dữ liệu cấu hình hệ thống trả về không đúng định dạng',
});

/**
 * dot-2209: GetPatientInsuranceFee data luôn PatInsuranceFeeDto với
 * settlements List<PatSettlementDto> (khởi tạo rỗng + ToList gán lại,
 * rỗng thật []) — schema riêng fail-closed thay row() cũ cho
 * null/{} lọt thành ok:true rồi client nuốt settlements lạ thành
 * "chưa có lần quyết toán nào" giả.
 */
export const EmrPatientInsuranceFeeSchema =
  z.custom<PatientInsuranceFeeData>(isPatientInsuranceFeeData, {
    message: 'Dữ liệu phí BHYT/quyết toán trả về không đúng định dạng',
  });

/**
 * dot-2211: GetPatientFeeDetail data luôn {zyh, source, fee} với
 * fee đủ 30 khoản decimal? của BasyVO (toàn null = rỗng thật) —
 * schema riêng fail-closed thay row() cũ cho null/{} lọt thành
 * ok:true rồi client `fee ?? null` nuốt thành "chưa có dữ liệu
 * phí (rỗng thật)" giả.
 */
export const EmrPatientFeeSchema = z.custom<PatientFeeData>(isPatientFeeData, {
  message: 'Dữ liệu phí bệnh nhân trả về không đúng định dạng',
});

/**
 * dot-2268: rà spec .NET trực tiếp 6 endpoint còn dùng row()
 * nullable chung, tách schema theo endpoint (bỏ row() hẳn):
 * - GetNursingForm (EmrController.Clinical.cs:117-133): FindEntity
 *   null -> throw FailedException, SUCCESS luôn entity object.
 * - GetMainRecord (Clinical.cs:281-292, Next chỉ gửi zyh):
 *   GetMainRecordbybrjbxx (MRHomePageDmnService.cs:158-300) không
 *   thấy bệnh nhân -> throw (292), còn lại BasyVO object; null
 *   SUCCESS không phải rỗng thiết kế (chỉ còn qua usp_getbrxx
 *   FirstOrDefault 154 trả 0 dòng dù mr_basy có dòng — bất nhất
 *   dữ liệu, fail-closed tường minh thay "chưa có trang bìa" giả).
 * - GetSettlement (Clinical.cs:334-340): SettlementQuery
 *   (MRHomePageDmnService.cs:1466-1482) IList<PatZDListVO>
 *   FindList=ToList (EmrServiceBase.cs:24-33) — MẢNG, rỗng thật
 *   [] khi chưa quyết toán; row() record cũ làm mảng thật fail
 *   zod thành 502 luôn, nay đúng shape mảng như rows().
 * - GetBasyReportData (Clinical.cs:408-423): resp.data luôn
 *   anonymous {main,diag,op,fee}; main nullable vì controller tự
 *   guard main!=null (415), diag/op IList FindList
 *   (MRHomePageDmnService.cs:409/429, rỗng thật []), fee
 *   GetMainRecordZyFee FirstOrDefault (302-314) null khi chưa
 *   quyết toán jszt=1. Serialize mặc định ApiControllerBase.cs:166
 *   (không IgnoreNull) nên thiếu khóa là lệch spec.
 * - GetOutpatientPat (EmrController.Admin.cs:529-535) +
 *   GetInpatInfo (Clinical.cs:617-623): service FirstOrDefault
 *   (OutpatientDmnService.cs:79-101, CommonDmnService.cs:762-779),
 *   không throw khi không thấy — null là rỗng thật hợp lệ, GIỮ
 *   nullable và khóa bằng test dot2268.
 * Không siết field-level trong object (chưa có [Required] chứng
 * minh); {} vẫn qua ở các schema object.
 */
export const EmrNursingFormSchema = EmrRowSchema;
export const EmrOutpatientPatSchema = EmrRowSchema.nullable();
export const EmrMainRecordSchema = EmrRowSchema;
export const EmrSettlementSchema = EmrRowsSchema;
export const EmrBasyReportSchema = z
  .object({
    main: EmrRowSchema.nullable(),
    diag: pagedRows,
    op: pagedRows,
    fee: EmrRowSchema.nullable(),
  })
  .passthrough();
export type EmrBasyReport = z.infer<typeof EmrBasyReportSchema>;
export const EmrInpatInfoSchema = EmrRowSchema.nullable();

/** Kết quả ghi: bool/chuỗi/object (vd CreateRecord → {blid}) — chuẩn hóa {result}. */
export const EmrAckSchema = z
  .union([z.boolean(), z.string(), z.number(), EmrRowSchema, z.null()])
  .transform((result) => ({ result }));
export type EmrAck = z.infer<typeof EmrAckSchema>;

const GetTokenDataSchema = z.object({ token: z.string().min(1) }).passthrough();

let _client: ApiClient | null = null;
function client(): ApiClient {
  _client ??= new ApiClient({ baseUrl: emrApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _client;
}

/**
 * Cache token + promise GetToken đang bay, lưu trên globalThis (dot-145 fix
 * verifier): Next bundle mỗi route một instance module riêng nên biến module
 * không dùng chung giữa các BFF route — mỗi route tự GetToken sẽ ghi đè token
 * đơn theo user của route khác → "Token không hợp lệ hoặc đã hết hạn".
 * globalThis đảm bảo 1 cache + 1 GetToken in-flight cho toàn process.
 */
interface EmrTokenStore {
  cached: { token: string; expiresAtMs: number } | null;
  inFlight: Promise<string> | null;
}
const tokenStore: EmrTokenStore = (() => {
  const g = globalThis as Record<symbol, EmrTokenStore | undefined>;
  const key = Symbol.for('his-next.emr-token-store');
  g[key] ??= { cached: null, inFlight: null };
  return g[key];
})();

/** Token còn dùng được không (cache cố định, không gia hạn khi dùng). */
export function emrTokenCacheValid(nowMs: number, expiresAtMs: number): boolean {
  return expiresAtMs - nowMs > TOKEN_REFRESH_BEFORE_MS;
}

/** Lỗi backend báo token không hợp lệ/hết hạn (để xin token mới + retry 1 lần). */
export function isEmrTokenInvalidError(e: unknown): boolean {
  // dot-2057: throw non-Error (object/mảng/bool) không qua String(e)
  // khớp giả token-invalid rồi retry; chỉ message/chuỗi thật.
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired)/i.test(msg);
}

/** GUID token EMR.API qua tài khoản dịch vụ; xin lại khi cache 100 phút sắp hết. */
export async function getEmrToken(): Promise<string> {
  if (tokenStore.cached && emrTokenCacheValid(Date.now(), tokenStore.cached.expiresAtMs)) {
    return tokenStore.cached.token;
  }
  tokenStore.inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const res = await client().post(
      '/api/Auth/GetToken',
      {
        AppId: EMR_APP_ID,
        Account: svcNextjsAccount(),
        Password: passwordMd5,
        TokenType: EMR_TOKEN_TYPE,
        Timestamp: formatEmrTimestamp(),
      },
      GetTokenDataSchema,
    );
    tokenStore.cached = { token: res.token, expiresAtMs: Date.now() + EMR_TOKEN_CACHE_MS };
    return res.token;
  })().finally(() => {
    tokenStore.inFlight = null;
  });
  return tokenStore.inFlight;
}

/** Bỏ cache token (chỉ khi vẫn là token vừa bị backend từ chối). */
function invalidateEmrToken(token: string): void {
  if (tokenStore.cached?.token === token) tokenStore.cached = null;
}

/** Ngữ cảnh gọi: identity + organizeId từ session (BFF dựng, client không khai). */
export interface EmrCallContext {
  identity: EmrIdentity;
  organizeId: string;
}

async function callEmr<T>(
  name: string,
  payload: Record<string, unknown>,
  ctx: EmrCallContext,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T> {
  // dot-162: name thường = action Emr/*; name bắt đầu '/' = path đầy đủ
  // (vd /api/Default/SysConfigList) — cùng envelope/token EMR.API.
  const path = name.startsWith('/') ? name : `/api/Emr/${name}`;
  const token = await getEmrToken();
  try {
    return await client().post(path, buildEmrEnvelope(payload, token, ctx.identity, ctx.organizeId), schema);
  } catch (e) {
    // Token bị vô hiệu (vd GetToken khác ghi đè): request chưa được backend
    // thực thi nên xin token mới và retry đúng 1 lần là an toàn cả với ghi.
    if (!isEmrTokenInvalidError(e)) throw e;
    invalidateEmrToken(token);
    const fresh = await getEmrToken();
    return client().post(path, buildEmrEnvelope(payload, fresh, ctx.identity, ctx.organizeId), schema);
  }
}

const paged = (name: string, payload: Record<string, unknown>, ctx: EmrCallContext) =>
  callEmr(name, payload, ctx, EmrPagedSchema);
const rows = (name: string, payload: Record<string, unknown>, ctx: EmrCallContext) =>
  callEmr(name, payload, ctx, EmrRowsSchema);
const ack = (name: string, payload: Record<string, unknown>, ctx: EmrCallContext) =>
  callEmr(name, payload, ctx, EmrAckSchema);

/* ---------------- Đọc: bệnh nhân / văn bản ---------------- */

export interface MyPatientsQuery { ksrq?: string; jsrq?: string; zyh?: string; page?: number; rows?: number }
export const getMyPatients = (q: MyPatientsQuery, ctx: EmrCallContext) => paged('GetMyPatients', { ...q }, ctx);

export interface ZbqPatientsQuery { bqcode?: string; cw?: string; page?: number; rows?: number }
export const getZbqPatients = (q: ZbqPatientsQuery, ctx: EmrCallContext) => paged('GetZbqPatients', { ...q }, ctx);

export interface YcqPatientsQuery { cqksrq?: string; cqjsrq?: string; zyh?: string; page?: number; rows?: number }
export const getYcqPatients = (q: YcqPatientsQuery, ctx: EmrCallContext) => paged('GetYcqPatients', { ...q }, ctx);

export interface PatListQuery {
  keyword?: string; zyh?: string; cyts?: string; blzt?: string; type?: string; bq?: string;
  page?: number; rows?: number;
}
export const getPatList = (q: PatListQuery, ctx: EmrCallContext) => paged('GetPatList', { ...q }, ctx);

export const getRecordTree = (zyh: string, ctx: EmrCallContext) => rows('GetRecordTree', { zyh }, ctx);
export const getOutRecordTree = (mzh: string, ctx: EmrCallContext) => rows('GetOutRecordTree', { mzh }, ctx);
// dot-2267: GetRecordMeta resp.data=MetaOf(...) luôn object
// (EmrController.cs:489-497 + RequireRelation ném khi thiếu rel)
// — không qua row() nullable nữa; null là lệch spec.
// dot-2269: siết field-level 22 khóa cố định MetaOf.
export const getRecordMeta = (blid: string, bllx: string, zyh: string | undefined, ctx: EmrCallContext) =>
  callEmr('GetRecordMeta', { blid, bllx, zyh }, ctx, EmrRecordMetaSchema);
/** Đọc file gốc dùng chung, KHÔNG side-effect khóa/backup như web gốc (contract). */
export const getRecordContent = (blid: string, bllx: string, zyh: string, ctx: EmrCallContext) =>
  callEmr('GetRecordContent', { blid, bllx, zyh }, ctx, EmrRecordContentSchema);
export const getTemplateContent = (mbbh: string, zyh: string, ctx: EmrCallContext) =>
  callEmr('GetTemplateContent', { mbbh, zyh }, ctx, EmrTemplateContentSchema);

export interface LisPacsQuery { zymzh: string; type?: string; ztmc?: string; kssj?: string; jssj?: string }
export const getLisData = (q: LisPacsQuery, ctx: EmrCallContext) => rows('GetLisData', { ...q }, ctx);
export const getPacsData = (q: LisPacsQuery, ctx: EmrCallContext) => rows('GetPacsData', { ...q }, ctx);

export interface AdviceQuery { zyh: string; page?: number; rows?: number }
export const getAdvice = (q: AdviceQuery, ctx: EmrCallContext) => paged('GetAdvice', { ...q }, ctx);

/* ---------------- Đọc: điều dưỡng ---------------- */

export const getNursingPatTree = (zyzt: string, keyword: string, ctx: EmrCallContext) =>
  rows('GetNursingPatTree', { zyzt, keyword }, ctx);

export interface NursingGridQuery {
  hllx?: string; kssj?: string; jsrq?: string; zyh?: string; wardCode?: string;
  isShowDelete?: string; page?: number; rows?: number;
}
export const getNursingGrid = (q: NursingGridQuery, ctx: EmrCallContext) => paged('GetNursingGrid', { ...q }, ctx);
export const getNursingForm = (hllx: string, keyValue: string, ctx: EmrCallContext) =>
  callEmr('GetNursingForm', { hllx, keyValue }, ctx, EmrNursingFormSchema);
// dot-1407: GetSrlScl backend trả object {srl:[...], scl:[...]}, không
// phải mảng — parse bằng schema object, schema mảng cũ luôn fail zod.
// dot-2204: schema riêng EmrSrlSclSchema fail-closed cả 2 nhánh.
export const getSrlScl = (zyh: string, rq: string, sj: string, bllx: string, ctx: EmrCallContext) =>
  callEmr('GetSrlScl', { zyh, rq, sj, bllx }, ctx, EmrSrlSclSchema);

export interface HljlQuery { zyh?: string; blId?: string; kssj?: string; jssj?: string; page?: number; rows?: number }
export const getHljlData = (q: HljlQuery, ctx: EmrCallContext) => paged('GetHljlData', { ...q }, ctx);

/* ---------------- Đọc: cấu trúc / quy tắc / quản lý / bác sĩ ---------------- */

export const getElementTree = (ctx: EmrCallContext) => rows('GetElementTree', {}, ctx);
export const getElementDetail = (elementId: string, page: number, rowsPerPage: number, ctx: EmrCallContext) =>
  paged('GetElementDetail', { elementId, page, rows: rowsPerPage }, ctx);
export const getBlTable = (keyword: string, ctx: EmrCallContext) => rows('GetBlTable', { keyword }, ctx);
export const getBlysList = (keyword: string, ctx: EmrCallContext) => rows('GetBlysList', { keyword }, ctx);
export const getBlysmx = (keyword: string, ctx: EmrCallContext) => rows('GetBlysmx', { keyword }, ctx);
// dot-1573 TabColumnFloatingSelector gốc: cột của bảng cấu trúc đã chọn.
export const getTableColumnList = (tableName: string, keyword: string, ctx: EmrCallContext) =>
  rows('GetTableColumnList', { tableName, keyword }, ctx);

export const getRulesBllxTree = (ctx: EmrCallContext) => rows('GetRulesBllxTree', {}, ctx);
export const getRulesList = (bllx: string, ctx: EmrCallContext) => rows('GetRulesList', { bllx }, ctx);
// dot-1328: GetRuleItem trả LIST entity (ToList) — lấy phần tử đầu, không
// parse bằng schema object (zod record sẽ fail trên mảng).
export const getRuleItem = async (id: string, ctx: EmrCallContext) =>
  (await rows('GetRuleItem', { id }, ctx))[0] ?? null;

export const getBlctglTree = (parentId: string, qx: string, ctx: EmrCallContext) =>
  rows('GetBlctglTree', { parentId, qx }, ctx);
export const getBlctglDiag = (keyword: string, zdlx: string, page: number, rowsPerPage: number, ctx: EmrCallContext) =>
  paged('GetBlctglDiag', { keyword, zdlx, page, rows: rowsPerPage }, ctx);

export const getBlysTree = (yssjid: string, ctx: EmrCallContext) => rows('GetBlysTree', { yssjid }, ctx);
export const getBlysGrid = (keyword: string, page: number, rowsPerPage: number, ctx: EmrCallContext) =>
  paged('GetBlysGrid', { keyword, page, rows: rowsPerPage }, ctx);

/* ---------------- Đọc: ngoại trú / trang bìa / báo cáo / mẫu ---------------- */

export const getOutpatientList = (mjzbz: string, keyword: string, page: number, rowsPerPage: number, ctx: EmrCallContext) =>
  paged('GetOutpatientList', { mjzbz, keyword, page, rows: rowsPerPage }, ctx);
export const getOutpatientPat = (mzh: string, ctx: EmrCallContext) =>
  callEmr('GetOutpatientPat', { mzh }, ctx, EmrOutpatientPatSchema);

export interface HomePageListQuery {
  cyksrq?: string; cyjsrq?: string; bazt?: string; keyword?: string; cyts?: string;
  page?: number; rows?: number;
}
export const getHomePageList = (q: HomePageListQuery, ctx: EmrCallContext) => paged('GetHomePageList', { ...q }, ctx);
export const getMainRecord = (zyh: string, ctx: EmrCallContext) =>
  callEmr('GetMainRecord', { zyh }, ctx, EmrMainRecordSchema);
// dot-2220: GetHomeDiag/GetHomeOp backend trả
// {rows=list,page=1,records=list.Count,total=1} (EmrController.
// Clinical), không phải mảng thuần — rows() cũ parse mảng luôn
// fail zod thành 502 dù client rowsOf đã chờ {rows}. Dùng paged()
// đúng shape gốc; total=1 là tổng số trang như Pagination.total.
export const getHomeDiag = (bah: string, zyh: string, ctx: EmrCallContext) => paged('GetHomeDiag', { bah, zyh }, ctx);
export const getHomeOp = (bah: string, zyh: string, ctx: EmrCallContext) => paged('GetHomeOp', { bah, zyh }, ctx);
export const getSettlement = (zyh: string, ctx: EmrCallContext) =>
  callEmr('GetSettlement', { zyh }, ctx, EmrSettlementSchema);
/** dot-160: phí chi tiết khoản mục (GetFormJsonFee gốc) + phí BHYT/quyết toán Sett. */
export const getPatientFeeDetail = (zyh: string, ctx: EmrCallContext) =>
  callEmr('GetPatientFeeDetail', { zyh }, ctx, EmrPatientFeeSchema);
export const getPatientInsuranceFee = (zyh: string, ctx: EmrCallContext) =>
  callEmr('GetPatientInsuranceFee', { zyh }, ctx, EmrPatientInsuranceFeeSchema);

export const getTemplateDuty = (blmbId: string, ctx: EmrCallContext) => rows('GetTemplateDuty', { blmbId }, ctx);
/** Dữ liệu trang bìa+chẩn đoán+phẫu thuật để Next tự render (SSRS ngoài không có). */
export const getBasyReportData = (zyh: string, ctx: EmrCallContext) =>
  callEmr('GetBasyReportData', { zyh }, ctx, EmrBasyReportSchema);

/* ---------------- Ghi (đảo ngược được) ---------------- */

export const submitNursing = (hllx: string, entity: EmrRow, keyValue: string, ctx: EmrCallContext) =>
  ack('SubmitNursing', { hllx, entity, keyValue }, ctx);
export const deleteNursing = (hllx: string, keyValue: string, ctx: EmrCallContext) =>
  ack('DeleteNursing', { hllx, keyValue }, ctx);

// dot-1407: segments là List<string[]> [mc,ml,dw,tj|ysxz] như gốc
// SubmitSrl/SubmitScl, không phải mảng object.
export const saveSrlScl = (
  kind: 'srl' | 'scl', segments: string[][], zyh: string, rq: string, sj: string, bllx: string,
  ctx: EmrCallContext,
) => ack('SaveSrlScl', { kind, segments, zyh, rq, sj, bllx }, ctx);

export const submitElement = (entity: EmrRow, keyValue: string, ctx: EmrCallContext) =>
  ack('SubmitElement', { entity, keyValue }, ctx);
export const deleteElement = (keyValue: string, ctx: EmrCallContext) => ack('DeleteElement', { keyValue }, ctx);
export const submitElementDetail = (entity: EmrRow, keyValue: string, ctx: EmrCallContext) =>
  ack('SubmitElementDetail', { entity, keyValue }, ctx);
export const deleteElementDetail = (keyValue: string, ctx: EmrCallContext) =>
  ack('DeleteElementDetail', { keyValue }, ctx);

export interface RuleForm {
  // dot-1407: SubmitRuleRequest.rulesDay là int, px là int? — BFF ép số
  // trước khi gọi (chuỗi rỗng bind vào int không-nullable là lỗi).
  bllx?: string; rulesType?: string; rulesDay?: number; remark?: string; px?: number | null;
  id?: string; czlx?: string;
}
export const submitRule = (form: RuleForm, ctx: EmrCallContext) => ack('SubmitRule', { ...form }, ctx);
export const deleteRule = (id: string, ctx: EmrCallContext) => ack('DeleteRule', { id }, ctx);

export interface BlctglForm {
  entity: EmrRow; keyValue?: string; type?: string; mlqx?: string; mlmc?: string; parentId?: string;
}
export const submitBlctgl = (form: BlctglForm, ctx: EmrCallContext) => ack('SubmitBlctgl', { ...form }, ctx);
export const deleteBlctgl = (keyValue: string, ctx: EmrCallContext) => ack('DeleteBlctgl', { keyValue }, ctx);

export const submitBlys = (entity: EmrRow, keyValue: string, ctx: EmrCallContext) =>
  ack('SubmitBlys', { entity, keyValue }, ctx);
export const deleteBlys = (keyValue: string, ctx: EmrCallContext) => ack('DeleteBlys', { keyValue }, ctx);

export const commitRecord = (zyh: string, ctx: EmrCallContext) => ack('CommitRecord', { zyh }, ctx);
export const backRecord = (zyh: string, ctx: EmrCallContext) => ack('BackRecord', { zyh }, ctx);

export const submitHomeBasic = (vo: EmrRow, reldto: EmrRow | null, blmbId: string, ctx: EmrCallContext) =>
  ack('SubmitHomeBasic', { vo, reldto, blmbId }, ctx);
// dot-1407: gốc SubmitZdList gửi kèm zyh + Code="DiagnosticSave" (tham
// số đồng bộ chẩn đoán); thiếu code thì backend không bao giờ chạy
// SynchronizationZD sau khi lưu. DTO SubmitHomeDiagRequest có sẵn
// zyh/code, BFF phải truyền kèm như comment contract của backend.
export const submitHomeDiag = (list: EmrRow[], zyh: string, ctx: EmrCallContext) =>
  ack('SubmitHomeDiag', { list, zyh, code: 'DiagnosticSave' }, ctx);
export const submitHomeOp = (list: EmrRow[], ctx: EmrCallContext) => ack('SubmitHomeOp', { list }, ctx);

// dot-1328: DTO list là JSON string [{gxId,...}] — map Id→gxId + stringify
// ở BFF (FE vẫn gửi mảng row như cũ).
export const assignTemplateDuty = (list: EmrRow[], mbId: string, ctx: EmrCallContext) =>
  ack('AssignTemplateDuty', { list: templateDutyListJson(list), mbId }, ctx);

// dot-1328: DTO data là List<HljldataVO> — bọc [data] kèm blId/zyh.
export const submitHljl = (data: EmrRow, blId: string, zyh: string, ctx: EmrCallContext) =>
  ack('SubmitHljl', hljlSubmitPayload(data, blId, zyh), ctx);
export const deleteHljl = (id: string, ctx: EmrCallContext) => ack('DeleteHljl', { id }, ctx);

// dot-1407: LockRecordRequest.isLock là int (gốc LockRecord isToLock:
// 1=khóa, 2=mở khóa) — gửi boolean thì Newtonsoft không bind được.
export const lockRecord = (blid: string, bllx: string, isLock: 1 | 2, ctx: EmrCallContext) =>
  ack('LockRecord', { blid, bllx, isLock }, ctx);

/**
 * Lưu nội dung văn bản hiện có: backend suy đường dẫn từ DB blxtml (không
 * nhận bllj client), containment guard, backup file trước ghi (contract).
 */
export const saveRecordContent = (
  blid: string, bllx: string, zyh: string, html: string, docData: unknown[], ctx: EmrCallContext,
) => ack('SaveRecordContent', { blid, bllx, zyh, html, docData }, ctx);

/** Soạn mới V2 đơn giản qua domain gốc → {blid}. */
export const createRecord = (
  zyh: string, mbbh: string, blmc: string, bllx: string, html: string, docData: unknown[],
  ctx: EmrCallContext,
) => ack('CreateRecord', { zyh, mbbh, blmc, bllx, html, docData }, ctx);

/** Xóa relation+file để đảo ngược (backend kiểm org+zyh). */
export const deleteRecord = (blid: string, zyh: string, ctx: EmrCallContext) =>
  ack('DeleteRecord', { blid, zyh }, ctx);

/** Gộp nội dung đọc-only (không DCSoft) → {html}. */
export const mergeRecords = (zyh: string, blids: string[], ctx: EmrCallContext) =>
  callEmr('MergeRecords', { zyh, blids }, ctx, EmrMergeContentSchema);

/* ---------------- dot-162: cấu hình / nhân viên / print-data ---------------- */

/** Default/SysConfigList — Sys_Config của tổ chức (zt='1', lọc keyword Code/Name, tối đa 100). */
export const getSysConfigList = (keyword: string, ctx: EmrCallContext) =>
  callEmr('/api/Default/SysConfigList', { keyword }, ctx, EmrSysConfigSchema);
/** Default/SysConfigSubmit — sửa Sys_Config.Value theo Code (đảo ngược được, không tạo dòng mới). */
export const submitSysConfig = (code: string, value: string, ctx: EmrCallContext) =>
  ack('/api/Default/SysConfigSubmit', { code, value }, ctx);

/** Emr/GetStaffList — nhân viên hiệu lực Sys_Staff của tổ chức (GetValidStaffListByOrganizeId gốc). */
export const getStaffList = (ctx: EmrCallContext) => rows('GetStaffList', {}, ctx);

/** Print-data YzPreView gốc (chỉ dữ liệu in, không DCWriter): y lệnh dài/lâm thời, BN nội trú, phiếu điều dưỡng. */
export const getPrintCqyz = (zyh: string, isSign: string, ctx: EmrCallContext) =>
  rows('GetPrintCqyz', { zyh, isSign }, ctx);
export const getPrintLsyz = (zyh: string, isSign: string, ctx: EmrCallContext) =>
  rows('GetPrintLsyz', { zyh, isSign }, ctx);
export const getInpatInfo = (zyh: string, ctx: EmrCallContext) =>
  callEmr('GetInpatInfo', { zyh }, ctx, EmrInpatInfoSchema);
export const getPrintHljl = (zyh: string, hljb: string, ctx: EmrCallContext) =>
  rows('GetPrintHljl', { zyh, hljb }, ctx);
