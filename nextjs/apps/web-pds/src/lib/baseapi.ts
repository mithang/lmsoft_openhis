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
import { getServiceToken, getUserToken } from './user-token';
import { dedupeMenuNodes, normalizeMenuNode, type MenuNode } from './menu';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal PDS.
 * Sao theo mẫu web-or (đợt 2), đổi AppId mặc định sang PDS
 * (AppId đọc trong Newtouch.PDS.Web/appsettings.json BusinessConfig.AppId="PDS"; CheckPwd với AppId=PDS sẽ verify live ở E2E vòng này — chưa từng verify trước đây).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — ĐÃ MỞ KHÓA
 *  cho GetMenuListbyAppId ở dot-107 (#59, phần admin): BFF xin JWT theo user
 *  thật từ AuthCenter 8015 (`@/lib/user-token`, GetUserToken caller His.NextJS)
 *  rồi gọi kèm `Authorization: Bearer <token>` (xem getMenuListbyAppId dưới đây).
 *  Các hàm còn lại vẫn BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetAppMenuList
 *  BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. Các hàm
 *  JWT-gated dưới đây (trừ getMenuListbyAppId, đã mở ở dot-107) chỉ dùng để
 *  PROBE trạng thái thật (route /api/connection-status) — không bịa dữ liệu
 *  từ lỗi 401.
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2241 (partial-fix193, đảo lọc lặng dot-2115/2117, mẫu
// dot-2236..2240 nhưng đối chiếu caller web-pds trực tiếp):
// spec .NET HIS.BaseAPI — GetMenuList
// BusResult<List<SysModuleVO>> (SystemController.cs:45),
// GetMenuListbyAppId cùng kiểu (cs:81), GetRegAppList
// BusResult<List<AuthAppVO>> (cs:148, service
// AppManageDmnService.cs:29-32 Adapt từ query zt="1", không
// nhánh null), GetMediUsageList List<DrugUsageEntity> (cs:162),
// GetDrugFormulationUsageList List<DrugFormulationUsageVO>
// (cs:174), OrgList List<SysOrgVo> (OrgServiceController.cs:41),
// GetsysDepartList List<SysDepartmentEntity> (cs:75),
// GetSysUserPage rows List<SysUserVO> (SysUserController.cs:28).
// baseApiTypedRows còn phục vụ catalog fetchSysItems
// GetItemDetailsList List<SysItemExtendVO> (SystemController
// cs:99, service SysConfigDmnService.cs:256-275 dựng từ query
// zt="1", Items là List con) + items lồng trong SysItemGroup.
// web-pds không gọi GetAppMenuList (cs:61) — chỉ hai endpoint
// menu trên. Phần tử luôn là object entity/VO dựng từ query
// service/Adapt, không bao giờ null/số/chuỗi/mảng/bool; field
// danh tính bắt buộc theo rowSchema hiện có (DrugUsage
// yfId/yfCode/yfmc, SysDepartment id, SysUserVO
// id/topOrganizeId/account, SysItemGroup type) còn
// SysOrgVo/DrugFormulationUsageVO/SysItemDetail mọi field
// nullable/optional qua guard cũ nên dòng hợp lệ không trượt.
// Lọc lặng biến payload lệch spec thành danh sách thiếu dòng giả
// thành công. Nay fail-closed: dòng rác ném lỗi để caller hiện
// lỗi tường minh (trang chủ/connection-status allSettled
// rejected, /api/menu 502, /api/tu-dien lỗi, chon-co-so
// load-error). Rỗng thật [] giữ nguyên; .nullable() ở caller
// fetchSysItems/items đã đóng ở dot-2291 (GetItemDetailsList
// luôn List, items luôn List con — catalog.ts), GetSysUserPage
// rows nullable/optional ở caller svc đã đóng ở dot-2280
// (SysUserSvcPageSchema dưới đây); riêng menu nullable->[] giữ
// nguyên theo spec (dưới đây); không siết tầng field ngoài
// rowSchema hiện có.
// (dot-2357: record lỏng đã gỡ hẳn khi caller cuối
// GetRegAppList khóa schema typed — xem dưới.)

// dot-2241: riêng menu, CẢ HAI endpoint web-pds dùng đều trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null
// với code SUCCESS (SystemController.cs:52 GetMenuList, cs:88
// GetMenuListbyAppId) — service trả null/default khi 0 module
// hợp lệ / vai trò không có module nào (SysConfigDmnService.cs:
// 83 GetMenuListbyAppId; cs:189,207,237 overload org của
// GetMenuList), tức null là rỗng thật theo spec, không phải
// lỗi. Trước đây null ném vỡ thành lỗi giả; nay null -> [],
// dòng rác vẫn fail. GetRegAppList không có nhánh null (Adapt
// từ GetByWhere list, AppManageDmnService.cs:29-33) nên mảng
// strict typed riêng ở dot-2357 dưới đây.
// dot-2343 (verify335 partial-fix295, mirror web-mrqc dot-2342 /
// web-mrms dot-2341 / web-herp dot-2340 / web-emr dot-2339 /
// web-cis dot-2338 / web-base-web dot-2337 / web-base-hosp
// dot-2336 / mobile dot-2335): menu còn record lỏng — dòng
// {}/thiếu/trắng/sai kiểu lọt thành "N mục menu" giả ở page.tsx
// + "N mục"/reachable giả ở /api/connection-status (getMenuList
// chỉ dùng .length qua allSettled), node rỗng ở /api/menu
// (normalizeMenuNode). Spec .NET trực tiếp cho caller riêng
// web-pds: HAI caller — getMenuList -> GetMenuList (JWT dịch vụ
// svcAuth, enrich vai trò BuildLoginStatusOpr, ValidLimit:true)
// và getMenuListbyAppId -> GetMenuListbyAppId (JWT user thật
// getUserToken, MenuAppId=baseApiAppId()); không có
// getAppMenuList consumer. SystemController.cs SUCCESS cả hai
// Data=list!=null?Adapt<List<SysModuleVO>>:null; service trả
// default/null khi 0 module/vai trò không có module ->
// Data=null genuine empty giữ nullable->[], validLimit lọc
// zt=="1" nhưng zt='0' vẫn hợp lệ theo cột, không siết enum.
// SysModuleVO 13 field string? (px int?); SysModuleEntity Id
// PK + Name [Required], IEntity zt [Required] -> id/name/zt
// reqStr. OrganizeId cột DB nullable (null = dùng chung),
// probe read-only Sys_Module 58 dòng (kế thừa dot-2336):
// Id/Name/zt null/trắng 0/58, OrganizeId null 45 + trắng 1 ->
// 9 field còn lại strictNullable (null/thiếu/trắng giữ, sai
// kiểu fail), px Int32 nullable, passthrough. [] rỗng thật
// giữ nguyên, đường 401 không đổi; reject hiện lỗi tường minh
// qua allSettled/502, không vỡ trang.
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

// dot-2357 (verify349 partial-fix309, mirror web-or dot-2348 /
// web-herp dot-2350 / web-base-hosp dot-2351 / web-base-web
// dot-2352 / web-cis dot-2353 / web-emr dot-2354 / web-mrms
// dot-2355 / web-mrqc dot-2356, đối chiếu caller riêng
// web-pds): GetRegAppList còn record lỏng ở caller DUY NHẤT svc
// getRegAppList (đặc thù pds: baseApi().post + svcEnvelope +
// svcAuth) — consumer trang chủ page.tsx ("N ứng dụng") +
// /api/connection-status (allSettled, chỉ đọc .length) nên dòng
// {}/thiếu danh tính/sai kiểu thành số giả. Đã kiểm tra:
// web-pds KHÔNG có đường catalog /api/applications lỏng như
// base-hosp/base-web (không tồn tại route đó; lib/catalog.ts
// là fetchSysItems GetItemDetailsList, không gọi GetRegAppList)
// nên chỉ đóng một đường này. Spec trực tiếp:
// SystemController.cs GetRegAppListAsync cs:147-152 SUCCESS vô
// điều kiện Data=data; AppManageDmnService.GetRegAppList
// cs:29-33 GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng
// thật [], Data=null KHÔNG genuine empty (khác menu dot-2241).
// AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
// Nullable:False, Host string? Nullable:True, AuthType int?
// Nullable:True. Probe SELECT read-only kế thừa Sys_Auth_App
// 12 dòng zt='1': AuthId/AppId/AppName null/trắng 0/12 nhưng
// Domain trắng thật 8/12, Host trắng 12/12, AuthType 1..2 ->
// authId/appId/appName reqStr non-blank, domain string bắt
// buộc có mặt (trắng hợp lệ thật), host strictNullable,
// authType Int32 nullable (không siết enum 1/2, cột int
// legacy), passthrough. []/domain-host trắng thật/401 giữ
// nguyên; reject hiện lỗi tường minh qua allSettled.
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

export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
// dot-2311 (partial-fix263, đóng residual verify302; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 + web-emr dot-2307
// + web-herp dot-2308 + web-mrqc dot-2309 + web-or dot-2310 svc
// .extend() không chạm shared-types): đường svc getDepartList gọi
// CÙNG endpoint GetsysDepartList (OrgServiceController.cs:74-83,
// OrganizeId trắng -> FAIL, còn lại SUCCESS vô điều kiện) →
// SysDepartmentDmnService.GetList (cs:22-25) → FindAllWithAttr
// không lọc zt/OrganizeId (keyword bị bỏ qua),
// Data=List<SysDepartmentEntity> đầy đủ field (không subset).
// Entity SysDepartmentEntity.cs không [Required],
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
// dot-2329 (partial-fix281, verify321; họ web-base-hosp
// dot-2320 + web-base-web dot-2321 + web-cis dot-2322 +
// web-emr dot-2323 + web-herp dot-2324 + web-mrms dot-2325 +
// web-mrqc dot-2327 + web-or dot-2328): đóng residual dot-2311
// để lại — schema trên mới khai 13/20 field entity,
// creatorCode/createTime/lastModifyTime/lastModifierCode/px/
// iscz/ybksbm2 passthrough không validate. Spec đối chiếu trực
// tiếp: OrgServiceController.cs:74-83 SUCCESS vô điều kiện
// Data=List<SysDepartmentEntity> đầy đủ 20 field;
// SysDepartmentDmnService.cs:22-25 FindAllWithAttr không lọc
// zt/org; entity Center CreatorCode String (cs:61) +
// CreateTime DateTime (cs:66) non-nullable, LastModifyTime
// DateTime? (cs:71), LastModifierCode String (cs:76), px
// Int32? (cs:81), iscz String (cs:101), ybksbm2 String
// (cs:106). Probe Sys_Department 18 dòng kế thừa
// dot-2315..2328: creatorCode/createTime cột NOT NULL
// null/trắng 0/18; lastModifyTime/lastModifierCode null 7/18,
// px/iscz/ybksbm2 null 18/18 (cột YES nullable). Nay
// creatorCode/createTime reqStr (thiếu/null/trắng/sai kiểu
// fail-closed), lastModifyTime/lastModifierCode/iscz/
// ybksbm2 strictNullableStr + px nullableInt (null/thiếu/
// trắng giữ, sai kiểu fail) — đủ 20/20 field; [] rỗng thật,
// zt='0', passthrough field lạ giữ nguyên.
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
// dot-2280 (partial-fix232, verify272; mẫu đã đóng web-or
// dot-2261, web-cis dot-2262, web-emr dot-2263, web-base-web
// dot-2276, web-herp dot-2277, web-mrms dot-2278, web-mrqc
// dot-2279): bản sao svc getSysUserPage ở web-pds còn rows
// .nullable().optional() + danh tính z.string() trắng lọt + total
// chưa safe-int + không kiểm slice. Đường user-token users.ts đã
// strict từ dot-2260 (SysUserPageDataSchema) — đây là bản sao svc
// (JWT dịch vụ) còn sót, cùng endpoint/spec. Spec .NET trực tiếp:
// SysUserController.GetPagintionUserListAsync
// (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/SysUserController.cs:
// 28-31) SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>;
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/SysUserDmnService.cs:24,
// 56-78) qua GetJoinOrderbyPageList (BaseDmnService.cs:276-285,
// ToPageListAsync(PageIndexOffset(offset,limit),limit,totalNumber);
// PageIndexOffset cs:367-374: offset>0&&limit>0 ->
// offset/limit+1 chia nguyên, còn lại 1) nên rows luôn mảng đúng
// slice (rỗng thật []+total 0, trang vượt cuối []+total>0), không
// bao giờ null/thiếu — kể cả rows=null kèm total=0 mà
// .nullable().optional() cũ cho qua thành "0 người dùng" giả ở
// trang chủ (userRes.value.total) và "Kết nối được" giả ở
// /api/connection-status. Danh tính Account/Id/TopOrganizeId từ
// bảng chính a=SysUserVEntity (cs:60-62), [Required] string
// (Newtouch.HIS.Center/NewtouchHIS.Base.Domain/Entity/SysUser/
// SysUserVEntity.cs:19-20,25-26,31-32) -> chuỗi không trắng bắt
// buộc (schema shared-types cũ chỉ z.string() nên ''/'   ' lọt).
// KHÔNG siết thêm field ngoài danh tính: zt [Required] live có thể
// null, LanguageType string? (cs:37-38), Locked bool? (cs:55-56);
// gh/Name/DepartmentCode/OrganizeId từ c, DepartmentName từ d qua
// LEFT JOIN (cs:57) nên null hợp lệ, OrganizeName gán orgName có
// thể null (cs:74-77) — giữ guard nullableStr/nullableBoolFlag của
// SysUserVOSchema nguyên trạng.
const sysUserIdentityStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field danh tính người dùng không được trắng');
export const SysUserVORowsSchema = baseApiTypedRows(
  SysUserVOSchema.extend({
    id: sysUserIdentityStr,
    topOrganizeId: sysUserIdentityStr,
    account: sysUserIdentityStr,
  }),
);

/**
 * dot-2280: payload trang người dùng đường svc — total C# int
 * (safe-int nonnegative), rows bắt buộc mảng đúng slice theo
 * PageIndexOffset của cửa sổ offset/limit đã gửi vendor; lệch spec
 * ném BAD_SCHEMA để caller (trang chủ Promise.allSettled hiện lỗi
 * tường minh, /api/connection-status reachable:false) thay tổng
 * giả. offset/limit ngoài safe-int fail tường minh, không đoán
 * cửa sổ.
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

let _client: ApiClient | null = null;
export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: data };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (OR không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

export async function buildLoginStatusOpr(userId: string) {
  return baseApi().post('/api/login/BuildLoginStatusOpr', envelope(userId), OperatorModelSchema);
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

export async function getSysUserPage(page: number, rows: number, keyword?: string, operator?: SvcOperatorContext | null) {
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  // dot-2280: schema kiểm đúng cửa sổ offset/limit đã gửi vendor
  // (rows null/thiếu/slice lệch/danh tính trắng fail-closed). Caller
  // web-pds chỉ gọi cố định (1, 1, undefined, operator) ở trang chủ
  // + /api/connection-status (operator chỉ vào envelope/auth, không
  // đổi cửa sổ), và request đã strict qua OLPaginationSchema
  // (offset int nonnegative, limit int positive — page/rows hỏng
  // ném trước khi gửi) nên giữ nguyên semantics request, không thêm
  // fallback safePage/safeRows; factory nhận req.offset/req.limit
  // đã parse, đúng cửa sổ thực gửi.
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserSvcPageSchema(req.offset, req.limit), await svcAuth(operator));
}

export async function getMenuList(operator: SvcOperatorContext) {
  const auth = await svcAuth(operator);
  // Session BFF chỉ có danh tính CheckPwd (không roleIdList): enrich vai trò
  // thật của người dùng đã đăng nhập qua BuildLoginStatusOpr bằng JWT dịch vụ
  // (mẫu web-sso dot-63), rồi mới xin menu theo vai trò — không menu giả.
  const full: SvcOperatorContext =
    operator.roleIdList && operator.roleIdList.length > 0
      ? operator
      : operator.userId
        ? await baseApi().post('/api/login/BuildLoginStatusOpr', svcEnvelope(operator.userId, operator), OperatorModelSchema, auth)
        : operator;
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: full.roleIdList ?? [],
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: full.userId ?? operator.userId ?? undefined,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth);
}

/**
 * Menu thật theo ứng dụng — ĐÃ MỞ KHÓA ở dot-107 (#59, phần admin).
 * - Gọi `POST api/System/GetMenuListbyAppId` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Controller bắt buộc `OrganizeId` ở mức request + `Data.UserId` — cả hai lấy
 *   từ session server-side của operator (CheckPwd đã verify), KHÔNG BAO GIỜ lấy
 *   UserId từ client/body request. Envelope AppId = AppId của portal này
 *   (`OR`/`PDS`, đọc từ env BASE_API_APP_ID qua baseApiAppId()).
 * - Đã probe sống 2026-12-13: OR → code 10000, 17 node, 3 nhóm gốc, 2 node mồ
 *   côi; PDS → code 10000, 93 node, 11 nhóm gốc, 0 node mồ côi; tất cả zt=1.
 *   Endpoint chỉ dùng được với user HospAdmin và trả toàn bộ module zt=1,
 *   KHÔNG lọc theo role — menu theo role cho user thường cần #62
 *   (BuildLoginStatusOpr → GetMenuList, chưa probe).
 * - Dedupe theo id (bài học dot-54: vendor trả trùng 2× ở một số portal).
 */
export async function getMenuListbyAppId(operator: OperatorModel): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  const userId = operator.userId ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const organizeId = operator.topOrganizeId ?? operator.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const req = MenuAuthRequestSchema.parse({
    UserId: userId,
    MenuAppId: baseApiAppId(),
    ValidLimit: true,
  });
  const raw = await baseApi().post(
    '/api/System/GetMenuListbyAppId',
    { AppId: baseApiAppId(), OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: req },
    BaseApiMenuRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return dedupeMenuNodes(raw.map(normalizeMenuNode));
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, schema typed AuthAppVO dot-2357. */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator));
}
