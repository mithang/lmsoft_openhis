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

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001).
 *
 * RANH GIỚI AUTH — đã verify live 2026-12-11 (BaseAPI có global AuthorizeFilter,
 * Program.cs: mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]> (43 dòng live)
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — BLOCKED ở Phase 0:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList, ...
 *  JWT do AuthCenter cấp (GetAppToken, port 8015/8016 — đang SHED) và cần app
 *  đã đăng ký + key (quyết định "internal-client credential source" của user
 *  đang chờ từ 2026-10-27). BFF Phase 0 KHÔNG tự mint JWT (cần AppSecret),
 *  KHÔNG đoán credential. Các hàm dưới vẫn giữ để P2 dùng khi có JWT.
 *
 *  Lưu ý wire format (verify live):
 *  - Response bọc: {httpStatus, message, busData:{code,msg,data}, timeOut}
 *    (lỗi 401 dùng PascalCase {HttpStatus, Message, BusData}).
 *  - Response body camelCase (System.Text.Json); request PascalCase vẫn được
 *    chấp nhận (binding không phân biệt hoa/thường).
 *  - Timestamp PHẢI là ISO 8601 ("yyyy-MM-dd HH:mm:ss" bị lỗi parse DateTime).
 */

// dot-2296 (verify288 partial-fix248, đảo lọc lặng dot-2117, mẫu
// web-base-web dot-2239): spec .NET trực tiếp HIS.BaseAPI —
// GetMediUsageList BusResult<List<DrugUsageEntity>>
// (SystemController.cs:162-165, SUCCESS vô điều kiện, service
// SysMedicineService.DrugUsageDic cs:77-84 GetByWhereWithAttr
// zt="1" -> SugarRepository.cs:497-500 ToListAsync, không nhánh
// null), GetDrugFormulationUsageList
// List<DrugFormulationUsageVO> (SystemController.cs:174-177,
// service cs:120-123 Adapt từ list non-null), OrgList
// List<SysOrgVo> (OrgServiceController.cs:41-50, service
// SysOrgDmnService.cs:11-32 Adapt từ GetByWhereWithAttr),
// GetsysDepartList List<SysDepartmentEntity>
// (OrgServiceController.cs:75-82, service
// SysDepartmentDmnService.cs:22-24 FindAllWithAttr ->
// SugarRepository.cs:466-468 ToListAsync). Phần tử luôn object
// entity/VO dựng từ query/Adapt, không bao giờ
// null/số/chuỗi/mảng/bool; rỗng thật là [] giữ nguyên, Data
// null/thiếu khi SUCCESS là lệch spec. Lọc lặng cũ biến payload
// lệch spec thành danh sách thiếu dòng giả thành công (trang chủ
// allSettled hiện số đếm thiếu, /api/* trả ok thiếu dòng). Nay
// fail-closed z.array(rowSchema) như các portal khác, không siết
// tầng field ngoài rowSchema hiện có. Riêng rows
// List<SysUserVO> đã đóng fail-closed ở dot-2285
// (SysUserSvcPageSchema dưới đây).
// dot-2383 (partial-fix335): export record lỏng còn sót từ
// dot-2296 đã gỡ hẳn — đối chiếu spec .NET trực tiếp cả 9
// đường baseApi().post trong file này đều dùng schema typed
// riêng theo endpoint (CheckPwd SysUserVSchema,
// GetMediUsageList DrugUsageRowsSchema,
// GetDrugFormulationUsageList
// DrugFormulationUsageRowsSchema, BuildLoginStatusOpr
// OperatorModelSchema, GetUserInfo z.unknown() chỉ đọc
// có/không, OrgList SysOrgVoRowsSchema, GetsysDepartList
// SysDepartmentRowsSchema, GetSysUserPage
// SysUserSvcPageSchema, GetMenuList schema menu typed
// dot-2346) và không route/page/lib nào import export
// đó; giữ lại chỉ là bề mặt tái dùng record lỏng (dòng {}
// lọt) cho caller tương lai.

