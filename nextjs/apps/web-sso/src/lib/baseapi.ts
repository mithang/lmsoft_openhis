import { createHash } from 'node:crypto';
import { ApiClient } from '@his-next/api-client';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  formatDotNetTimestamp,
  LoginBOSchema,
  MenuAuthRequestSchema,
  OLPaginationSchema,
  OperatorModelSchema,
  QueryParamsBaseSchema,
  SysDepartmentSchema,
  SysOrgVoSchema,
  SysUserVOSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { BFF_APP_ID, getServiceToken, getUserToken } from './user-token';
import { normalizeRegApp, type RegApp } from './reg-apps';
export { authTypeLabel, normalizeRegApp, type RegApp } from './reg-apps';
import type { OperatorModel } from '@his-next/shared-types';
import { normalizeMenuNode, normalizeSysUser, type MenuNode, type SysUserRow } from './menu-admin';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal SSO.
 * Sao theo mẫu web-sample (Phase 0) + web-mrqc (P1), đổi AppId mặc định sang
 * His.SSO (verify trong HIS.SSO/appsettings.json: BusinessConfig.AppId =
 * "His.SSO" — AppId này là danh tính của chính cổng SSO .NET 5208).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — đã mở khóa
 *  cho GetRegAppList ở dot-53 (#58) và cho GetMenuListbyAppId ở dot-54 (#59,
 *  CIS), GetMenuList + GetSysUserPage + BuildLoginStatusOpr ở dot-63 (#85):
 *  BFF xin JWT theo user thật từ AuthCenter 8015 (`@/lib/user-token`,
 *  GetUserToken caller His.NextJS) rồi gọi kèm `Authorization: Bearer
 *  <token>` + `OrganizeId` ở mức request (mẫu dot-54); các hàm còn lại vẫn
 *  BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/system/GetAppMenuList
 *  BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. Các hàm
 *  JWT-gated chưa mở dưới đây chỉ dùng để PROBE trạng thái thật (route
 *  /api/connection-status) — không bịa dữ liệu từ lỗi 401.
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2116 lọc dòng rác lặng, dot-2283 chốt nullable theo spec,
// dot-2287 (verify279 partial-fix239) đóng strict-record còn lại:
// phần tử của List<SysModuleVO> (GetMenuList SystemController.cs:
// 45-52, GetAppMenuList cs:61-72, GetMenuListbyAppId cs:81-88) và
// List<AuthAppVO> (GetRegAppList cs:148-151, AppManageDmnService
// GetByWhere zt="1" ToListAsync + Adapt, không nhánh null) luôn là
// object VO dựng từ query/Adapt — không bao giờ null/số/chuỗi/mảng/
// bool. Dòng rác kèm SUCCESS là lệch spec: fail-closed lỗi tường
// minh thay danh sách thiếu node/app giả (trước đây lọc lặng).
// Chỉ menu có nhánh Data=null+SUCCESS tường minh (service trả
// null/default khi 0 module/vai trò không có module —
// SysConfigDmnService.cs:81-83,109-111,157-159,187-189,235-237)
// nên riêng menu nullable -> [] (rỗng thật); RegApp null/thiếu là
// lệch spec, mảng bắt buộc. Menu siết field-level ở
// SysModuleRowSchema dot-2345 dưới; GetSysUserPage xem
// SysUserSvcPageSchema dưới (field-level + slice invariant).
// dot-2359 (verify351 partial-fix311, residual cuối họ
// GetRegAppList sau 10 portal dot-2348/2350-2358): RegApp còn
// record lỏng — normalizeRegApp chỉ làm trắng field hỏng nên
// dòng {}/thiếu danh tính thành ứng dụng giả trắng ở trang chủ/
// connection-status (số đếm), /api/apps, /quan-tri/ung-dung
// (AppsClient đọc appName/appId/authId/authType), /sso-index
// (link từ domain/host), /quan-tri/menu/dong-bo. Spec .NET trực
// tiếp: SystemController.cs:147-152 SUCCESS vô điều kiện
// Data=data không nhánh null; AppManageDmnService.cs:29-33
// GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng thật [],
// Data=null không genuine. AuthAppVO 6 field: AuthId/AppId/
// AppName/Domain string? Nullable:False; Host string?
// Nullable:True; AuthType int? Nullable:True. Probe read-only
// kế thừa Sys_Auth_App 12 dòng zt='1': AuthId/AppId/AppName
// null/trắng 0/12, Domain trắng thật 8/12, Host trắng 12/12,
// AuthType 1..2 -> authId/appId/appName reqStr non-blank,
// domain string bắt buộc có mặt (trắng giữ, thiếu/null/sai
// kiểu fail-closed), host strictNullable, authType Int32
// nullable không siết enum, passthrough. Đường manage-api
// getAppDetail (ApplicationQuery PascalCase) riêng, không chạm.
const regAppReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field ứng dụng bắt buộc không được trắng');
export const AuthAppRowSchema = z
  .object({
    authId: regAppReqStr,
    appId: regAppReqStr,
    appName: regAppReqStr,
    domain: z.string(),
    host: z.string().nullable().optional(),
    authType: z.number().int().min(-2147483648).max(2147483647).nullable().optional(),
  })
  .passthrough();
export const BaseApiRegAppRowsSchema = z.array(AuthAppRowSchema);

// dot-2283: riêng menu, cả ba endpoint web-sso dùng đều trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null với
// code SUCCESS (SystemController.cs:52 GetMenuList, cs:72
// GetAppMenuList, cs:88 GetMenuListbyAppId) — null là rỗng thật
// theo spec, không phải lỗi. dot-2287: dòng rác trong mảng nay
// fail-closed (strict-record trên) thay lọc lặng dot-2116; data
// rác không mảng vẫn fail-closed như cũ.
// dot-2345 (verify337 partial-fix297, mirror mobile dot-2335 /
// web-base-hosp 2336 / web-base-web 2337 / web-cis 2338 /
// web-emr 2339 / web-herp 2340 / web-mrms 2341 / web-mrqc 2342 /
// web-pds 2343 / web-sett 2344): menu còn record lỏng —
// normalizeMenuNode chỉ bắt id/name là string (trắng vẫn lọt),
// zt optStr nuốt thiếu/null/số, field phụ sai kiểu thành null
// lặng, getAppMenuList trả raw không normalize; dòng thiếu
// danh tính/zt thành node + số mục menu giả ở page/sso-index/
// menu routes. Spec .NET trực tiếp cho caller riêng web-sso:
// BA caller getMenuList (ValidLimit:true, enrich
// BuildLoginStatusOpr) + getMenuListbyAppId (ValidLimit tham
// số) đều raw.map(normalizeMenuNode), getAppMenuList probe
// raw; service trả null/default khi 0 module/vai trò không có
// module -> Data=null genuine empty giữ nullable->[], zt='0'
// hợp lệ theo cột, không siết enum. SysModuleVO 13 field
// string? (px int?); SysModuleEntity Id PK + Name [Required],
// IEntity zt [Required] -> id/name/zt reqStr. OrganizeId cột
// DB nullable (null = dùng chung), probe read-only
// Sys_Module 58 dòng (kế thừa dot-2336): Id/Name/zt null/trắng
// 0/58, OrganizeId null 45 + trắng 1 -> 9 field còn lại
// strictNullable (null/thiếu/trắng giữ, sai kiểu fail), px
// Int32 nullable, passthrough. [] rỗng thật giữ nguyên, đường
// 401/FAIL không đổi; reject hiện lỗi tường minh qua
// allSettled/route, không vỡ trang. GetRegAppList siết typed
// riêng ở AuthAppRowSchema dot-2359 trên (AuthAppVO khác shape).
const menuReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field menu bắt buộc không được trắng');
const menuStrictNullableStr = z.string().nullable().optional();
export const SysModuleRowSchema = z
  .object({
    id: menuReqStr,
    organizeId: menuStrictNullableStr,
    parentId: menuStrictNullableStr,
    name: menuReqStr,
    enName: menuStrictNullableStr,
    code: menuStrictNullableStr,
    appId: menuStrictNullableStr,
    icon: menuStrictNullableStr,
    urlAddress: menuStrictNullableStr,
    target: menuStrictNullableStr,
    px: z.number().int().min(-2147483648).max(2147483647).nullable().optional(),
    description: menuStrictNullableStr,
    zt: menuReqStr,
  })
  .passthrough();
export const BaseApiMenuRowsSchema = z
  .array(SysModuleRowSchema)
  .nullable()
  .transform((rows) => rows ?? []);

// dot-2287: field-level + slice invariant SysUserVO cho
// GetSysUserPage. Spec .NET trực tiếp: SysUserController.cs:28-31
// SUCCESS vô điều kiện BusResult<PageResponseRow<List<SysUserVO>>>;
// SysUserDmnService.cs:24,56-78 dựng new SysUserVO qua
// GetJoinOrderbyPageList (BaseDmnService.cs:276-285,
// PageIndexOffset cs:367-374: offset>0&&limit>0 ->
// offset/limit+1 chia nguyên, còn lại 1) nên rows luôn mảng đúng
// slice (rỗng thật []+total 0, trang vượt cuối []+total>0), không
// null/thiếu/dòng rác. Danh tính id/topOrganizeId/account từ bảng
// chính a (SysUserDmnService.cs:60-62), [Required]
// (SysUserVEntity.cs:19-20,25-26,31-32) -> không trắng. KHÔNG
// siết ngoài danh tính: gh/name/departmentCode từ c,
// departmentName từ d, organizeId từ c qua LEFT JOIN (cs:57),
// organizeName có thể null (cs:74-77), zt/languageType/locked
// nullable live — giữ guard SysUserVOSchema + normalizeSysUser
// (loại userPassword/userSecretkey) nguyên trạng.
const sysUserIdentityStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field danh tính người dùng không được trắng');
export const SysUserVORowsSchema = z.array(
  SysUserVOSchema.extend({
    id: sysUserIdentityStr,
    topOrganizeId: sysUserIdentityStr,
    account: sysUserIdentityStr,
  }),
);

/**
 * dot-2287: total C# int (safe-int nonnegative), rows bắt buộc
 * đúng slice PageIndexOffset của cửa sổ offset/limit đã gửi;
 * lệch spec fail-closed thay tổng/rỗng giả. offset/limit ngoài
 * safe-int fail tường minh, không đoán cửa sổ.
 */
export function SysUserSvcPageSchema(offset: number, limit: number) {
  return z
    .object({
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
      rows: SysUserVORowsSchema,
    })
    .superRefine((data, ctx) => {
      if (
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        !Number.isSafeInteger(limit) ||
        limit < 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tham số phân trang người dùng không hợp lệ',
        });
        return;
      }
      const pageIndex = offset > 0 ? Math.floor(offset / limit) + 1 : 1;
      const expected = Math.min(limit, Math.max(0, data.total - (pageIndex - 1) * limit));
      if (data.rows.length !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rows'],
          message: `rows.length ${data.rows.length} lệch total ${data.total} ở offset ${offset}/limit ${limit}`,
        });
      }
    });
}

