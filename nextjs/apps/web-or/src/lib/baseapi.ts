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
import { extractCqfsItems, extractItemDetailsItems, type CqfsItem } from './cyfs-dictionary';
import { extractDepartmentItems } from './department-dictionary';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal OR.
 * Sao theo mẫu web-sample (Phase 0), đổi AppId mặc định sang OR
 * (AppId đọc trong Newtouch.OR.Web/appsettings.json BusinessConfig.AppId="OR"; CheckPwd với AppId=OR sẽ verify live ở E2E vòng này — chưa từng verify trước đây).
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
// dot-2216 (partial-fix168, đảo dot-2115/2117): spec .NET trực tiếp
// HIS.BaseAPI — SystemController GetMenuList/GetMenuListbyAppId
// BusResult<List<SysModuleVO>> (Data=null khi list null),
// GetRegAppList List<AuthAppVO>, GetItemDetailsList
// List<SysItemExtendVO>, GetMediUsageList List<DrugUsageEntity>,
// GetDrugFormulationUsageList List<DrugFormulationUsageVO>;
// OrgServiceController OrgList List<SysOrgVo>, GetsysDepartList
// List<SysDepartmentEntity>; SysUserController GetSysUserPage
// PageResponseRow<List<SysUserVO>>. Mọi dòng đều là entity/VO
// object, không bao giờ null/số/chuỗi/mảng lồng; field bắt buộc
// của schema dòng (DrugUsage yfId/yfCode/yfmc — string không
// nullable trong DrugUsageEntity, SysDepartment id,
// SysUserVO id/topOrganizeId/account [Required]) cũng không thể
// thiếu/sai kiểu ở payload đúng spec. Lọc lặng dòng rác (dot-2115/
// 2117) biến payload lệch spec thành danh sách thiếu dòng giả
// thành công — nay fail-closed tường minh: bất kỳ dòng nào lệch
// đều ném lỗi để route BFF trả error sẵn có. Rỗng thật [] giữ
// nguyên (dot-2275: Data=null chỉ hợp lệ ở GetMenuList* — xem
// ghi chú dot-2275 dưới; dictionary GetItemDetailsList/
// GetsysDepartList nay fail-closed khi Data=null),
// field nullable hợp lệ trong dòng giữ nguyên qua guard cũ.
// dot-2261 (verify253 partial-fix213, đóng residual đường svc
// GetSysUserPage còn sót sau dot-2253 ở lib/users.ts; mẫu
// dot-2252..2260): SysUserController.GetPagintionUserListAsync
// (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/
// SysUserController.cs:28-31) trả SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/
// SysUserDmnService.cs:24,56-78) dựng từng phần tử
// `new SysUserVO` qua GetJoinOrderbyPageList
// (BaseDmnService.cs:276-285: rows=ToPageListAsync(
// PageIndexOffset(offset,limit),limit,totalNumber),
// total=totalNumber; PageIndexOffset cs:367-374:
// offset>0&&limit>0 -> offset/limit+1 chia nguyên, còn lại 1)
// nên rows luôn mảng (rỗng thật []+total 0, trang vượt cuối
// []+total>0), không bao giờ null/thiếu — kể cả rows=null kèm
// total=0 mà .nullable().optional() cũ cho qua thành "0 người
// dùng" giả ở trang chủ/connection-status. Danh tính
// Account/Id/TopOrganizeId từ bảng chính a=SysUserVEntity
// (cs:60-62), [Required] string (Newtouch.HIS.Center/
// NewtouchHIS.Base.Domain/Entity/SysUser/SysUserVEntity.cs:
// 19-20,25-26,31-32) -> chuỗi không trắng bắt buộc (schema
// shared-types cũ chỉ z.string() nên ''/'   ' lọt). KHÔNG siết
// thêm field ngoài danh tính: zt [Required] live có thể null,
// LanguageType string? (cs:37-38), Locked bool? (cs:55-56);
// gh/Name/DepartmentCode/OrganizeId từ c, DepartmentName từ d
// qua LEFT JOIN (cs:57) nên null hợp lệ, OrganizeName gán
// orgName có thể null (cs:74-77) — giữ guard nullableStr/
// nullableBoolFlag của SysUserVOSchema nguyên trạng.
// (dot-2349: record lỏng BaseApiRowsSchema đã gỡ hẳn khi caller
// cuối GetItemDetailsList khóa schema typed — xem dưới.)

