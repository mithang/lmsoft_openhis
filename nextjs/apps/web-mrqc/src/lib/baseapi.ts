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
import {
  callWithServiceToken,
  callWithUserToken,
  edgeTrimmedIdentityFieldOrNull,
  normalizedIdentityCodeList,
  normalizedIdentityFieldOrNull,
  normalizedIdentityText,
  normalizedRoleIdList,
  normalizedUserOrganizeId,
} from './user-token';
import { SysItemExtendRowsSchema, type SysItemExtendRow } from './clients-data';
import { normalizeMenuNode, type MenuNode } from './menu';
import { hasNonNullSecretField, rejectSecretFields } from './secret-guard';
import { stripPayload } from './strip-payload';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal MRQC.
 * Sao theo mẫu web-sample (Phase 0), đổi AppId mặc định sang MRQC
 * (AppId này đã verify live: CheckPwd với AppId=MRQC trả 10000 cho 000000).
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
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList, ...
 *  ĐÃ MỞ dot-54 (#59, phần admin): POST api/system/GetMenuListbyAppId
 *  (getMenuListbyAppId — JWT theo user thật, xem cuối file). Các hàm còn lại
 *  vẫn BLOCKED cho tới khi có vòng mở tương tự.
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
// dot-2237 (partial-fix189, đảo lọc lặng dot-2116/2118): spec .NET
// trực tiếp HIS.BaseAPI — GetMenuList BusResult<List<SysModuleVO>>
// (SystemController.cs:45), GetMenuListbyAppId cùng kiểu (cs:81),
// GetRegAppList BusResult<List<AuthAppVO>> (cs:148, service
// AppManageDmnService.cs:29-32 Adapt từ query zt="1", không nhánh
// null), GetMediUsageList List<DrugUsageEntity> (cs:162),
// GetDrugFormulationUsageList List<DrugFormulationUsageVO> (cs:174),
// OrgList List<SysOrgVo> (OrgServiceController.cs:41),
// GetsysDepartList List<SysDepartmentEntity> (cs:75), GetSysUserPage
// rows List<SysUserVO> (SysUserController.cs:28). Phần tử luôn là
// object entity/VO dựng từ query service/Adapt, không bao giờ
// null/số/chuỗi/mảng/bool; field danh tính bắt buộc theo rowSchema
// hiện có (DrugUsage yfId/yfCode/yfmc, SysDepartment id, SysUserVO
// id/topOrganizeId/account) còn SysOrgVo/DrugFormulationUsageVO mọi
// field nullable/optional qua guard cũ nên dòng hợp lệ không trượt.
// Lọc lặng biến payload lệch spec thành danh sách thiếu dòng giả
// thành công. Nay fail-closed: dòng rác ném lỗi để caller hiện lỗi
// tường minh (trang chủ/connection-status allSettled rejected,
// /chon-co-so panel lỗi, /api/menu lỗi thay menu thiếu node). Rỗng
// thật [] giữ nguyên; riêng GetSysUserPage rows
// .nullable()/.optional() còn sót ở caller svc đã đóng ở dot-2279
// (SysUserSvcPageSchema dưới đây); không siết tầng field ngoài
// rowSchema hiện có.
// (dot-2356: record lỏng đã gỡ hẳn khi caller cuối
// GetRegAppList khóa schema typed — xem dưới.)

// dot-2237: riêng menu, CẢ HAI endpoint MRQC dùng đều trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null với
// code SUCCESS (SystemController.cs:52 GetMenuList, cs:88
// GetMenuListbyAppId) — service trả null/default khi 0 module hợp
// lệ / vai trò không có module nào (SysConfigDmnService.cs:83
// GetMenuListbyAppId query rỗng, cs:189/207/237 GetMenuList), tức
// null là rỗng thật theo spec, không phải lỗi. Trước đây null ném
// vỡ thành lỗi giả; nay null -> [], dòng rác vẫn fail.
// GetRegAppList không có nhánh null (Adapt từ GetByWhere list,
// AppManageDmnService.cs:29-33) nên mảng strict typed riêng ở
// dot-2356 dưới đây.
// dot-2342 (verify334 partial-fix294, mirror web-mrms dot-2341 /
// web-herp dot-2340 / web-emr dot-2339 / web-cis dot-2338 /
// web-base-web dot-2337 / web-base-hosp dot-2336 / mobile
// dot-2335): menu còn record lỏng — dòng {}/thiếu/trắng/sai
// kiểu lọt thành "N mục menu" giả ở page.tsx + "N mục"/
// reachable giả ở /api/connection-status (getMenuList chỉ dùng
// .length qua allSettled), node rỗng ở /api/menu
// (normalizeMenuNode). Spec .NET trực tiếp cho caller riêng
// web-mrqc: HAI caller — getMenuList -> GetMenuList (JWT dịch
// vụ svcAuth, enrich vai trò BuildLoginStatusOpr,
// ValidLimit:true) và getMenuListbyAppId ->
// GetMenuListbyAppId (JWT user thật getUserToken,
// MenuAppId=baseApiAppId()); không có getAppMenuList consumer.
// SystemController.cs SUCCESS cả hai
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
// giữ nguyên, đường 401 không đổi; reject hiện lỗi tường
// minh qua allSettled/502, không vỡ trang.
// mrqc r4 s4: họ dòng BaseAPI (menu/ứng dụng/khoa/người dùng svc/
// tổ chức/cách dùng thuốc) đã strict field danh tính nhưng còn
// passthrough hoặc strip-unknown ở field lạ — field bí mật
// non-null (apiKey/authorization/cookie/sessionId/client_secret/
// privateKey/credential..., mọi hoa-thường/dấu phân cách, kể cả
// ''/0/false/[]) lọt passthrough rồi qua stripPayload (denylist
// hẹp không phủ các tên này) hoặc bị strip thầm ở họ
// strip-unknown/wrapper trang, thay vì báo payload lệch spec.
// Riêng SysUserVO vendor trả userPassword/userSecretkey=null
// thật — non-null là lệch spec. Nay bí mật non-null mọi cấp
// (lồng object/mảng/chuỗi JSON lồng tối đa 5 lớp mã hóa, vượt
// giới hạn fail-closed như stripPayload) fail tường minh để
// caller hiện lỗi (allSettled/502); bí mật null/thiếu và
// []/0/null/false nghiệp vụ thật giữ nguyên, extra lành tính
// của họ passthrough giữ, output họ strip-unknown không đổi.
// mrqc r6 s4: đồng bộ secret-guard.ts — thêm bearer/jwt/
// passphrase/hmac/signingKey/encryptionKey/masterKey/authKey và
// chuẩn hóa Unicode key (normalizeSecretKey dùng chung); thêm
// allowTopKeys cho field gốc hợp lệ cấp trên cùng (UserIdentity
// Token/TokenType), bí mật lồng cấp sâu hơn vẫn chặn.
// mrqc r7 s4: bỏ bản sao guard kiểm trên OUTPUT (superRefine) —
// field khai báo transform nullableStr/nullableBoolFlag/
// nullableAnyInt (SysUserVO name/gh/locked..., SysOrgVo name,
// DrugUsage py/px, DrugFormulation jxCode) nuốt object/mảng chứa
// bí mật lồng thành null trước khi guard output chạy. Nay dùng
// rejectSecretFields/hasNonNullSecretField dùng chung của
// secret-guard.ts kiểm INPUT gốc bằng pipe như vòng 5.
/** Họ strip-unknown: kiểm bí mật trên payload gốc rồi strip extra như cũ. */
function secretGuardedStripRow<S extends z.ZodObject<z.ZodRawShape>>(schema: S) {
  const keys = Object.keys(schema.shape);
  return rejectSecretFields(schema.passthrough()).transform((v): z.output<S> => {
    const row = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      if (key in row) out[key] = row[key];
    }
    return out as z.output<S>;
  });
}

const menuReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field menu bắt buộc không được trắng');
const menuStrictNullableStr = z.string().nullable().optional();
export const SysModuleRowSchema = rejectSecretFields(
  z.object({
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
    }).passthrough(),
);
export const BaseApiMenuRowsSchema = z
  .array(SysModuleRowSchema)
  .nullable()
  .transform((rows) => rows ?? []);

// dot-2356 (verify348 partial-fix308, mirror web-or dot-2348 /
// web-herp dot-2350 / web-base-hosp dot-2351 / web-base-web
// dot-2352 / web-cis dot-2353 / web-emr dot-2354 / web-mrms
// dot-2355, đối chiếu caller riêng web-mrqc): GetRegAppList còn
// record lỏng ở caller DUY NHẤT svc getRegAppList (postParsed +
// stripPayload) — consumer trang chủ page.tsx ("N ứng dụng") +
// /api/connection-status (allSettled, chỉ đọc .length) nên dòng
// {}/thiếu danh tính/sai kiểu thành số giả. Đã kiểm tra:
// web-mrqc KHÔNG có đường catalog /api/applications lỏng như
// base-hosp/base-web (không tồn tại route đó; "catalog" chỉ là
// comment catalog chặn lib/blocked) nên chỉ đóng một đường này.
// Spec trực tiếp: SystemController.cs GetRegAppListAsync
// cs:147-152 SUCCESS vô điều kiện Data=data; AppManageDmnService
// .GetRegAppList cs:29-33 GetByWhere(zt='1')
// Adapt<List<AuthAppVO>> -> rỗng thật [], Data=null KHÔNG
// genuine empty (khác menu dot-2237). AuthAppVO 6 field:
// AuthId/AppId/AppName/Domain string? Nullable:False, Host
// string? Nullable:True, AuthType int? Nullable:True. Probe
// SELECT read-only kế thừa Sys_Auth_App 12 dòng zt='1':
// AuthId/AppId/AppName null/trắng 0/12 nhưng Domain trắng thật
// 8/12, Host trắng 12/12, AuthType 1..2 -> authId/appId/appName
// reqStr non-blank, domain string bắt buộc có mặt (trắng hợp lệ
// thật), host strictNullable, authType Int32 nullable (không
// siết enum 1/2, cột int legacy), passthrough. []/domain-host
// trắng thật/401 giữ nguyên; reject hiện lỗi tường minh qua
// allSettled.
const regAppReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field ứng dụng bắt buộc không được trắng');
export const AuthAppRowSchema = rejectSecretFields(
  z
    .object({
      authId: regAppReqStr,
      appId: regAppReqStr,
      appName: regAppReqStr,
      domain: z.string(),
      host: z.string().nullable().optional(),
      authType: z.number().int().min(-2147483648).max(2147483647).nullable().optional(),
    })
    .passthrough(),
);
export const BaseApiRegAppRowsSchema = z.array(AuthAppRowSchema);