// dot-2118 lọc dòng rác lặng, dot-2288 (verify280 partial-fix240,
// mẫu mobile dot-2286) đóng residual: đối chiếu spec .NET trực
// tiếp từng endpoint web-sso thực gọi, cả 4 đều không có nhánh
// Data=null+SUCCESS (khác menu dot-2283/2287, giữ nguyên trên):
// - GetMediUsageList SystemController.cs:162-165 SUCCESS vô điều
//   kiện; SysMedicineService.DrugUsageDic cs:77-84 trả List từ
//   GetByWhereWithAttr (SugarRepository.cs:497-500 ToListAsync
//   luôn List, rỗng là []), lọc code/yplx bằng ToList cs:82.
// - GetDrugFormulationUsageList SystemController.cs:174-177
//   SUCCESS vô điều kiện; SysMedicineService.cs:120-123
//   Adapt<List<DrugFormulationUsageVO>> từ GetByWhereWithAttr.
// - OrgList OrgServiceController.cs:41-50: OrganizeId trắng ->
//   FAIL (api-client ném theo code != SUCCESS trước schema),
//   còn lại SUCCESS Data=orgList; SysOrgDmnService.
//   GetOrganizeList cs:11-32 Adapt<List<SysOrgVo>> từ
//   GetByWhereWithAttr + gán OrganizeId=Id cs:28-31, không null
//   (nhánh default cs:44-47 là GetOrganizeTree, endpoint không
//   dùng).
// - GetsysDepartList OrgServiceController.cs:75-82: OrganizeId
//   trắng -> FAIL như trên, còn lại SUCCESS;
//   SysDepartmentDmnService.GetList cs:22-25 FindAllWithAttr
//   (SugarRepository.cs:466-468 ToListAsync luôn List).
// Phần tử luôn là object entity/VO dựng từ query/Adapt, không bao
// giờ null/số/chuỗi/mảng/bool; dòng DrugUsage thiếu yfId (PK
// DrugUsageEntity.cs:13-14)/yfCode/yfmc (cs:18,22 string
// non-nullable), SysDepartment thiếu id (PK
// SysDepartmentEntity.cs:15-16) là lệch spec. Field nullable
// thật giữ guard rowSchema cũ: SysOrgVo mọi field string?
// (SysOrgVo.cs:8-14), DrugFormulationUsageVO jxCode/yfCode/zt
// string? (DrugUsageExtendVO.cs:8-10, dù entity [Required]
// DrugFormulationUsageEntity.cs:24,33 — không siết field ngoài
// rowSchema hiện có, mẫu dot-2286), py/px/yplx nullable
// (DrugUsageEntity.cs:23,27), SysDepartment field phụ nullable.
// Nay strict fail-closed: dòng rác/thiếu field bắt buộc kèm
// SUCCESS ném lỗi tường minh (route 502 / ErrorState / probe
// blocked) thay danh sách thuốc/tổ chức/khoa thiếu dòng giả;
// rỗng thật [] và hành vi 401/JWT/FAIL giữ nguyên.
export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
// dot-2312 (partial-fix264, đóng residual verify304; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 + web-emr dot-2307
// + web-herp dot-2308 + web-mrqc dot-2309 + web-or dot-2310 +
// web-pds dot-2311 svc .extend() không chạm shared-types): đường
// svc getDepartList gọi CÙNG endpoint GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện) → SysDepartmentDmnService.GetList
// (cs:22-25) → FindAllWithAttr không lọc zt/OrganizeId (keyword
// bị bỏ qua), Data=List<SysDepartmentEntity> đầy đủ field
// (không subset). Entity SysDepartmentEntity.cs không [Required],
// Id/OrganizeId/TopOrganizeId/Name/Code/zt String non-nullable
// (cs:16,21,26,36,41,86), mzzybz Int32 (cs:51), yjbz Boolean
// (cs:56); ParentId/py/zxks/ybksbm/zlks String
// (cs:31,46,91,96,111) cột DB nullable. Probe read-only
// 2026-12-21 kế thừa dot-2299/2301/2303 (NewtouchHIS_Base.dbo
// .Sys_Department 18/18 dòng, cả 18 zt='1'): cột NOT NULL
// Id/OrganizeId/TopOrganizeId/Name/Code/zt + mzzybz tinyint +
// yjbz bit null/trắng 0/18; ParentId null 18/18, ybksbm null
// 1/18, py/zxks/zlks cột YES nullable nên không siết req dù
// probe 0 null. Trước sửa schema shared-types chỉ id: z.string()
// (trắng lọt), code/name/org/py nullableStr nuốt sai kiểu thành
// null, mzzybz/yjbz guard nullable, zt/ybksbm/zxks/zlks không
// khai (passthrough không validate) — dòng thiếu danh tính vẫn
// qua thành "N khoa" giả ở trang chủ/connection-status (caller
// chỉ dùng .length qua allSettled nên reject hiện lỗi tường
// minh, không vỡ trang; semantics caller giữ nguyên). Nay
// reqStr/reqInt/boolean field NOT NULL đã chứng minh,
// strictNullableStr field cột nullable (null/thiếu/trắng giữ,
// sai kiểu fail); [] rỗng thật giữ nguyên, zt='0' hợp lệ vì
// service không lọc zt.
// dot-2331 (partial-fix283, verify323; họ web-base-hosp
// dot-2320 + web-base-web dot-2321 + web-cis dot-2322 +
// web-emr dot-2323 + web-herp dot-2324 + web-mrms dot-2325 +
// web-mrqc dot-2327 + web-or dot-2328 + web-pds dot-2329 +
// web-sett dot-2330): đóng residual dot-2312 để lại — schema
// trên mới khai 13/20 field entity, creatorCode/createTime/
// lastModifyTime/lastModifierCode/px/iscz/ybksbm2 passthrough
// không validate. Spec đối chiếu trực tiếp:
// OrgServiceController.cs:74-83 SUCCESS vô điều kiện
// Data=List<SysDepartmentEntity> đầy đủ 20 field;
// SysDepartmentDmnService.cs:22-25 FindAllWithAttr không lọc
// zt/org; entity Center CreatorCode String (cs:61) +
// CreateTime DateTime (cs:66) non-nullable, LastModifyTime
// DateTime? (cs:71), LastModifierCode String (cs:76), px
// Int32? (cs:81), iscz String (cs:101), ybksbm2 String
// (cs:106). Probe Sys_Department 18 dòng kế thừa
// dot-2315..2330: creatorCode/createTime cột NOT NULL
// null/trắng 0/18; lastModifyTime/lastModifierCode null 7/18,
// px/iscz/ybksbm2 null 18/18 (cột YES nullable). Nay
// creatorCode/createTime deptReqStr (thiếu/null/trắng/sai kiểu
// fail-closed), lastModifyTime/lastModifierCode/iscz/
// ybksbm2 deptStrictNullableStr + px deptNullableInt
// (null/thiếu/trắng giữ, sai kiểu fail) — đủ 20/20 field; []
// rỗng thật, zt='0', passthrough field lạ giữ nguyên.
const deptReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field khoa bắt buộc không được trắng');
const deptReqInt = z.number().int().min(-2147483648).max(2147483647);
const deptStrictNullableStr = z.string().nullable().optional();
const deptNullableInt = deptReqInt.nullable().optional();
export const SysDepartmentRowsSchema = baseApiTypedRows(
  SysDepartmentSchema.extend({
    id: deptReqStr,
    code: deptReqStr,
    name: deptReqStr,
    organizeId: deptReqStr,
    topOrganizeId: deptReqStr,
    zt: deptReqStr,
    mzzybz: deptReqInt,
    yjbz: z.boolean(),
    creatorCode: deptReqStr,
    createTime: deptReqStr,
    parentId: deptStrictNullableStr,
    py: deptStrictNullableStr,
    ybksbm: deptStrictNullableStr,
    zxks: deptStrictNullableStr,
    zlks: deptStrictNullableStr,
    lastModifyTime: deptStrictNullableStr,
    lastModifierCode: deptStrictNullableStr,
    iscz: deptStrictNullableStr,
    ybksbm2: deptStrictNullableStr,
    px: deptNullableInt,
  }),
);

