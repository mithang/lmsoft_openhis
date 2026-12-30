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
import { requireSessionOrganizeId } from './org-scope';
import { getServiceToken } from './user-token';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal Base HOSP.
 * Sao theo mẫu web-sample (Phase 0) + web-mrqc (P1), đổi AppId mặc định sang
 * newtouch.base.web (verify trong Newtouch.HIS.Base.HOSP.Web/appsettings.json:20: "AppId" =
 * "newtouch.base.web" — AppId này là danh tính của chính Base HOSP .NET 5233).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — BLOCKED:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetRegAppList, api/system/GetAppMenuList
 *  JWT do AuthCenter cấp (GetAppToken, port 8015/8016 — đang SHED) và cần app
 *  đã đăng ký + key (quyết định "internal-client credential source" của user
 *  đang chờ từ 2026-10-27). BFF KHÔNG tự mint JWT (cần AppSecret),
 *  KHÔNG đoán credential. Các hàm JWT-gated dưới đây chỉ dùng để PROBE
 *  trạng thái thật (route /api/connection-status) — không bịa dữ liệu từ lỗi 401.
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2188 (partial-fix141, verify181): bỏ lọc lặng dòng rác của
// dot-2116/2118, fail-closed theo spec .NET trực tiếp (mẫu
// base-api.ts dot-2182). Mọi endpoint nuôi hai schema này đều trả
// List<entity/VO> object từ query SqlSugar/Mapster Adapt —
// GetMenuList/GetAppMenuList List<SysModuleVO>, GetRegAppList
// List<AuthAppVO> (HIS.BaseAPI SystemController.cs:45,61,148),
// GetMediUsageList List<DrugUsageEntity> +
// GetDrugFormulationUsageList List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), OrgList List<SysOrgVo> +
// GetsysDepartList List<SysDepartmentEntity>
// (OrgServiceController.cs:41,75), GetSysUserPage rows
// List<SysUserVO> (SysUserController.cs:28), catalog
// GetsysDepartList/GetsysNationList/GetsysNationalityList/
// GetsysStaffDutyList/GetStaffByDutyCode/GetRegAppList +
// GetItemDetailsList List<SysItemExtendVO> (Items
// List<SysItemDetailVO>), ward-bed GetsysPatiAreaList
// List<SysWardVEntity> + GetsysWardDeptRelation
// List<SysDepartmentWardRelationVO> (OrgServiceController.cs:98,155).
// Không service nào chèn phần tử null/vô hướng/mảng lồng hợp lệ;
// field bắt buộc (DrugUsage yfId/yfCode/yfmc, SysDepartment id,
// SysUserVO id/topOrganizeId/account, SysItemGroup type) là cột
// danh tính non-nullable trong entity/VO .NET, guard field
// nullable dot-2077/2078 vẫn giữ nguyên. Trước đây 1 dòng rác bị
// bỏ lặng (thiếu dòng/rỗng giả, total GetSysUserPage không khớp
// rows hiển thị); nay lệch spec -> schema fail, caller
// Promise.allSettled/route catch hiện lỗi tường minh. Rỗng thật
// [] giữ nguyên; bản .nullable()/.optional() của caller giữ
// null/undefined (ward-bed đã bỏ .nullable() ở dot-2198, catalog
// fetchCatalog/fetchSysItems + SysItemGroup.items đã bỏ
// .nullable()/.optional() ở dot-2200 sau đối chiếu từng endpoint
// — SUCCESS luôn là List/Items ToList, guard requireWardBedRows/
// requireCatalogRows chặn SUCCESS+null lọt qua envelope).
// (dot-2351: record lỏng đã gỡ hẳn khi caller cuối
// GetRegAppList khóa schema typed — xem dưới.)