// dot-2347 (verify339 partial-fix299, đóng residual verify338;
// họ menu mobile dot-2335..web-sample dot-2346): hai caller
// menu web-or còn record lỏng trên — getMenuList (JWT dịch vụ,
// consumer trang chủ/connection-status chỉ đọc .length nên
// dòng {} thành "N mục menu" giả) + getMenuListbyAppId (JWT
// user, normalizeMenuNode chỉ bắt id/name string, zt/px sai
// kiểu bị optStr/optNum nuốt thành null rồi dedupe giữ node
// thiếu zt). Spec trực tiếp: SystemController.cs GetMenuList
// cs:43-52 + GetMenuListbyAppId cs:74-84 SUCCESS Data=list
// != null ? Adapt<List<SysModuleVO>> : null; service
// SysConfigDmnService GetMenuList cs:180-249 /
// GetMenuListbyAppId cs:52-86 trả null/default khi rỗng thật
// -> Data=null genuine empty cả hai đường (bản lỏng cũ không
// nullable nên ném lỗi giả), zt='0' hợp lệ theo cột.
// SysModuleVO 13 field string? (px int?); SysModuleEntity Id
// PK + Name [Required], IEntity zt [Required] -> id/name/zt
// reqStr non-blank; OrganizeId cột nullable, probe
// Sys_Module 58 dòng kế thừa dot-2336 Id/Name/zt null/trắng
// 0/58, OrganizeId null 45 + trắng 1 -> 9 field còn lại
// strictNullable, px Int32 nullable, passthrough. Record
// lỏng giữ cho GetRegAppList/GetItemDetailsList (residual
// riêng), không còn nuôi menu.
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
  .transform((menuRows) => menuRows ?? []);

// dot-2348 (verify340 partial-fix300, đóng residual verify339):
// GetRegAppList còn record lỏng trên — caller getRegAppList
// (JWT dịch vụ dot-160), consumer trang chủ allSettled +
// /api/connection-status chỉ đọc .length nên dòng {}/thiếu
// danh tính/sai kiểu thành "N ứng dụng" giả. Spec trực tiếp:
// SystemController.cs GetRegAppListAsync cs:147-152 SUCCESS
// vô điều kiện Data=data; AppManageDmnService.GetRegAppList
// cs:29-33 GetByWhere(zt='1') (SugarRepository.cs:246-248
// ToListAsync luôn List) Adapt<List<AuthAppVO>> -> rỗng thật
// [], Data=null KHÔNG genuine empty (khác menu dot-2347).
// AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
// Nullable:False, Host string? Nullable:True, AuthType int?
// Nullable:True; SysAuthAppEntity AuthId PK, AppId/AppName/
// Domain [Required] string non-nullable, Host string,
// AuthType int?. Probe SELECT read-only 2026-12-22
// dbo.Sys_Auth_App 16 dòng, 12 zt='1': cột NOT NULL
// AuthId/AppId/AppName/Domain, Host/AuthType YES nullable;
// zt='1' AuthId/AppId/AppName null/trắng 0/12 nhưng Domain
// trắng 8/12 (AddAuthApp Domain ?? string.Empty) + Host
// trắng 12/12, AuthType null 0/12 giá trị 1..2 -> authId/
// appId/appName reqStr non-blank, domain string bắt buộc có
// mặt (trắng hợp lệ thật), host strictNullable, authType
// Int32 nullable (không siết enum 1/2, cột int legacy),
// passthrough. Record lỏng giữ cho GetItemDetailsList
// (residual riêng), không còn nuôi GetRegAppList.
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

