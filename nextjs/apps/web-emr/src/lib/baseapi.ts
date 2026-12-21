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
import { normalizeMenuNode, type MenuNode } from './menu';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal EMR.
 * Sao theo mẫu web-sample (Phase 0), đổi AppId mặc định sang EMR
 * (AppId đọc trong Newtouch.EMR.Web/appsettings.json BusinessConfig.AppId="EMR"; CheckPwd với AppId=EMR sẽ verify live ở E2E vòng này — chưa từng verify trước đây).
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
 *  cho GetMenuListbyAppId ở dot-54 (#59, phần admin): BFF xin JWT theo user
 *  thật từ AuthCenter 8015 (`@/lib/user-token`, GetUserToken caller His.NextJS)
 *  rồi gọi kèm `Authorization: Bearer <token>` (xem getMenuListbyAppId dưới đây).
 *  Các hàm còn lại vẫn BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetAppMenuList
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2226 (partial-fix178, đảo lọc lặng dot-2116; mẫu
// web-base-hosp dot-2188): spec .NET trực tiếp HIS.BaseAPI
// SystemController — GetMenuList (cs:45) + GetMenuListbyAppId
// (cs:81) trả BusResult<List<SysModuleVO>>, GetRegAppList (cs:148)
// BusResult<List<AuthAppVO>>; phần tử dựng từ query SqlSugar +
// Mapster Adapt (SysConfigDmnService.GetMenuList cs:180/
// GetMenuListbyAppId cs:52, AppManageDmnService.GetRegAppList
// cs:29) nên luôn là object VO, không bao giờ null/số/chuỗi/
// mảng/bool. Lọc lặng (dot-2116) biến payload lệch spec thành
// menu/ứng dụng thiếu dòng giả thành công. Nay fail-closed:
// dòng rác ném lỗi để caller hiện lỗi tường minh (route
// /api/menu catch 502, /module ErrorState, trang chủ +
// connection-status allSettled rejected). Rỗng thật [] giữ
// nguyên; không siết tầng field trong vòng này (normalizeMenuNode
// vẫn chuẩn hóa field menu như cũ).
// (dot-2354: record lỏng đã gỡ hẳn khi caller cuối
// GetRegAppList khóa schema typed — xem dưới.)

// dot-2226: riêng menu, controller trả Data = list != null ?
// list.Adapt<List<SysModuleVO>>() : null với code SUCCESS
// (SystemController.cs:52,88) — service trả null/default khi
// 0 module hợp lệ / vai trò không có module nào
// (SysConfigDmnService.cs:83,189,207,237), tức null là rỗng
// thật theo spec, không phải lỗi. Trước đây null ném vỡ thành
// lỗi/502 giả; nay null -> [], dòng rác vẫn fail.
// GetRegAppList không có nhánh null (Adapt từ GetByWhere list,
// AppManageDmnService.cs:29-33) nên mảng strict typed riêng ở
// dot-2354 dưới đây.
// dot-2339 (verify331 partial-fix291, mirror web-cis dot-2338 /
// web-base-web dot-2337 / web-base-hosp dot-2336 / mobile
// dot-2335): menu còn record lỏng — dòng {}/thiếu/trắng/sai
// kiểu lọt thành "N mục" giả ở page/connection-status
// (getMenuList chỉ dùng .length qua allSettled), bảng /module
// dedupe theo id rỗng, node rác ở /api/menu
// (getMenuListbyAppId -> normalizeMenuNode nuốt sai kiểu,
// catch -> 502). Spec .NET trực tiếp cho caller riêng web-emr:
// getMenuList -> GetMenuList (JWT dịch vụ, enrich vai trò
// BuildLoginStatusOpr, ValidLimit:true) + getMenuListbyAppId
// -> GetMenuListbyAppId (JWT user thật, MenuAppId=EMR,
// ValidLimit:true); không có getAppMenuList consumer.
// SystemController.cs SUCCESS Data=list!=null?
// Adapt<List<SysModuleVO>>:null; SysConfigDmnService trả
// default/null khi 0 module/roleIdList null/vai trò không có
// module -> Data=null genuine empty giữ nullable->[],
// validLimit lọc zt=="1" nhưng zt='0' vẫn hợp lệ theo cột,
// không siết enum. SysModuleVO 13 field string? (px int?);
// SysModuleEntity Id PK + Name [Required], IEntity zt
// [Required] -> id/name/zt reqStr. OrganizeId cột DB
// nullable, service query OrganizeId==null (dùng chung),
// probe read-only Sys_Module 58 dòng (kế thừa dot-2336):
// Id/Name/zt null/trắng 0/58, OrganizeId null 45 + trắng 1
// -> 9 field còn lại strictNullable (null/thiếu/trắng giữ,
// sai kiểu fail), px Int32 nullable, passthrough. [] rỗng
// thật giữ nguyên, đường 401 JWT-gated không đổi; reject
// hiện lỗi tường minh, không vỡ trang.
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

// dot-2354 (verify346 partial-fix306, mirror web-or dot-2348 /
// web-herp dot-2350 / web-base-hosp dot-2351 / web-base-web
// dot-2352 / web-cis dot-2353, đối chiếu caller riêng web-emr):
// GetRegAppList còn record lỏng ở caller DUY NHẤT svc
// getRegAppList — consumer trang chủ page.tsx +
// /api/connection-status (allSettled, chỉ đọc .length) nên
// dòng {}/thiếu danh tính/sai kiểu thành "N ứng dụng" giả. Đã
// kiểm tra: web-emr KHÔNG có đường catalog /api/applications
// lỏng như base-hosp/base-web (không tồn tại route đó,
// catalog.ts/common-catalog.ts không gọi GetRegAppList) nên
// chỉ đóng một đường này. Spec trực tiếp: SystemController.cs
// GetRegAppListAsync cs:147-152 SUCCESS vô điều kiện Data=data;
// AppManageDmnService.GetRegAppList cs:29-33
// GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng thật [],
// Data=null KHÔNG genuine empty (khác menu dot-2339).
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

// dot-2224 (partial-fix176, đảo lọc lặng dot-2118; mẫu typedRows
// dot-2222): spec .NET trực tiếp HIS.BaseAPI — mọi endpoint dùng
// helper này trả BusResult<List<Entity/VO>>: GetMediUsageList
// List<DrugUsageEntity> + GetDrugFormulationUsageList
// List<DrugFormulationUsageVO> + GetsysNationalityList/
// GetsysNationList (SystemController.cs:162,174,115,126), OrgList
// List<SysOrgVo> + GetsysStaffDutyList/GetsysDepartList/
// GetsysPatiAreaList (OrgServiceController.cs:41,59,75,91),
// GetSysUserPage rows List<SysUserVO> (SysUserController.cs:28);
// catalog fetchCatalog dùng chung helper này. Phần tử luôn là
// object entity/VO dựng từ query service, không bao giờ null/số/
// chuỗi/mảng/bool. Field danh tính bắt buộc theo entity:
// DrugUsageEntity yfId [SugarColumn(IsPrimaryKey)] + yfCode/yfmc
// string (DrugUsageEntity.cs:13-22), SysDepartmentEntity Id
// IsPrimaryKey (SysDepartmentEntity.cs:15-16), SysUserVEntity
// Id/TopOrganizeId/Account [Required] (SysUserVEntity.cs:19-32);
// SysOrgVo/DrugFormulationUsageVO + schema catalog mọi field
// nullable/optional đã qua guard nullable*/opt* (dot-2074/2077/
// 2078) nên dòng hợp lệ không bao giờ trượt rowSchema. Lọc lặng
// (dot-2118) biến payload lệch spec thành danh sách thiếu dòng giả
// thành công (cách dùng thuốc/khoa/tổ chức/người dùng/danh mục mất
// dòng không dấu vết). Nay fail-closed tường minh: bất kỳ dòng
// lệch nào cũng ném lỗi để route BFF trả 502 / allSettled hiện lỗi
// sẵn có. Rỗng thật [] giữ nguyên (catalog fetchCatalog
// .nullable() đã đóng ở dot-2264, GetSysUserPage rows đã
// strict ở dot-2263, total safe-int + slice ở dot-2266 dưới
// đây); không siết tầng field trong vòng này. Record lỏng
// passthrough (menu/ứng dụng) đã fail-closed ở dot-2226, khóa
// typed menu dot-2339 + ứng dụng dot-2354.
export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
// dot-2307 (partial-fix259, đóng residual verify298; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 svc .extend()
// không chạm shared-types): đường svc getDepartList gọi CÙNG
// endpoint GetsysDepartList (OrgServiceController.cs:75-82,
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
// service không lọc zt. Đường catalog DepartSchema (catalog.ts)
// là residual riêng của vòng này, đã đóng ở dot-2317.
// dot-2323 (partial-fix275, verify315; họ web-base-hosp
// dot-2320 + web-base-web dot-2321 + web-cis dot-2322): đóng
// residual dot-2307 để lại — schema trên mới khai 13/20 field
// entity, creatorCode/createTime/lastModifyTime/
// lastModifierCode/px/iscz/ybksbm2 passthrough không validate
// trong khi catalog DepartSchema dot-2317 cùng portal đã đủ
// 20/20. Spec đối chiếu trực tiếp: OrgServiceController.cs:
// 74-83 SUCCESS vô điều kiện Data=List<SysDepartmentEntity>
// đầy đủ 20 field; SysDepartmentDmnService.cs:22-25
// FindAllWithAttr không lọc zt/org; entity Center
// CreatorCode String (cs:61) + CreateTime DateTime (cs:66)
// non-nullable, LastModifyTime DateTime? (cs:71),
// LastModifierCode String (cs:76), px Int32? (cs:81), iscz
// String (cs:101), ybksbm2 String (cs:106). Probe
// Sys_Department 18 dòng kế thừa dot-2315..2322:
// creatorCode/createTime cột NOT NULL null/trắng 0/18;
// lastModifyTime/lastModifierCode null 7/18, px/iscz/ybksbm2
// null 18/18 (cột YES nullable). Nay creatorCode/createTime
// reqStr (thiếu/null/trắng/sai kiểu fail-closed),
// lastModifyTime/lastModifierCode/iscz/ybksbm2
// strictNullableStr + px nullableInt (null/thiếu/trắng giữ,
// sai kiểu fail) — đủ 20/20 field, khớp catalog dot-2317;
// [] rỗng thật, zt='0', passthrough field lạ giữ nguyên.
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
export const SysUserVORowsSchema = baseApiTypedRows(SysUserVOSchema);

// dot-2263 (verify255): residual gốc "menu rows=null web-emr
// chưa rà" đã đóng từ dot-2226 — Data=null+SUCCESS là rỗng
// thật hợp lệ (SystemController.cs:52,88 + SysConfigDmnService
// .cs:83,189,207,237) và BaseApiMenuRowsSchema null->[] đã có
// test khóa, không sửa thừa. Residual kế tiếp cùng mẫu trong
// web-emr: getSysUserPage (trang chủ + probe connection-status,
// gọi 1/1) còn rows .nullable().optional() nên rows=null/thiếu
// kèm SUCCESS lọt thành trang người dùng rỗng giả. Spec .NET
// trực tiếp: SysUserController.cs:28-31 trả SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>; SysUserDmnService
// .cs:24,56-78 dựng pageData qua GetJoinOrderbyPageList, chỉ
// null-check phòng thủ trước ForEach (cs:74), return nguyên
// trạng — không nhánh nào gán rows=null/Data=null;
// BaseDmnService.cs:276-285 rows=result của ToPageListAsync
// (luôn List: rỗng thật []+total 0, trang vượt cuối []+total>0),
// total=totalNumber; PageResponse.cs:5,15 total int, rows T?
// nullable chỉ là khai báo kiểu generic. Cùng kết luận lib/users
// .ts (SysUserPageDataSchema rows mảng strict) + web-cis
// dot-2262. Nay rows bắt buộc là mảng: null/thiếu/rác ->
// ApiClient BAD_SCHEMA, caller allSettled hiện lỗi tường minh.
// dot-2266 (verify258): đóng residual còn lại của dot-2263 —
// total mới int().nonnegative() (chưa safe-int) và rows.length
// chưa khớp slice. Spec .NET trực tiếp chứng minh cả hai
// invariant: PageResponse.cs:5 total là C# int, gán từ
// RefAsync<int> totalNumber đếm của ToPageListAsync
// (BaseDmnService.cs:278,284-285) nên luôn safe-int >= 0;
// rows là slice ToPageListAsync(PageIndexOffset(offset,limit),
// limit, totalNumber) với PageIndexOffset cs:367-374 =
// offset>0&&limit>0 ? offset/limit+1 : 1, nên
// rows.length = clamp(total-(pageIndex-1)*limit, 0, limit)
// đúng cửa sổ offset/limit đã gửi (SysUserDmnService.cs:56
// truyền thẳng request.offset/limit; SysUserController.cs:
// 28-31 SUCCESS vô điều kiện). Mẫu lib/users.ts
// SysUserPageDataSchema + web-or dot-2261. Nay total
// safe-int nonnegative + superRefine slice: total sai kiểu/
// âm/lẻ/unsafe (kể cả Infinity/NaN/chuỗi) hoặc rows.length
// lệch slice -> BAD_SCHEMA, caller allSettled (trang chủ +
// connection-status) hiện lỗi tường minh thay tổng/trang giả.
// Rỗng thật []+0, trang vượt cuối []+total>0 (offset>=total),
// trang cuối partial và field nullable trong dòng
// (SysUserVOSchema) giữ nguyên; offset/limit ngoài safe-int
// fail tường minh, không đoán cửa sổ.
export function SysUserPageSchema(offset: number, limit: number) {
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

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (EMR không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT) ----
 * Các hàm dưới đây (trừ getMenuListbyAppId, đã mở ở dot-54) chỉ dùng để
 * PROBE trạng thái thật (route /api/connection-status) — không bịa dữ liệu
 * từ lỗi 401. BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. */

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
  // dot-2266: schema kiểm đúng cửa sổ offset/limit đã gửi vendor
  // (total safe-int, rows đúng slice PageIndexOffset).
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserPageSchema(req.offset, req.limit), await svcAuth(operator));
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
 * Menu thật theo ứng dụng — ĐÃ MỞ KHÓA ở dot-54 (#59, phần admin).
 * - Gọi `POST api/System/GetMenuListbyAppId` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Controller bắt buộc `OrganizeId` ở mức request + `Data.UserId` — cả hai lấy
 *   từ session server-side của operator (CheckPwd đã verify), KHÔNG BAO GIỜ lấy
 *   UserId từ client/body request. Envelope AppId = AppId của portal này
 *   (`CIS`/`EMR`, đọc từ env BASE_API_APP_ID qua baseApiAppId()).
 * - Đã probe sống 2026-12-13: CIS → code 10000, 69 node; EMR → code 10000,
 *   17 node; tất cả zt=1. Endpoint chỉ dùng được với user HospAdmin và trả
 *   toàn bộ module zt=1, KHÔNG lọc theo role — menu theo role cho user thường
 *   cần #62 (BuildLoginStatusOpr → GetMenuList, chưa probe).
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
  return raw.map(normalizeMenuNode);
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, schema typed AuthAppVO dot-2354. */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator));
}