let _client: ApiClient | null = null;
export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T, appId = baseApiAppId(), organizeId?: string) {
  // Chỉ kèm OrganizeId khi caller truyền — CheckPwd (AllowAnonymous) giữ
  // nguyên body cũ không có field này, tránh đổi hành vi đã verify.
  return organizeId
    ? { AppId: appId, OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: data }
    : { AppId: appId, Timestamp: formatDotNetTimestamp(), Data: data };
}

/** OrganizeId ở mức request — bắt buộc cho các endpoint JWT-gated (mẫu dot-54). */
function requestOrganizeId(operator: OperatorModel): string {
  const organizeId = operator.topOrganizeId ?? operator.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return organizeId;
}

/** UserId GUID bắt buộc — BẪY dot-63: endpoint tra theo Sys_User.Id, KHÔNG phải Account "000000". */
function requestUserId(operator: OperatorModel): string {
  const userId = operator.userId ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  return userId;
}

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (SSO không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT) ---- */

/**
 * Operator đầy đủ (vai trò/khoa) — ĐÃ MỞ KHÓA ở dot-63 (#85).
 * Session BFF chỉ có danh tính CheckPwd (userId GUID + topOrganizeId, không
 * roleIdList) nên các hàm cần phân quyền tự gọi hàm này để enrich trước.
 * Dùng JWT theo user thật + OrganizeId ở mức request; UserId PHẢI là GUID
 * Sys_User.Id (bẫy dot-63: truyền Account "000000" → data=null).
 */