// dot-2349 (verify341 partial-fix301, đóng residual verify340):
// GetItemDetailsList còn record lỏng cuối cùng — caller
// fetchItemDetailsGroups (JWT dịch vụ dot-160, org session),
// consumer cqfs/RelativeType qua extract* lọc lặng nhóm/mục
// thiếu Code/Name/zt nên payload lệch spec thành dictionary
// thiếu/rỗng giả 200, FE ghi "chưa xác minh" oan. Spec trực
// tiếp: SystemController.cs GetItemDetailsListAsync cs:97-107
// OrganizeId trắng -> FAIL, còn lại SUCCESS Data=list;
// SysConfigDmnService.GetItemDetailsList cs:256-275 itemdata
// SysItemsEntity zt='1', itemdetaildata SysItemsDetailEntity
// zt='1' + OrganizeId in {'*',orgId}, projection
// {Type=k.Code, Items=(...{Name,Code,zt}).ToList()}.ToList()
// .Adapt<List<SysItemExtendVO>> -> rỗng thật [], Data=null
// KHÔNG genuine empty, Items luôn mảng (nhóm 0 mục = []).
// SysItemExtendVO Type string non-nullable, Items
// List<SysItemDetailVO>? (service luôn gán List);
// SysItemDetailVO Name/Code/zt string? chỉ là kiểu chứa.
// Entity nguồn: SysItemsEntity.Code [Required] string
// Nullable:False, SysItemsDetailEntity Name/Code [Required]
// string Nullable:False, zt IEntity [Required] + lọc zt='1'.
// Probe SELECT read-only 2026-12-22 NewtouchHIS_Base.dbo:
// Sys_Items 73 dòng/72 zt='1', Code null/trắng 0/72, 6 Code
// trailing-space (khóa hệ thống, giữ nguyên văn — reqStr chỉ
// chặn trắng toàn bộ, không trim giá trị), cột Code/Name/zt
// NOT NULL; Sys_ItemsDetail 507/460 zt='1', Name/Code/zt
// null/trắng 0/460, cột Name/Code/zt NOT NULL, 3 nhóm zt='1'
// không mục nào (items [] thật). Nay type/name/code/zt
// reqStr non-blank (zt không siết literal '1' — mẫu dot-2229,
// extract giữ lọc zt), items mảng bắt buộc, passthrough.
// Reject ném BAD_SCHEMA -> route dictionary 502 sẵn có, FE
// giữ mã gốc; 401 session/upstream giữ nguyên.
const itemDetailsReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field từ điển bắt buộc không được trắng');
export const SysItemDetailRowSchema = z
  .object({
    name: itemDetailsReqStr,
    code: itemDetailsReqStr,
    zt: itemDetailsReqStr,
  })
  .passthrough();
export const SysItemExtendRowSchema = z
  .object({
    type: itemDetailsReqStr,
    items: z.array(SysItemDetailRowSchema),
  })
  .passthrough();
export const BaseApiItemDetailsRowsSchema = z.array(SysItemExtendRowSchema);

export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
// dot-2310 (partial-fix262, đóng residual verify301; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 + web-emr dot-2307
// + web-herp dot-2308 + web-mrqc dot-2309 svc .extend() không
// chạm shared-types): đường svc getDepartList gọi CÙNG endpoint
// GetsysDepartList (OrgServiceController.cs:74-83, OrganizeId
// trắng -> FAIL, còn lại SUCCESS vô điều kiện) →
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
// service không lọc zt. Đường dictionary getDepartmentDictionary
// dùng chung schema này từ dot-2314 (xem dưới).
// dot-2328 (partial-fix280, verify320; họ web-base-hosp
// dot-2320 + web-base-web dot-2321 + web-cis dot-2322 +
// web-emr dot-2323 + web-herp dot-2324 + web-mrms dot-2325 +
// web-mrqc dot-2327): đóng residual dot-2310 để lại — schema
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
// dot-2315..2327: creatorCode/createTime cột NOT NULL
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
 * dot-2261: payload trang người dùng đường svc — total C# int
 * (safe-int nonnegative), rows bắt buộc mảng đúng slice theo
 * PageIndexOffset của cửa sổ offset/limit đã gửi vendor;
 * lệch spec ném BAD_SCHEMA để caller (trang chủ
 * Promise.allSettled, /api/connection-status) hiện lỗi/reachable
 * false tường minh thay tổng giả. offset/limit ngoài safe-int
 * fail tường minh, không đoán cửa sổ.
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
  // dot-1776: code toàn khoảng trắng gửi trần thành lọc mã '   ' -> 0 dòng;
  // yplx NaN/Infinity/lẻ qua runtime làm DTO số nguyên upstream lỗi.
  const cleanCode = code?.trim() ? code.trim() : undefined;
  const cleanYplx = yplx !== undefined && Number.isInteger(yplx) ? yplx : undefined;
  const req = DrugUsageRequestSchema.parse({ code: cleanCode, yplx: cleanYplx });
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
  // dot-1776: bản sao ở baseapi còn lỗi dot-1768 đã sửa ở users.ts —
  // keyword toàn khoảng trắng gửi trần -> vendor Contains('   ') 0 dòng;
  // page/rows NaN/lẻ/<=0 qua runtime cho offset/limit không hợp lệ.
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeRows = Number.isInteger(rows) && rows >= 1 ? rows : 1;
  const cleanKeyword = keyword?.trim() ?? '';
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (safePage - 1) * safeRows,
    limit: safeRows,
    search: cleanKeyword,
    queryParams: { keyword: cleanKeyword },
  });
  // dot-2261: schema kiểm đúng cửa sổ offset/limit đã gửi vendor
  // (rows null/thiếu/slice lệch/danh tính trắng fail-closed).
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserSvcPageSchema((safePage - 1) * safeRows, safeRows), await svcAuth(operator));
}