// dot-2296: riêng GetMenuList, controller trả Data = list != null
// ? list.Adapt<List<SysModuleVO>>() : null với code SUCCESS
// (SystemController.cs:45-52) — service
// SysConfigDmnService.GetMenuList (cs:180-249) trả null/default
// (cs:189,207,237) khi 0 module hợp lệ / roleIdList null / vai
// trò không có module nào, tức Data=null+SUCCESS là rỗng thật
// theo spec, không phải lỗi. Trước đây null ném vỡ thành lỗi giả
// ở trang chủ và /api/menu
// còn dòng rác bị lọc lặng; nay null -> [], dòng rác vẫn fail.
// dot-2346 (verify338 partial-fix298, portal cuối họ menu —
// mobile dot-2335, web-base-hosp 2336, web-base-web 2337,
// web-cis 2338, web-emr 2339, web-herp 2340, web-mrms 2341,
// web-mrqc 2342, web-pds 2343, web-sett 2344, web-sso 2345 đã
// typed): menu còn record lỏng — caller riêng web-sample chỉ
// MỘT getMenuList (ValidLimit:true, không normalize/enrich),
// trang chủ allSettled chỉ đọc .length, /api/menu trả raw
// {ok:true,data} không guard field, nên dòng {}/thiếu danh
// tính-zt/sai kiểu thành "N mục" giả + ok data rác. Spec .NET
// trực tiếp: SysModuleVO 13 field string? (px int?);
// SysModuleEntity Id PK + Name [Required], IEntity zt
// [Required] -> id/name/zt reqStr non-blank. OrganizeId cột
// DB nullable (null = dùng chung), probe read-only
// Sys_Module 58 dòng kế thừa dot-2336: Id/Name/zt null/trắng
// 0/58, OrganizeId null 45 + trắng 1 -> 9 field còn lại
// strictNullable (null/thiếu/trắng giữ, sai kiểu fail), px
// Int32 nullable, passthrough. []/Data=null rỗng thật và
// zt='0' giữ nguyên; reject hiện lỗi tường minh qua
// allSettled trang chủ / 502 ở /api/menu, không vỡ trang.
// Export record lỏng cũ không còn nuôi menu và đã gỡ hẳn
// ở dot-2383 (không còn caller production).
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

export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
// dot-2313 (partial-fix265, đóng residual verify305; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 + web-emr dot-2307
// + web-herp dot-2308 + web-mrqc dot-2309 + web-or dot-2310 +
// web-pds dot-2311 + web-sso dot-2312 svc .extend() không chạm
// shared-types): đường svc getDepartList gọi CÙNG endpoint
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
// qua thành "N khoa" giả ở trang chủ (allSettled, chỉ .length)
// và ok thiếu field ở /api/departments (reject -> lỗi tường minh
// ở trang chủ / 502 ở route, không vỡ trang; semantics caller
// giữ nguyên). Nay reqStr/reqInt/boolean field NOT NULL đã
// chứng minh, strictNullableStr field cột nullable
// (null/thiếu/trắng giữ, sai kiểu fail); [] rỗng thật giữ
// nguyên, zt='0' hợp lệ vì service không lọc zt.
// dot-2333 (partial-fix285, verify325; họ svc dot-2320..2331 +
// web-sett admin-ops dot-2332): đóng residual dot-2313 để lại —
// schema trên mới khai 13/20 field entity, creatorCode/
// createTime/lastModifyTime/lastModifierCode/px/iscz/ybksbm2
// passthrough không validate (web-sample bị sót khi họ svc 11
// portal thật đóng). Spec đối chiếu trực tiếp:
// OrgServiceController.cs:74-83 SUCCESS vô điều kiện
// Data=List<SysDepartmentEntity> đầy đủ 20 field;
// SysDepartmentDmnService.cs:22-25 FindAllWithAttr không lọc
// zt/org; entity Center CreatorCode String (cs:61) +
// CreateTime DateTime (cs:66) non-nullable, LastModifyTime
// DateTime? (cs:71), LastModifierCode String (cs:76), px
// Int32? (cs:81), iscz String (cs:101), ybksbm2 String
// (cs:106). Probe Sys_Department 18 dòng kế thừa
// dot-2315..2332: creatorCode/createTime cột NOT NULL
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