export async function buildLoginStatusOpr(operator: OperatorModel): Promise<OperatorModel> {
  const token = await getUserToken(operator);
  const userId = requestUserId(operator);
  const organizeId = requestOrganizeId(operator);
  return baseApi().post(
    '/api/login/BuildLoginStatusOpr',
    envelope(userId, BFF_APP_ID, organizeId),
    OperatorModelSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

export async function getUserInfoByToken(accessToken: string): Promise<boolean> {
  try {
    const raw = await baseApi().post('/api/login/GetUserInfo', envelope({ access_token: accessToken }), z.unknown());
    return raw !== null && raw !== undefined;
  } catch {
    return false;
  }
}


/* ---- dot-160: token dịch vụ cho 5 endpoint trang chủ ---- */

/** Tổ chức demo — fallback envelope khi session thiếu TopOrganizeId (mẫu các BFF parity). */
const SVC_DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export interface SvcOperatorContext {
  userId?: string | null;
  roleIdList?: string[] | null;
  isRoot?: boolean;
  isAdministrator?: boolean;
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

function svcOrganizeId(operator?: SvcOperatorContext | null): string {
  return operator?.topOrganizeId || operator?.organizeId || SVC_DEMO_ORGANIZE_ID;
}

/** Envelope BaseAPI khi gọi bằng JWT dịch vụ: AppId caller His.NextJS + OrganizeId của phiên. */
function svcEnvelope<T>(data: T, operator?: SvcOperatorContext | null) {
  return {
    AppId: 'His.NextJS',
    OrganizeId: svcOrganizeId(operator),
    Timestamp: formatDotNetTimestamp(),
    Data: data,
  };
}

async function svcAuth(operator?: SvcOperatorContext | null) {
  const token = await getServiceToken(svcOrganizeId(operator));
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function getOrgList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/organize/OrgList', svcEnvelope('', operator), SysOrgVoRowsSchema, await svcAuth(operator));
}

export async function getDepartList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema, await svcAuth(operator));
}

/**
 * Lưới người dùng — ĐÃ MỞ KHÓA ở dot-63 (#85, mục 6).
 * `POST api/sysuser/GetSysUserPage` bằng JWT theo user thật + OrganizeId ở
 * mức request. Demo: total=6 user.
 * Caveat: action SSO gốc dùng `GetSatffVOListByOrgorKeyvalue` (không có
 * endpoint BaseAPI) — đường build là GetSysUserPage phân trang, shape khác,
 * BFF map lại field qua `normalizeSysUser` (loại userPassword/userSecretkey).
 */
export async function getSysUserPage(
  operator: OperatorModel,
  page: number,
  rows: number,
  keyword?: string,
): Promise<{ total: number; rows: SysUserRow[] }> {
  const token = await getUserToken(operator);
  const organizeId = requestOrganizeId(operator);
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  // dot-2283 rows bắt buộc mảng, dot-2287 siết field-level/slice
  // (SysUserSvcPageSchema trên): rows null/thiếu/dòng rác/danh
  // tính trắng/slice lệch kèm SUCCESS là lệch spec, ném
  // BAD_SCHEMA để route /api/quan-tri/nguoi-dung trả 502 / trang
  // hiện ErrorState tường minh thay lưới "0 người dùng" giả; []
  // thật (kể cả total=0 hoặc trang vượt cuối) giữ nguyên. Caller
  // kẹp page>=1, rows 1..50 (route) hoặc cố định (1,1)/(1,5)
  // (trang chủ/connection-status/trang người dùng); req.offset/
  // req.limit là cửa sổ thực gửi (OLPaginationSchema không
  // transform) nên factory khóa đúng cửa sổ đó.
  const res = await baseApi().post(
    '/api/sysuser/GetSysUserPage',
    envelope(req, BFF_APP_ID, organizeId),
    SysUserSvcPageSchema(req.offset, req.limit),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return { total: res.total, rows: res.rows.map(normalizeSysUser) };
}

/**
 * Menu theo vai trò (nhánh non-root) — ĐÃ MỞ KHÓA ở dot-63 (#85, mục 4;
 * sửa luôn điểm dot-57 §4.3: trước đây KHÔNG kèm OrganizeId ở envelope).
 * `POST api/system/GetMenuList` bằng JWT theo user thật + OrganizeId.
 * Session BFF không có roleIdList nên tự enrich qua BuildLoginStatusOpr
 * khi cần. Demo: 88 node (trùng đúng 2×) — TRẢ NGUYÊN 88 node, BFF route
 * dedupe theo `id` → 44 distinct (xem `@/lib/menu-admin`).
 * Nhánh root (IsRoot) không có user để probe — KHÔNG build; trang chỉ hiện
 * nhánh non-root.
 */
export async function getMenuList(operator: OperatorModel): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  const organizeId = requestOrganizeId(operator);
  const full: OperatorModel =
    operator.roleIdList && operator.roleIdList.length > 0
      ? operator
      : await buildLoginStatusOpr(operator);
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: full.roleIdList ?? [],
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: requestUserId(full),
    ValidLimit: true,
  });
  const raw = await baseApi().post(
    '/api/system/GetMenuList',
    envelope(req, BFF_APP_ID, organizeId),
    BaseApiMenuRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeMenuNode);
}