export async function getMenuList(operator: SvcOperatorContext) {
  const auth = await svcAuth(operator);
  // Session BFF chỉ có danh tính CheckPwd (không roleIdList): enrich vai trò
  // thật của người dùng đã đăng nhập qua BuildLoginStatusOpr bằng JWT dịch vụ
  // (mẫu web-sso dot-63), rồi mới xin menu theo vai trò — không menu giả.
  // dot-1776: roleIdList chỉ chứa khoảng trắng truthy/length>0 chặn enrich
  // vai trò thật rồi gửi role '   ' upstream; userId khoảng trắng qua ??
  // che userId thật (cùng lỗi dot-1763 ở getMenuListbyAppId, đường này sót).
  const cleanRoles = (roles?: string[] | null) =>
    [...new Set((roles ?? []).map((r) => r?.trim()).filter((r): r is string => !!r))];
  const operatorUserId = operator.userId?.trim() ? operator.userId.trim() : undefined;
  const full: SvcOperatorContext =
    cleanRoles(operator.roleIdList).length > 0
      ? operator
      : operatorUserId
        ? await baseApi().post('/api/login/BuildLoginStatusOpr', svcEnvelope(operatorUserId, operator), OperatorModelSchema, auth)
        : operator;
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: cleanRoles(full.roleIdList),
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: (full.userId?.trim() ? full.userId.trim() : undefined) ?? operatorUserId,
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
  // dot-1763: userId toàn khoảng trắng qua ??/guard rỗng, gửi trần upstream.
  const userId = operator.userId?.trim() ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  // dot-1750: trim-pick, org toàn khoảng trắng không che org thật.
  const organizeId = operator.topOrganizeId?.trim()
    ? operator.topOrganizeId.trim()
    : (operator.organizeId?.trim() ?? '');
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

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, envelope AppId His.NextJS (mẫu verify dot-53). */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator));
}

// dot-2275 (verify267 partial-fix227, dong residual verify266):
// doi chieu spec .NET truc tiep — GetItemDetailsList
// (SystemController.cs:97-107: org trang -> FAIL, con lai SUCCESS
// Data=list; SysConfigDmnService.cs:256-275: LINQ ToList().
// Adapt<List<SysItemExtendVO>> luon List, rong that []) va
// GetsysDepartList (OrgServiceController.cs:74-83: org trang ->
// FAIL, con lai SUCCESS Data=sysDepartList;
// SysDepartmentDmnService.cs:22-25 GetList ->
// FindAllWithAttr -> SugarRepository.cs:466-469 ToListAsync()
// luon List, rong that []). Khac GetMenuList* (controller ghi
// ro list khac null thi Adapt, khong thi null, nen
// Data=null+SUCCESS hop le o menu), hai endpoint dictionary
// nay KHONG bao gio tra Data=null khi SUCCESS dung spec.
// Ban nullable + fallback mang rong cu bien payload lech spec
// thanh dictionary rong gia thanh cong (FE ghi "chua xac minh"
// oan moi ma) — nay bo, schema mang bat buoc nem BAD_SCHEMA ->
// route dictionary tra 502 san co, FE giu ma goc. Rong that []
// giu nguyen; khong siet field-level trong dong (extract* giu
// guard cu) — field-level GetItemDetailsList da siet o dot-2349.
/**
 * dot-1418: dictionary SysItem Type='cqfs' thật cho nhãn cyfs (residual
 * dot-1403). BaseAPI `POST api/system/GetItemDetailsList` đã có sẵn
 * (SystemController -> SysConfigDmnService.GetItemDetailsList: zt='1',
 * OrganizeId in {'*', orgId}) — cùng nguồn top.clients.itemDetails gốc CIS
 * lọc Type='cqfs'; không cần backend mới, không seed.
 * Envelope đúng wire đã probe dot-121 (web-pds): {AppId:'His.NextJS',
 * OrganizeId, Timestamp}, KHÔNG field Data; thiếu OrganizeId upstream trả
 * lỗi nên org rỗng throw ngay tại BFF (không fallback org demo — dictionary
 * phải theo org của session). JWT dịch vụ dot-160 (svc-nextjs/app-token
 * His.NextJS -> HIS.BaseAPI). Chỉ trả mục cqfs ra ngoài, không lộ toàn bộ
 * dictionary xuống browser.
 */