// dot-2188: riêng GetMenuList/GetAppMenuList, controller trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null
// với code SUCCESS (SystemController.cs:52,72) — service
// SysConfigDmnService.GetMenuList trả null/default khi 0 module
// hợp lệ / vai trò không có module nào, tức null là rỗng thật
// theo spec, không phải lỗi. Trước đây null ném vỡ thành
// "chưa kết nối"/502 giả; nay null -> [], dòng rác vẫn fail.
// GetRegAppList không có nhánh null (Adapt từ GetByWhere list)
// nên mảng strict typed riêng ở dot-2351 dưới đây.
// dot-2336 (verify328 partial-fix288, mirror mobile dot-2335):
// menu còn record lỏng — dòng {}/thiếu/trắng/sai kiểu lọt thành
// "N mục menu" giả ở page/connection-status, data rác ở
// /api/menu. Spec .NET trực tiếp: SystemController.cs:43-52,
// 61-72 SUCCESS Data=list!=null?Adapt<List<SysModuleVO>>:null;
// SysConfigDmnService.cs:180-245 trả default/null khi 0 module/
// roleIdList null/vai trò không có module -> Data=null genuine
// empty giữ nullable->[], validLimit lọc zt=="1" (caller gửi
// ValidLimit:true) nhưng zt='0' vẫn hợp lệ theo cột, không
// siết enum. SysModuleVO 13 field string? (px int?);
// SysModuleEntity Id PK + Name [Required] Nullable:False,
// IEntity zt [Required] Nullable:False -> id/name/zt reqStr.
// OrganizeId [Required] ở IEntity nhưng cột DB YES nullable,
// service query OrganizeId==null (dùng chung), VO comment
// null=dùng chung, probe read-only Sys_Module 58 dòng:
// Id/Name/zt null/trắng 0/58, OrganizeId null 45 + trắng 1,
// ParentId/EnName/Code/AppId/Icon/UrlAddress/Description/px
// null nhiều, Target cột YES -> field còn lại strictNullable
// (null/thiếu/trắng giữ, sai kiểu fail), px Int32 nullable.
// [] rỗng thật giữ nguyên, đường 401 JWT-gated không đổi;
// consumer chỉ dùng .length (allSettled) + dedupe id (/api/menu
// catch 502) nên reject hiện lỗi tường minh, không vỡ trang.
const menuReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường menu bắt buộc không được để trắng');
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

// dot-2351 (verify343 partial-fix303, mirror web-or dot-2348 /
// web-herp dot-2350): GetRegAppList còn HAI đường lỏng cùng
// endpoint ở portal này — svc getRegAppList (consumer trang chủ
// allSettled + /api/connection-status chỉ đọc .length) và catalog
// GET /api/applications (object-rỗng passthrough rồi
// normalizeRegApp) nên dòng {}/thiếu danh tính/sai kiểu thành
// "N ứng dụng"/dòng rỗng giả. Spec trực tiếp:
// SystemController.cs GetRegAppListAsync cs:147-152 SUCCESS
// vô điều kiện Data=data; AppManageDmnService.GetRegAppList
// cs:29-33 GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng
// thật [], Data=null KHÔNG genuine empty (khác menu
// dot-2336). AuthAppVO 6 field: AuthId/AppId/AppName/Domain
// string? Nullable:False, Host string? Nullable:True,
// AuthType int? Nullable:True; SysAuthAppEntity AuthId PK,
// AppId/AppName/Domain [Required] string non-nullable, Host
// string, AuthType int?. Probe SELECT read-only kế thừa
// dot-2348/2350 dbo.Sys_Auth_App 16 dòng, 12 zt='1': cột NOT
// NULL AuthId/AppId/AppName/Domain, Host/AuthType YES
// nullable; zt='1' AuthId/AppId/AppName null/trắng 0/12 nhưng
// Domain trắng 8/12 + Host trắng 12/12, AuthType null 0/12
// giá trị 1..2 -> authId/appId/appName reqStr non-blank,
// domain string bắt buộc có mặt (trắng hợp lệ thật), host
// strictNullable, authType Int32 nullable (không siết enum
// 1/2, cột int legacy), passthrough.
const regAppReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường ứng dụng bắt buộc không được để trắng');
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
// dot-2304 (partial-fix256, đóng residual verify295; mẫu
// web-mrms dot-2300 + web-sett dot-2303 svc .extend() không chạm
// shared-types): đường svc getDepartList gọi CÙNG endpoint
// GetsysDepartList (OrgServiceController.cs:75-82, OrganizeId
// trắng -> FAIL, còn lại SUCCESS vô điều kiện) →
// SysDepartmentDmnService.GetList (cs:22-25) → FindAllWithAttr
// không lọc zt/OrganizeId (keyword bị bỏ qua),
// Data=List<SysDepartmentEntity> đầy đủ field (không subset).
// Entity SysDepartmentEntity.cs không [Required],
// Id/OrganizeId/TopOrganizeId/Name/Code/zt String non-nullable
// (cs:15-16,21,26,36,41,86), mzzybz Int32 (cs:51), yjbz Boolean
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
// service không lọc zt. Đường catalog DepartSchema (catalog.ts
// dot-2235) là residual riêng, không chạm vòng này.
// dot-2320 (partial-fix272, verify312; đóng residual đường svc
// verify310/311 để lại, đồng bộ catalog DepartSchema dot-2318
// cùng portal): đối chiếu lại trực tiếp .NET — controller
// OrgServiceController.cs:74-83 OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện Data=List<SysDepartmentEntity> đầy
// đủ 20 field; SysDepartmentDmnService.cs:22-25 FindAllWithAttr
// không lọc zt/OrganizeId. Entity Center SysDepartmentEntity.cs:
// CreatorCode String non-nullable (cs:61), CreateTime DateTime
// non-nullable (cs:66) — hai field dot-2304 chưa khai nên
// passthrough không validate, dòng thiếu/trắng vẫn qua thành
// số khoa giả; LastModifyTime DateTime? (cs:71),
// LastModifierCode String (cs:76), px Int32? (cs:81), iscz
// String (cs:101), ybksbm2 String (cs:106) cũng chưa khai.
// Probe Sys_Department 18 dòng (kế thừa dot-2315..2318, khớp
// fixture thật dot-112): CreatorCode/CreateTime cột NOT NULL
// null/trắng 0/18; cột YES nullable px/iscz/ybksbm2 null
// 18/18, LastModifyTime/LastModifierCode null 7/18. Nay
// creatorCode/createTime deptReqStr (thiếu/null/trắng/sai kiểu
// fail-closed), lastModifyTime/lastModifierCode/iscz/ybksbm2
// deptStrictNullableStr + px deptNullableInt (null/thiếu/trắng
// giữ, sai kiểu fail) — khai đủ 20/20 field entity; [] rỗng
// thật, zt='0', nullable null giữ nguyên, caller
// allSettled/.length semantics không đổi.
const deptReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường khoa bắt buộc không được để trắng');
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
export const SysUserVORowsSchema = baseApiTypedRows(SysUserVOSchema);