export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(secretGuardedStripRow(DrugUsageSchema));
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(
  secretGuardedStripRow(DrugFormulationUsageSchema),
);
export const SysOrgVoRowsSchema = baseApiTypedRows(secretGuardedStripRow(SysOrgVoSchema));
// dot-2309 (partial-fix261, đóng residual verify300; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 + web-emr dot-2307
// + web-herp dot-2308 svc .extend() không chạm shared-types):
// đường svc getDepartList gọi CÙNG endpoint GetsysDepartList
// (OrgServiceController.cs:75-82, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện) → SysDepartmentDmnService.GetList
// (cs:22-25) → FindAllWithAttr không lọc zt/OrganizeId (keyword
// bị bỏ qua), Data=List<SysDepartmentEntity> đầy đủ field
// (không subset). Entity SysDepartmentEntity.cs không
// [Required], Id/OrganizeId/TopOrganizeId/Name/Code/zt String
// non-nullable (cs:16,21,26,36,41,86), mzzybz Int32 (cs:51),
// yjbz Boolean (cs:56); ParentId/py/zxks/ybksbm/zlks String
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
// dot-2327 (partial-fix279, verify319; họ web-base-hosp
// dot-2320 + web-base-web dot-2321 + web-cis dot-2322 +
// web-emr dot-2323 + web-herp dot-2324 + web-mrms dot-2325):
// đóng residual dot-2309 để lại — schema trên mới khai 13/20
// field entity, creatorCode/createTime/lastModifyTime/
// lastModifierCode/px/iscz/ybksbm2 passthrough không validate.
// Spec đối chiếu trực tiếp: OrgServiceController.cs:74-83
// SUCCESS vô điều kiện Data=List<SysDepartmentEntity> đầy đủ
// 20 field; SysDepartmentDmnService.cs:22-25 FindAllWithAttr
// không lọc zt/org; entity Center CreatorCode String (cs:61)
// + CreateTime DateTime (cs:66) non-nullable, LastModifyTime
// DateTime? (cs:71), LastModifierCode String (cs:76), px
// Int32? (cs:81), iscz String (cs:101), ybksbm2 String
// (cs:106). Probe Sys_Department 18 dòng kế thừa
// dot-2315..2325: creatorCode/createTime cột NOT NULL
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
  rejectSecretFields(SysDepartmentSchema.extend({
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
  })),
);
// dot-2279 (partial-fix231, verify271; mẫu đã đóng web-or
// dot-2261, web-cis dot-2262, web-emr dot-2263, web-base-web
// dot-2276, web-herp dot-2277, web-mrms dot-2278): bản sao svc
// getSysUserPage ở web-mrqc còn rows .nullable().optional() + danh
// tính z.string() trắng lọt + total chưa safe-int + không kiểm
// slice. Đường user-token users.ts đã strict từ dot-2259
// (SysUserPageDataSchema) — đây là bản sao svc (JWT dịch vụ) còn
// sót, cùng endpoint/spec. Spec .NET trực tiếp:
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
  rejectSecretFields(
    SysUserVOSchema.extend({
      id: sysUserIdentityStr,
      topOrganizeId: sysUserIdentityStr,
      account: sysUserIdentityStr,
    }),
  ),
);

/**
 * dot-2279: payload trang người dùng đường svc — total C# int
 * (safe-int nonnegative), rows bắt buộc mảng đúng slice theo
 * PageIndexOffset của cửa sổ offset/limit đã gửi vendor; lệch spec
 * ném BAD_SCHEMA để caller (trang chủ Promise.allSettled hiện lỗi
 * tường minh, /api/connection-status reachable:false) thay tổng
 * giả. offset/limit ngoài safe-int fail tường minh, không đoán
 * cửa sổ.
 */
export function SysUserSvcPageSchema(offset: number, limit: number) {
  // mrqc r7 s4: rejectSecretFields kiểm INPUT gốc (cấp trên + dòng
  // lồng) bằng pipe; superRefine dưới chỉ còn kiểm cửa sổ slice
  // trên output, transform cuối strip extra như output cũ.
  return rejectSecretFields(
    z
    .object({
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
      rows: SysUserVORowsSchema,
    })
    .passthrough()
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
    })
    .transform(({ total, rows }) => ({ total, rows })),
  );
}

let _client: { baseUrl: string; api: ApiClient } | null = null;
export function baseApi(): ApiClient {
  // Vòng 55 S1 (residual vòng 52): ApiClient khóa theo
  // BASE_API_URL hiện tại như client AuthCenter vòng 42 và
  // Redis SSO vòng 52 — singleton `??=` cũ giữ baseUrl lần đầu
  // nên đổi host BaseAPI trong lúc tiến trình còn chạy thì mọi
  // gọi vẫn đi host cũ (gồm CheckPwd mang MD5 mật khẩu và các
  // gọi kèm JWT dịch vụ/JWT user thật), gỡ hẳn BASE_API_URL
  // cũng không fail-closed vì đường cache-hit không đọc env.
  // Nay đọc cấu hình trước khi xét client đã tạo (thiếu thì
  // baseApiUrl() ném, fail-closed); đổi host thì tạo client
  // mới, cùng host dùng lại một client.
  const baseUrl = baseApiUrl();
  if (_client?.baseUrl !== baseUrl) {
    _client = {
      baseUrl,
      api: new ApiClient({ baseUrl, timeoutMs: 15000, maxRetries: 1 }),
    };
  }
  return _client.api;
}

/**
 * dot-2079: ApiClient.post<T>(schema: z.ZodType<T>) suy T từ kiểu INPUT
 * của schema. Schema guard shared-types dot-2077/2078 transform
 * unknown -> boolean/string (isRoot/isAdministrator/userId/name...) nên
 * T thành unknown/{} và build MRQC vỡ dù runtime đúng: ApiClient
 * safeParse bằng chính schema đó rồi trả parsed data, tức kiểu OUTPUT
 * mới là kiểu thật. Wrapper cục bộ này khôi phục z.output<S> cho mọi
 * call BaseAPI của MRQC. dot-2085: ApiClient.post đã output-type
 * ZodType<T, Def, unknown> (dot-2081) nên bỏ nốt cast trong wrapper.
 */
async function postParsed<S extends z.ZodTypeAny>(
  path: string,
  body: unknown,
  schema: S,
  opts?: { headers?: Record<string, string> },
): Promise<z.output<S>> {
  return baseApi().post(path, body, schema, opts); // dot-2085: post output-type dot-2081, bỏ cast
}