export async function getCqfsDictionary(organizeId: string): Promise<CqfsItem[]> {
  const groups = await fetchItemDetailsGroups(organizeId);
  return extractCqfsItems(groups);
}

/**
 * dot-1556: dictionary SysItem Type='RelativeType' thật cho nhãn lxrgx
 * (quan hệ người liên hệ là mã Code gốc Sett bindSelect
 * itemDetails.getItems('RelativeType'), xem cyfs-dictionary.ts). Cùng
 * nguồn/envelope/JWT/org-session như cqfs dot-1418; chỉ trả mục
 * RelativeType ra ngoài, không lộ toàn bộ dictionary xuống browser.
 */
export async function getRelativeTypeDictionary(organizeId: string): Promise<CqfsItem[]> {
  const groups = await fetchItemDetailsGroups(organizeId);
  return extractItemDetailsItems(groups, 'RelativeType');
}

/**
 * dot-1623: danh mục khoa thật cho join ks/DeptCode -> Name. Cùng wire
 * getDepartList đã dùng trang chủ (envelope svcEnvelope Data='', JWT dịch
 * vụ dot-160) nhưng org CHỈ từ session (rỗng throw, không fallback demo
 * của svcOrganizeId) và lọc chặt organizeId thuộc org session vì vendor
 * GetList bỏ qua OrganizeId, trả khoa mọi org (probe web-base-web/hosp).
 * Chỉ trả {code, name}[] của org mình, không lộ khoa org khác.
 *
 * dot-2314 (partial-fix266, verify306; residual dot-2310 để lại):
 * trước đây đường này dùng BaseApiRowsSchema (record lỏng) rồi
 * extractDepartmentItems lọc lặng dòng thiếu/trắng/sai kiểu
 * code/name/organizeId/zt -> dictionary thiếu khoa giả thành
 * công 200. Spec .NET trực tiếp cùng endpoint getDepartList:
 * OrgServiceController.cs:74-83 SUCCESS vô điều kiện (OrganizeId
 * trắng -> FAIL), SysDepartmentDmnService.cs:22-25 GetList ->
 * FindAllWithAttr không lọc zt/OrganizeId, entity
 * SysDepartmentEntity.cs String non-nullable
 * Id/OrganizeId/TopOrganizeId/Name/Code/zt, mzzybz Int32,
 * yjbz Boolean, ParentId/py/zxks/ybksbm/zlks cột nullable.
 * Probe SELECT read-only 2026-12-21 (Sys_Department): 18 dòng,
 * 18 zt='1', 2 org, field bắt buộc null/trắng 0/18, cột bắt
 * buộc NOT NULL, ParentId null 18/18, ybksbm null 1/18. Nay
 * dùng SysDepartmentRowsSchema field-level dot-2310: payload
 * lệch spec ném BAD_SCHEMA -> route dictionary 502 tường minh
 * (FE giữ mã gốc). extractDepartmentItems giữ vai lọc nghiệp
 * vụ trên dòng đã validate: org khác + zt='0' là reachable
 * thật (service không lọc) nên lọc bỏ, không phải lỗi; trùng
 * mã giữ mục đầu; [] rỗng thật giữ nguyên.
 */
export async function getDepartmentDictionary(
  sessionOrgIds: readonly (string | null | undefined)[],
): Promise<CqfsItem[]> {
  const orgs = sessionOrgIds.filter(
    (o): o is string => typeof o === 'string' && o.trim() !== '',
  );
  if (orgs.length === 0) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const rows = await baseApi().post(
    '/api/organize/GetsysDepartList',
    svcEnvelope('', { topOrganizeId: orgs[0] }),
    SysDepartmentRowsSchema,
    await svcAuth({ topOrganizeId: orgs[0] }),
  );
  return extractDepartmentItems(rows, orgs);
}

/**
 * Nhóm dictionary SysItem từ GetItemDetailsList (org session,
 * không fallback demo). dot-2349: schema typed field-level
 * BaseApiItemDetailsRowsSchema thay record lỏng — payload lệch
 * spec ném BAD_SCHEMA -> route dictionary 502, không còn
 * dictionary thiếu/rỗng giả qua extract*.
 */
async function fetchItemDetailsGroups(organizeId: string) {
  const org = organizeId.trim();
  if (!org) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return baseApi().post(
    '/api/system/GetItemDetailsList',
    { AppId: 'His.NextJS', OrganizeId: org, Timestamp: formatDotNetTimestamp() },
    BaseApiItemDetailsRowsSchema,
    await svcAuth({ topOrganizeId: org }),
  );
}