let _client: ApiClient | null = null;
export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: data };
}

/**
 * dot-2865 (X-26): CheckPwd mang thêm MustChangePassword (bool?
 * .NET, vendor 1/0 giữ semantics như locked) — schema dùng chung
 * chưa khai field nên mở rộng cục bộ tại portal này, thiếu/null =
 * không ép (backend cũ/chưa DDL), rác khác fail-closed parse.
 */
const CheckPwdSchema = SysUserVSchema.extend({
  mustChangePassword: z
    .preprocess(
      (v) => (v === 1 ? true : v === 0 ? false : v),
      z.boolean().nullable().optional(),
    )
    .transform((v) => v === true),
});

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), CheckPwdSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (Base HOSP không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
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

export interface SvcOperatorContext {
  userId?: string | null;
  roleIdList?: string[] | null;
  isRoot?: boolean;
  isAdministrator?: boolean;
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

/** OrganizeId envelope/token dịch vụ: chỉ từ session; thiếu/trắng/null
 * operator -> throw 403 NO_ORGANIZE fail-closed trước khi xin token/gọi
 * upstream (dot-2540 X-08, bỏ fallback org demo cứng dot-160 — gốc MVC
 * OrganizeId chỉ từ operator session, FrameworkAuthorizationFilter:107). */
function svcOrganizeId(operator?: SvcOperatorContext | null): string {
  return requireSessionOrganizeId(operator ?? {});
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

// dot-2188: GetSysUserPage = PageResponseRow<List<SysUserVO>>
// (SysUserController.cs:28) dựng ở SysUserDmnService.
// GetPagintionUserList -> BaseDmnService.GetJoinOrderbyPageList:
// rows = ToPageListAsync(PageIndexOffset(offset,limit), limit,
// totalNumber), total = totalNumber (int). Request ở đây offset =
// (page-1)*limit nên PageIndexOffset = page; rows luôn là List
// (không null/thiếu) và rows.length xác định duy nhất bởi
// (total,page,limit): trang vượt cuối rows=[]/total>0 hợp lệ,
// rỗng thật total=0/rows=[]. Trước đây rows null/thiếu + total
// >2^53 vẫn qua (rỗng/tổng giả); nay lệch -> fail-closed.
export function sysUserPageSchema(page: number, rowsPerPage: number) {
  return z
    .object({
      total: z.number().int().nonnegative().refine(Number.isSafeInteger, 'tổng số người dùng không hợp lệ'),
      rows: SysUserVORowsSchema,
    })
    .superRefine((v, ctx) => {
      const expected = Math.min(rowsPerPage, Math.max(0, v.total - (page - 1) * rowsPerPage));
      if (v.rows.length !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rows'],
          message: 'số dòng người dùng không khớp tổng số/trang',
        });
      }
    });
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
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), sysUserPageSchema(page, rows), await svcAuth(operator));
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

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, schema typed AuthAppVO dot-2351. */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator));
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