function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: data };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return postParsed('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (MRQC không có luồng QC nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  // dot-1361: strip field kỹ thuật/credential thừa khỏi response đọc.
  return stripPayload(await postParsed('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema));
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return stripPayload(await postParsed('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema));
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

export async function buildLoginStatusOpr(userId: string) {
  return postParsed('/api/login/BuildLoginStatusOpr', envelope(userId), OperatorModelSchema);
}

// mrqc r2 s4: GetUserInfo gốc trả BusResult<UserIdentity> (object
// danh tính từ cache, LoginController.cs:81-89); z.unknown() cũ +
// kiểm non-null cho SUCCESS+false/0/''/[] thành "có danh tính" giả.
// Chỉ object thật mới qua, lệch spec ném BAD_SCHEMA -> false ở dưới.
// mrqc r6 s4: object trần còn cho {}/toàn null-trắng/{locked:false}
// thành danh tính giả và field bí mật lạ lọt passthrough. Spec gốc
// UserIdentity.cs/Identity.cs: AppId/TokenType/Token/UserId/UserCode/
// UserName/Account/SignalConnId/OrganizeId/TopOrganizeId string?,
// MustChangePassword bool. Nay field gốc có mặt phải đúng kiểu
// (null/thiếu giữ), ít nhất một trong UserId/UserCode/Account
// (camel/Pascal) không trắng mới là danh tính thật, Token/TokenType
// cấp trên cùng là field gốc hợp lệ duy nhất được giữ, bí mật lạ
// non-null mọi cấp fail; extra lành tính passthrough như cũ.
const USER_IDENTITY_STRING_KEYS = [
  'appId', 'AppId', 'tokenType', 'TokenType', 'token', 'Token',
  'userId', 'UserId', 'userCode', 'UserCode', 'userName', 'UserName',
  'account', 'Account', 'signalConnId', 'SignalConnId',
  'organizeId', 'OrganizeId', 'topOrganizeId', 'TopOrganizeId',
] as const;
// MustChangePassword chứa mảnh 'password' nhưng là cờ bool gốc
// (kiểu kiểm chặt ở dưới) nên cũng thuộc allowlist cấp trên cùng.
const USER_IDENTITY_ALLOW_TOP = [
  'token', 'Token', 'tokenType', 'TokenType',
  'mustChangePassword', 'MustChangePassword',
] as const;
export const UserIdentitySchema = z
  .object({})
  .passthrough()
  .superRefine((data, ctx) => {
    const row = data as Record<string, unknown>;
    const bad = (message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if (hasNonNullSecretField(row, USER_IDENTITY_ALLOW_TOP)) {
      bad('dữ liệu BaseAPI chứa field bí mật không hợp lệ');
    }
    for (const key of USER_IDENTITY_STRING_KEYS) {
      const v = row[key];
      if (v !== undefined && v !== null && typeof v !== 'string') {
        bad('field danh tính người dùng không đúng định dạng');
        break;
      }
    }
    for (const key of ['mustChangePassword', 'MustChangePassword'] as const) {
      const v = row[key];
      if (v !== undefined && v !== null && typeof v !== 'boolean') {
        bad('field danh tính người dùng không đúng định dạng');
        break;
      }
    }
    const hasIdentity = ['userId', 'UserId', 'userCode', 'UserCode', 'account', 'Account'].some(
      (key) => typeof row[key] === 'string' && (row[key] as string).trim().length > 0,
    );
    if (!hasIdentity) bad('dữ liệu danh tính người dùng thiếu mã định danh');
  });

export async function getUserInfoByToken(accessToken: string): Promise<boolean> {
  try {
    await postParsed('/api/login/GetUserInfo', envelope({ access_token: accessToken }), UserIdentitySchema);
    return true;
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

/**
 * Vòng 11 S1 (residual vòng 10): `topOrganizeId || organizeId ||
 * demo` cũ cho mã toàn khoảng trắng/ký tự vô hình (truthy) vào
 * thẳng envelope, trong khi getServiceToken chuẩn hóa mã trắng
 * thành '' và trim mã thật — envelope lệch tổ chức với JWT
 * (backend nhận OrganizeId trắng, vd GetsysDepartList trắng ->
 * FAIL), và mã cấp trên trắng chặn mất organizeId thật cấp
 * dưới. Nay chuẩn hóa bằng đúng luật isBlankIdentityText +
 * trim của đường token: cấp trên thật -> cấp dưới thật -> demo,
 * envelope và token luôn cùng một mã.
 *
 * Vòng 15 S1 (residual vòng 14): dùng chung
 * normalizedIdentityText thay cho isBlankIdentityText + trim
 * — mã bẩn ký tự vô hình/điều khiển ở GIỮA chuỗi
 * ('org<ZWSP>1') trước đây không trắng nên vào thẳng
 * envelope trong khi getServiceToken vòng 14 chuẩn hóa mã
 * đó thành '' (envelope lệch tổ chức với JWT) và mã cấp
 * trên bẩn chặn mất organizeId sạch cấp dưới. Nay mã bẩn
 * giữa chuỗi coi như không hợp lệ, lùi cấp dưới sạch rồi
 * demo; KHÔNG strip giữa chuỗi để gộp lookalike thành mã
 * thật. Envelope và token luôn cùng một mã đã chuẩn hóa.
 */
function svcOrganizeId(operator?: SvcOperatorContext | null): string {
  // Vòng 63 S1 (residual vòng 62): bỏ fallback tổ chức demo —
  // menu/qc route đã 401 khi phiên thiếu tổ chức (vòng 61/62),
  // envelope demo chỉ còn che phiên hỏng thành dữ liệu tổ chức
  // khác ở trang chủ/connection-status/chon-co-so/thông tin cá
  // nhân. Dùng chung normalizedUserOrganizeId: top thật thắng,
  // trắng/vô hình/bẩn lùi organizeId sạch, cả hai thiếu -> ''
  // và chốt svcPostParsed vòng 64 ném fail-closed trước
  // upstream (trừ getUserOrgList mục 44) thay vì dữ liệu demo.
  return normalizedUserOrganizeId({
    topOrganizeId: operator?.topOrganizeId,
    organizeId: operator?.organizeId,
  });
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

/**
 * Vòng 54 S1 (nối wrapper vòng 53 vào caller thật): mọi gọi
 * BaseAPI bằng JWT dịch vụ cache đi qua callWithServiceToken —
 * token chết phía máy chủ (401/INVALIDTOKEN/TOKEN_IS_EXPIRED,
 * action chưa được xử lý) thì hủy đúng token hỏng, xin lại và
 * thử lại đúng 1 lần, kể cả đường ghi SwithOrg; lỗi khác giữ
 * nguyên không thử lại. OrganizeId khóa token tính một lần từ
 * cùng svcOrganizeId với envelope nên token/envelope không lệch
 * tổ chức ở cả hai lần thử.
 *
 * Vòng 64 S1 (residual vòng 63): envelope tổ chức rỗng vẫn lên
 * upstream kèm JWT mint cho tổ chức '' ở caller chưa guard
 * (probe trang chủ, getOrgList chon-co-so/thong-tin-ca-nhan,
 * enrich BuildLoginStatusOpr) dù route menu/qc đã 401
 * fail-closed vòng 61–63. Nay chốt trung tâm tại đây: tổ chức
 * phiên chuẩn hóa rỗng thì ném trước khi mint token/gọi
 * upstream, không fallback demo. Ngoại lệ duy nhất qua
 * opts.allowMissingOrg là getUserOrgList (mục 44: tra cơ sở
 * theo userId để phiên chưa có tổ chức chọn được cơ sở, như
 * switch-org không guard tổ chức hiện tại vì envelope mang cơ
 * sở đích đã kiểm).
 */
async function svcPostParsed<S extends z.ZodTypeAny>(
  operator: SvcOperatorContext | null | undefined,
  path: string,
  body: unknown,
  schema: S,
  opts?: { allowMissingOrg?: boolean },
): Promise<z.output<S>> {
  const organizeId = svcOrganizeId(operator);
  if (!organizeId && !opts?.allowMissingOrg) {
    throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  }
  return callWithServiceToken(organizeId, (token) =>
    postParsed(path, body, schema, { headers: { Authorization: `Bearer ${token}` } }),
  );
}

export async function getOrgList(operator?: SvcOperatorContext | null) {
  // organizeId/topOrganizeId là dữ liệu tường minh (chon-co-so/menu khớp org
  // hiện tại) — giữ; credential/field kỹ thuật khác vẫn strip.
  return stripPayload(
    await svcPostParsed(operator, '/api/organize/OrgList', svcEnvelope('', operator), SysOrgVoRowsSchema),
    ['organizeId', 'topOrganizeId'],
  );
}

/**
 * Vòng 18 S3 (mục 44 UserOrgChoose): danh sách cơ sở tài khoản
 * được chọn/chuyển tới, theo liên kết nhân viên của chính tài
 * khoản (BaseAPI GetMedicalOrganizeListByUserId bổ sung vòng
 * này, mẫu gốc GetMedicalOrganizeListByUserId) — khác OrgList
 * (mọi cơ sở dưới cơ sở gốc, chỉ để tra tên cơ sở hiện tại).
 * UserId lấy từ phiên server-side; phiên thiếu userId (chỉ có
 * userCode) thì không suy diễn được liên kết nhân viên nên
 * ném lỗi tường minh để trang hiện trạng thái lỗi thật.
 * Vòng 64 S1: ngoại lệ allowMissingOrg duy nhất của chốt
 * svcPostParsed — phiên chưa có tổ chức vẫn tra được danh
 * sách theo userId để chọn cơ sở (envelope rỗng trung thực,
 * không demo); getOrgList tra tên cơ sở hiện tại trên cùng
 * trang thì fail-closed như mọi probe svc khác.
 */
export async function getUserOrgList(operator: OperatorModel) {
  const userId = normalizedIdentityText(operator.userId);
  if (!userId) {
    throw new Error('Phiên đăng nhập thiếu mã người dùng nên chưa tra được danh sách cơ sở');
  }
  return stripPayload(
    await svcPostParsed(
      operator,
      '/api/organize/GetMedicalOrganizeListByUserId',
      svcEnvelope(userId, operator),
      SysOrgVoRowsSchema,
      { allowMissingOrg: true },
    ),
    ['organizeId', 'topOrganizeId'],
  );
}

/** Backend từ chối chuyển cơ sở (không có staff ở cơ sở đích / operator lệch). */
export class OrgSwitchRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrgSwitchRejectedError';
  }
}

/**
 * Vòng 18 S3 (mục 45 SwithOrg): chuyển cơ sở thật qua BaseAPI
 * api/login/SwithOrg — backend dựng lại OperatorModel theo cơ
 * sở đích (staff/vai trò/khoa của cơ sở đích, không có staff
 * thì FAIL). Envelope + JWT dịch vụ mang cơ sở ĐÍCH (cơ chế
 * envelope hiện có: svcOrganizeId ưu tiên topOrganizeId nên
 * context đích đặt cả hai trường = dstnOrgId). Operator trả về
 * phải cùng userId với phiên và organizeId đúng cơ sở đích
 * (không phân biệt hoa/thường như gốc) mới nhận; lệch là từ
 * chối, phiên cũ giữ nguyên. Chuẩn hóa phạm vi phiên:
 * organizeId = topOrganizeId = cơ sở đích — topOrganizeId của
 * phiên là trường phạm vi dữ liệu/envelope hiện có của portal
 * (login trực tiếp đặt từ Sys_User.TopOrganizeId, mọi route
 * lấy topOrganizeId làm OrganizeId, svcOrganizeId ưu tiên nó)
 * nên không đặt theo cơ sở đích thì dữ liệu vẫn ở cơ sở cũ.
 * Token/access_token backend có thể kèm bị loại trước khi vào
 * phiên; NeedChooseOrgFlag tắt vì đã chọn xong.
 */
export async function switchOrgOperator(
  operator: OperatorModel,
  dstnOrgId: string,
): Promise<OperatorModel> {
  const userId = normalizedIdentityText(operator.userId);
  const dstn = normalizedIdentityText(dstnOrgId);
  if (!userId) {
    throw new OrgSwitchRejectedError('Phiên đăng nhập thiếu mã người dùng nên chưa chuyển được cơ sở y tế');
  }
  if (!dstn) {
    throw new OrgSwitchRejectedError('Cơ sở y tế đích không hợp lệ');
  }
  const dstnContext: SvcOperatorContext = { organizeId: dstn, topOrganizeId: dstn };
  const next = await svcPostParsed(
    dstnContext,
    '/api/login/SwithOrg',
    svcEnvelope({ UserId: userId, DstnOrgId: dstn }, dstnContext),
    OperatorModelSchema,
  );
  const nextUserId = normalizedIdentityText(next.userId);
  const nextOrgId = normalizedIdentityText(next.organizeId);
  // Vòng 19 S4: userId GUID/tài khoản khớp không phân biệt
  // hoa/thường như cơ sở đích ở dưới và gốc SwithOrg
  // (OrdinalIgnoreCase) — backend trả GUID hoa khác phiên
  // không phải đổi người.
  if (!nextUserId || nextUserId.toLowerCase() !== userId.toLowerCase()) {
    throw new OrgSwitchRejectedError('Chuyển đổi cơ sở y tế thất bại: thông tin người dùng trả về không khớp phiên đăng nhập');
  }
  if (!nextOrgId || nextOrgId.toLowerCase() !== dstn.toLowerCase()) {
    throw new OrgSwitchRejectedError('Chuyển đổi cơ sở y tế thất bại: tài khoản chưa liên kết nhân viên tại cơ sở đích');
  }
  const clean: Record<string, unknown> = { ...(next as Record<string, unknown>) };
  delete clean.token;
  delete clean.access_token;
  delete clean.Token;
  delete clean.AccessToken;
  // Vòng 69 S1 (residual vòng 68): danh sách mã danh tính của
  // cơ sở đích chuẩn hóa trước khi nạp vào phiên như cửa adopt
  // SSO — spread thô cũ để mã trắng/bẩn giữa chuỗi/kẹp đệm/
  // trùng lặp của roleIdList/roleCodeList/yfbmCodeList nằm
  // trong snapshot. Null/thiếu giữ nguyên semantics vắng mặt.
  const cleanCodeList = (v: string[] | null | undefined) =>
    Array.isArray(v) ? normalizedIdentityCodeList(v) : v;
  // Vòng 72 S1 (residual vòng 69): trường danh tính vô hướng
  // của cơ sở đích chuẩn hóa trước khi nạp vào phiên như cửa
  // adopt SSO — spread thô cũ để staffId/userName/
  // departmentCode/appId kẹp đệm/trắng/bẩn giữa chuỗi nằm
  // trong snapshot. Trường chính userId/userCode/rygh chỉ bỏ
  // đệm hai đầu (bẩn giữa chuỗi giữ nguyên để chốt phiên vòng
  // 15/17 từ chối), trường phụ trắng/bẩn thành null
  // fail-closed; null/thiếu giữ nguyên semantics vắng mặt.
  const cleanPrimaryField = (v: string | null | undefined) =>
    v === undefined ? v : edgeTrimmedIdentityFieldOrNull(v);
  const cleanScalarField = (v: string | null | undefined) =>
    v === undefined ? v : normalizedIdentityFieldOrNull(v);
  return {
    ...(clean as OperatorModel),
    userId: cleanPrimaryField(next.userId),
    staffId: cleanScalarField(next.staffId),
    userCode: cleanPrimaryField(next.userCode),
    rygh: cleanPrimaryField(next.rygh),
    userName: cleanScalarField(next.userName),
    departmentCode: cleanScalarField(next.departmentCode),
    departmentName: cleanScalarField(
      (next as Record<string, unknown>).departmentName as
        | string
        | null
        | undefined,
    ),
    loginIPAddress: cleanScalarField(next.loginIPAddress),
    loginIPAddressName: cleanScalarField(next.loginIPAddressName),
    appId: cleanScalarField(next.appId),
    roleIdList: cleanCodeList(next.roleIdList),
    roleCodeList: cleanCodeList(next.roleCodeList),
    yfbmCodeList: cleanCodeList(next.yfbmCodeList),
    organizeId: nextOrgId,
    topOrganizeId: nextOrgId,
    needChooseOrgFlag: false,
  } as OperatorModel;
}

export async function getDepartList(operator?: SvcOperatorContext | null) {
  return stripPayload(
    await svcPostParsed(operator, '/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema),
  );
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
  // Chỉ dùng để đếm/probe (dashboard/connection-status); vẫn strip để
  // userPassword/userSecretkey/token thừa không lọt qua bất kỳ đường nào.
  // dot-2279: schema kiểm đúng cửa sổ offset/limit đã gửi vendor
  // (rows null/thiếu/slice lệch/danh tính trắng fail-closed). Caller
  // web-mrqc chỉ gọi cố định (1, 1, undefined, operator) ở trang chủ
  // + /api/connection-status (operator chỉ vào envelope/auth, không
  // đổi cửa sổ), và request đã strict qua OLPaginationSchema
  // (offset int nonnegative, limit int positive — page/rows hỏng
  // ném trước khi gửi) nên giữ nguyên semantics request, không thêm
  // fallback safePage/safeRows; factory nhận req.offset/req.limit
  // đã parse, đúng cửa sổ thực gửi. stripPayload giữ
  // organizeId/topOrganizeId như cũ.
  return stripPayload(
    await svcPostParsed(operator, '/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserSvcPageSchema(req.offset, req.limit)),
    ['organizeId', 'topOrganizeId'],
  );
}

/**
 * Vòng 57 S1: enrich operator qua BuildLoginStatusOpr bằng JWT
 * dịch vụ phải đối chiếu userId trả về với phiên trước khi dùng
 * vai trò/isRoot/khoa của nó — cùng chốt SwithOrg vòng 18/19
 * (chuẩn hóa hai đầu bằng normalizedIdentityText, so không phân
 * biệt hoa/thường). Trước đây getMenuList/
 * resolveOperatorDepartmentCode tin thẳng operator upstream:
 * trả về operator người khác (lệch/trắng userId) thì menu xin
 * theo vai trò/isRoot người khác và khoa phê duyệt đường ghi là
 * khoa người khác. Lệch/thiếu -> null để caller fail-closed
 * theo hợp đồng của mình (ném lỗi / trả khoa null), không dùng
 * một phần dữ liệu của operator không chứng minh được là phiên.
 *
 * Vòng 66 S1 (residual vòng 57): đối chiếu thêm tổ chức.
 * Endpoint BuildLoginStatusOpr không truyền staffOrganizeId
 * nên backend bỏ qua envelope tổ chức của phiên và dựng
 * operator theo staff duy nhất của user ở bất kỳ cơ sở nào
 * (vai trò/khoa theo cơ sở đó) — phiên mang tổ chức cũ sau
 * khi user chuyển cơ sở công tác thì vai trò/isRoot/khoa cơ
 * sở khác bị dùng dưới envelope tổ chức phiên, operator
 * thiếu cả hai mã tổ chức (backend thật luôn đặt
 * TopOrganizeId từ cấu hình) cũng được tin. Nay tập mã
 * {organizeId, topOrganizeId} đã chuẩn hóa của operator
 * enrich phải giao với tập mã của phiên (không phân biệt
 * hoa/thường như userId): phiên chỉ có cấp trên + staff cơ
 * sở con, phiên đã chuyển cơ sở (enrich top là cấp trên),
 * admin không staff (organizeId null, top khớp) giữ nguyên;
 * lệch hẳn/thiếu cả hai -> null như lệch userId.
 *
 * Vòng 67 S1 (residual vòng 66): giao tập mã vẫn cho staff
 * cơ sở anh em cùng cấp trên lọt khi phiên SSO đã mang
 * organizeId cụ thể của cơ sở con — enrich organizeId lệch
 * hẳn cơ sở phiên nhưng topOrganizeId khớp cấp trên chung
 * nên vai trò/isRoot/khoa cơ sở anh em bị dùng dưới envelope
 * tổ chức phiên (user đã chuyển cơ sở công tác, phiên chưa
 * hết hạn). Trường hợp này phân biệt được ở BFF: phiên có
 * organizeId thật mà enrich cũng mang organizeId thật khác
 * cơ sở phiên thì null như lệch userId, người dùng chuyển
 * cơ sở/đăng nhập lại để nạp đúng cơ sở. Phiên chỉ có cấp
 * trên (đăng nhập trực tiếp) và enrich organizeId null
 * (admin không staff, nhiều liên kết nhân viên chưa chọn cơ
 * sở) giữ nguyên như vòng 66. Residual còn lại: phiên chỉ
 * có cấp trên thì staff cơ sở anh em vẫn không phân biệt
 * được ở BFF — cần backend nhận staffOrganizeId từ envelope
 * mới đóng triệt để.
 */
async function enrichOperatorByUserId(
  operator: SvcOperatorContext,
  userId: string,
): Promise<OperatorModel | null> {
  const full = await svcPostParsed(
    operator,
    '/api/login/BuildLoginStatusOpr',
    svcEnvelope(userId, operator),
    OperatorModelSchema,
  );
  const returnedUserId = normalizedIdentityText(full.userId);
  if (!returnedUserId || returnedUserId.toLowerCase() !== userId.toLowerCase()) {
    return null;
  }
  const sessionOrgs = new Set(
    [operator.organizeId, operator.topOrganizeId]
      .map((v) => normalizedIdentityText(v).toLowerCase())
      .filter(Boolean),
  );
  const enrichedOrgs = [full.organizeId, full.topOrganizeId]
    .map((v) => normalizedIdentityText(v).toLowerCase())
    .filter(Boolean);
  if (!enrichedOrgs.some((org) => sessionOrgs.has(org))) return null;
  // Vòng 67 S1: phiên đã có cơ sở cụ thể mà enrich mang cơ
  // sở thật khác (cơ sở anh em cùng cấp trên, hay chính cấp
  // trên) thì vai trò/khoa enrich thuộc cơ sở khác — giao
  // topOrganizeId ở trên không đủ chứng minh cùng cơ sở.
  const sessionOrgId = normalizedIdentityText(operator.organizeId).toLowerCase();
  const enrichedOrgId = normalizedIdentityText(full.organizeId).toLowerCase();
  if (sessionOrgId && enrichedOrgId && enrichedOrgId !== sessionOrgId) {
    return null;
  }
  return full;
}

export async function getMenuList(operator: SvcOperatorContext) {
  // Session BFF chỉ có danh tính CheckPwd (không roleIdList): enrich vai trò
  // thật của người dùng đã đăng nhập qua BuildLoginStatusOpr bằng JWT dịch vụ
  // (mẫu web-sso dot-63), rồi mới xin menu theo vai trò — không menu giả.
  const sessionUserId = normalizedIdentityText(operator.userId);
  let full: SvcOperatorContext = operator;
  // Vòng 68 S1: quyết định enrich theo danh sách vai trò ĐÃ
  // chuẩn hóa — roleIdList toàn trắng/vô hình/bẩn giữa chuỗi
  // không còn tính là "đã có vai trò" chặn enrich vai trò
  // thật; mã enrich trả về cũng chuẩn hóa/khử trùng trước khi
  // xin menu, không userId thì RoleIdList rỗng fail-closed.
  let roleIdList = normalizedRoleIdList(operator.roleIdList);
  if (roleIdList.length === 0 && sessionUserId) {
    const enriched = await enrichOperatorByUserId(operator, sessionUserId);
    if (!enriched) {
      throw new Error('Không tải được menu: thông tin người dùng trả về không khớp phiên đăng nhập');
    }
    full = enriched;
    roleIdList = normalizedRoleIdList(enriched.roleIdList);
  }
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: roleIdList,
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: normalizedIdentityText(full.userId) || sessionUserId || undefined,
    ValidLimit: true,
  });
  return stripPayload(await svcPostParsed(operator, '/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema));
}

/**
 * dot-1402: mã khoa thật của người dùng đã đăng nhập cho write-action cần
 * ApproveDept ([Required] trên MedicalApplyApproveVo — gửi '' là backend
 * Manage trả lỗi validation trước khi phê duyệt). Session SSO-adopt đã có
 * departmentCode; session login trực tiếp (CheckPwd) thì không — enrich
 * qua BuildLoginStatusOpr bằng JWT dịch vụ, đúng mẫu getMenuList ở trên.
 * Không bịa khoa: không lấy được thì trả null để caller chặn trước khi ghi.
 */
export async function resolveOperatorDepartmentCode(operator: OperatorModel): Promise<string | null> {
  // Vòng 57 S1: mã khoa chuẩn hóa bằng normalizedIdentityText
  // như mã danh tính — mã bẩn ký tự vô hình giữa chuỗi trong
  // phiên không được trả thẳng làm ApproveDept đường ghi, enrich
  // lại và chỉ nhận khoa của operator khớp danh tính phiên
  // (lệch -> null, caller chặn ghi như không lấy được khoa).
  const existing = normalizedIdentityText(operator.departmentCode);
  if (existing) return existing;
  const userId = normalizedIdentityText(operator.userId);
  if (!userId) return null;
  const full = await enrichOperatorByUserId(operator, userId);
  return full ? normalizedIdentityText(full.departmentCode) || null : null;
}

/* ---- ĐÃ MỞ KHÓA dot-54 (#59, phần admin) ---- */

/**
 * Menu thật theo ứng dụng (GetMenuListbyAppId) — BFF gọi BaseAPI bằng JWT
 * theo user thật (AuthCenter GetUserToken, caller His.NextJS; xem
 * src/lib/user-token.ts). ĐÃ VERIFY SỐNG dot-54: AppId MR → 26 node,
 * MRQC → 5 node, user 000000 (HospAdmin).
 *
 * Giới hạn thật (đặc tả #59 §1.2 điểm 4): endpoint chỉ dùng được với user
 * HospAdmin và trả TOÀN BỘ Sys_Module zt=1, KHÔNG lọc theo role — menu này
 * chỉ dành cho quản trị viên; user thường vẫn dùng menu tĩnh tới khi #62
 * (BuildLoginStatusOpr → GetMenuList) xong. UserId/OrganizeId lấy từ session
 * server-side — KHÔNG BAO GIỜ lấy từ client/body request. MenuAppId lấy từ
 * env BASE_API_APP_ID của từng app (MR / MRQC), không hardcode app khác.
 */
export async function getMenuListbyAppId(operator: OperatorModel): Promise<MenuNode[]> {
  // Vòng 65 S1 (residual vòng 63/64): caller JWT user duy
  // nhất chưa guard ở tầng lib (sso-admin/users đã guard tổ
  // chức, route /api/menu guard 401 vòng 61, đường dịch vụ
  // fail-closed vòng 64) — phiên thiếu/trắng/bẩn cả hai cấp
  // tổ chức vẫn mint JWT user tổ chức '' và gọi endpoint trả
  // toàn bộ Sys_Module với envelope bỏ OrganizeId (hành vi
  // vòng 12 giữ từ trước guard vòng 61/64), còn userId thô
  // toàn khoảng trắng/vô hình lọt qua `if (!userId)` và mã
  // kẹp hai đầu gửi nguyên văn lệch danh tính JWT. Nay
  // chuẩn hóa cả hai bằng luật dùng chung và ném trước khi
  // mint token/gọi upstream khi thiếu một trong hai, không
  // fallback demo/rỗng; tổ chức thật giữ nguyên (top thắng,
  // top bẩn lùi organizeId sạch, envelope = JWT).
  const userId = normalizedIdentityText(operator.userId);
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: [],
    IsRoot: false,
    IsAdministrator: false,
    UserId: userId,
    ValidLimit: true,
    MenuAppId: baseApiAppId(),
  });
  // Vòng 54 S1: JWT user qua callWithUserToken (wrapper vòng 53)
  // — token chết phía máy chủ thì hủy cache, xin lại, thử lại 1 lần.
  const raw = await callWithUserToken(operator, (token) =>
    postParsed(
      '/api/system/GetMenuListbyAppId',
      // Vòng 12 S1: envelope cùng mã đã chuẩn hóa với JWT user
      // (normalizedUserOrganizeId); vòng 65 S1 mã này luôn
      // thật vì chốt thiếu tổ chức ở trên đã ném trước.
      { ...envelope(req), OrganizeId: organizeId },
      BaseApiMenuRowsSchema,
      { headers: { Authorization: `Bearer ${token}` } },
    ),
  );
  return raw.map(normalizeMenuNode);
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, schema typed AuthAppVO dot-2356. */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return stripPayload(await svcPostParsed(operator, '/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema));
}

/**
 * itemDetails của ClientsData (mục 38, vòng 18 S4) — BaseAPI
 * POST api/system/GetItemDetailsList đã có sẵn (SystemController
 * -> SysConfigDmnService.GetItemDetailsList: Sys_Items zt='1'
 * thành nhóm {Type, Items=[{Name,Code,zt}]}, mục zt='1' +
 * OrganizeId in {'*',orgId}); đây là logic thật thay stub
 * GetItemDetailsList() return null của ClientsDataBaseController
 * mà MRQC Web gốc kế thừa. JWT dịch vụ dot-160 như GetRegAppList
 * cùng controller (không AllowAnonymous). Từ điển phải theo cơ sở
 * của phiên: org chuẩn hóa từ topOrganizeId/organizeId, vắng/
 * trắng/bẩn -> throw tường minh, KHÔNG fallback org demo của
 * svcOrganizeId (mẫu web-or fetchItemDetailsGroups). Envelope
 * không field Data (Request<string>, vendor chỉ đọc OrganizeId;
 * OrganizeId trắng upstream trả FAIL). Schema typed
 * SysItemExtendRowsSchema (lib/clients-data) fail-closed: dòng
 * thiếu/trắng/sai kiểu/bí mật ném BAD_SCHEMA thay vì danh mục
 * thiếu/rỗng giả; [] và items=[] rỗng thật giữ nguyên.
 */
export async function getItemDetailsList(
  operator?: SvcOperatorContext | null,
): Promise<SysItemExtendRow[]> {
  // Vòng 63 S1: cùng normalizedUserOrganizeId với guard route
  // clients-data (top thật thắng, trắng/bẩn lùi organizeId
  // sạch, cả hai thiếu ném trước upstream).
  const organizeId = normalizedUserOrganizeId({
    topOrganizeId: operator?.topOrganizeId,
    organizeId: operator?.organizeId,
  });
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return stripPayload(
    await svcPostParsed(
      { topOrganizeId: organizeId },
      '/api/system/GetItemDetailsList',
      { AppId: 'His.NextJS', OrganizeId: organizeId, Timestamp: formatDotNetTimestamp() },
      SysItemExtendRowsSchema,
    ),
  );
}