// dot-2285 (verify277 partial-fix237, mẫu đã merge web-or
// dot-2261..web-sett dot-2281, mobile dot-2284): getSysUserPage
// web-sample còn rows .nullable().optional() + lọc dòng rác lặng
// (baseApiTypedRows) + danh tính z.string() trắng lọt + total
// chưa safe-int + không kiểm slice, nên rows=null/thiếu/dòng {}
// thành "0 người dùng" giả ở trang chủ (userRes.value.total) và
// rows rỗng giả ở /api/users. Spec .NET trực tiếp:
// SysUserController.GetPagintionUserListAsync (Newtouch.HIS.SSO/
// HIS.BaseAPI/Controllers/SysUserController.cs:28-31) SUCCESS vô
// điều kiện BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/SysUserDmnService.cs:
// 24,56-78) dựng new SysUserVO qua GetJoinOrderbyPageList
// (BaseDmnService.cs:276-285, PageIndexOffset cs:367-374:
// offset>0&&limit>0 -> offset/limit+1 chia nguyên, còn lại 1) nên
// rows luôn mảng đúng slice (rỗng thật []+total 0, trang vượt
// cuối []+total>0), không null/thiếu. Danh tính
// id/topOrganizeId/account từ bảng chính a (cs:60-62),
// [Required] (SysUserVEntity.cs:19-20,25-26,31-32) -> không
// trắng; KHÔNG siết ngoài danh tính: gh/name/departmentCode/
// organizeId từ c, departmentName từ d qua LEFT JOIN (cs:57),
// organizeName có thể null (cs:74-77), zt/languageType/locked
// nullable live — giữ guard SysUserVOSchema nguyên trạng. Như
// mobile dot-2284, rows dùng z.array strict (không lọc lặng):
// caller duy nhất của SysUserVORowsSchema ở web-sample là
// getSysUserPage nên không còn đường lọc dòng rác cho SysUserVO.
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
 * dot-2285: total C# int (safe-int nonnegative), rows bắt buộc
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

/** Cách dùng thuốc — AllowAnonymous. */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT — xem ghi chú đầu file) ---- */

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

export async function getOrgList() {
  return baseApi().post('/api/organize/OrgList', envelope(''), SysOrgVoRowsSchema);
}

export async function getDepartList() {
  return baseApi().post('/api/organize/GetsysDepartList', envelope(''), SysDepartmentRowsSchema);
}

export async function getSysUserPage(page: number, rows: number, keyword?: string) {
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  // dot-2285: schema kiểm đúng cửa sổ offset/limit đã gửi vendor
  // (rows null/thiếu/slice lệch/danh tính trắng fail-closed).
  // Khác mobile (probe cố định 0/5) và web-sett (sanitize trong
  // svc): web-sample không sanitize trong getSysUserPage — caller
  // /api/users kẹp page>=1, rows 1..50 (intParamOf), trang chủ gọi
  // cố định (1, 1); page/rows hỏng (0/lẻ/âm) ném ở
  // OLPaginationSchema strict int trước khi gửi, semantics request
  // giữ nguyên. OLPaginationSchema không transform offset/limit
  // nên req.offset/req.limit chính là cửa sổ thực gửi.
  return baseApi().post('/api/sysuser/GetSysUserPage', envelope(req), SysUserSvcPageSchema(req.offset, req.limit));
}

export async function getMenuList(operator: { userId?: string | null; roleIdList?: string[] | null; isRoot?: boolean; isAdministrator?: boolean }) {
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: operator.roleIdList ?? [],
    IsRoot: operator.isRoot ?? false,
    IsAdministrator: operator.isAdministrator ?? false,
    UserId: operator.userId ?? undefined,
    ValidLimit: true,
  });
  // SysModuleVO typed 13/13 fail-closed (dot-2346),
  // Data=null+SUCCESS rỗng thật -> [] (dot-2296).
  return baseApi().post('/api/system/GetMenuList', envelope(req), BaseApiMenuRowsSchema);
}