/**
 * Menu theo ứng dụng — ĐÃ MỞ KHÓA ở dot-63 (#85, mục 1/2/3), theo mẫu
 * dot-54 của web-cis (`getMenuListbyAppId`, JWT user token, OrganizeId ở
 * mức request, UserId GUID từ session). `menuAppId` là tham số, không
 * hardcode portal: His.SSO → 200 node / 27 root; CIS → 69 node / 10 root.
 * Caveat: service luôn loại subtree "Quan ly he thong" (15 dòng) — qua
 * BaseAPI không tắt được exclusion; trang hiển thị ghi rõ giới hạn này.
 */
export async function getMenuListbyAppId(
  operator: OperatorModel,
  menuAppId: string,
  validLimit = true,
): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  const organizeId = requestOrganizeId(operator);
  const req = MenuAuthRequestSchema.parse({
    UserId: requestUserId(operator),
    MenuAppId: menuAppId,
    ValidLimit: validLimit,
  });
  const raw = await baseApi().post(
    '/api/System/GetMenuListbyAppId',
    envelope(req, BFF_APP_ID, organizeId),
    BaseApiMenuRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeMenuNode);
}

/**
 * Danh sách ứng dụng đã đăng ký — ĐÃ MỞ KHÓA ở dot-53 (#58).
 * - Gọi `POST api/system/GetRegAppList` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Envelope AppId = `His.NextJS` (app BFF đã đăng ký) — đúng body đã verify
 *   sống 2 lần ở vòng BFF-APP-REG (`{"AppId":"His.NextJS"}` → code 10000,
 *   12 app); `{}` → 40004 "AppId bắt buộc phải truyền".
 * - AuthAppVO (code vendor, Sys_Auth_App zt=1): AuthId, AppId, AppName,
 *   Domain, Host, AuthType (1=Web, 2=WebApi). Endpoint KHÔNG trả zt — service
 *   lọc zt=1 ở server (`GetByWhere(p => p.zt == "1")`) nên mọi dòng trả về
 *   đều là ứng dụng đang hoạt động; UI hiển thị đúng trạng thái đó, không bịa
 *   thêm cột zt.
 * - dot-2283: không nhánh Data=null nên giữ schema mảng bắt
 *   buộc — null kèm SUCCESS fail-closed. dot-2359: khóa
 *   BaseApiRegAppRowsSchema typed 6/6 (spec ở AuthAppRowSchema).
 */
export async function getRegAppList(operator: OperatorModel): Promise<RegApp[]> {
  const token = await getUserToken(operator);
  const raw = await baseApi().post(
    '/api/system/GetRegAppList',
    envelope('', BFF_APP_ID),
    BaseApiRegAppRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeRegApp);
}

/** Menu theo ứng dụng (GetAppMenuList) — JWT-gated, chỉ dùng để PROBE. */
export async function getAppMenuList(operator: { userId?: string | null; roleIdList?: string[] | null; isRoot?: boolean; isAdministrator?: boolean; menuAppId?: string }) {
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: operator.roleIdList ?? [],
    IsRoot: operator.isRoot ?? false,
    IsAdministrator: operator.isAdministrator ?? false,
    UserId: operator.userId ?? undefined,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetAppMenuList', envelope({ ...req, MenuAppId: operator.menuAppId ?? baseApiAppId() }), BaseApiMenuRowsSchema);
}
