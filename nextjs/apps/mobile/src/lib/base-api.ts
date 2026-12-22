/**
 * Client gọi BaseAPI .NET THẬT từ app mobile — dùng chung `@his-next/api-client`
 * với Web (cùng envelope, cùng error mapping, cùng Zod schema từ shared-types).
 *
 * Khác Web: mobile KHÔNG có BFF (không có server Next.js đi kèm) nên gọi thẳng
 * BaseAPI. Vì vậy chỉ gọi được endpoint AllowAnonymous; mọi endpoint cần JWT
 * đều trả 401 — các hàm JWT-gated dưới đây chỉ dùng để PROBE trạng thái thật
 * (màn "Trạng thái kết nối"), không bịa dữ liệu từ lỗi 401.
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *  KHÔNG CẦN JWT — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — BLOCKED-MOBILE-TOKEN:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList, ...
 *  dot-160: JWT phía web ĐÃ mở (2026-12-13) nhưng chỉ ở BFF máy chủ — BFF giữ
 *  credential svc-nextjs + gọi AuthCenter GetAppToken (AppId His.NextJS), token
 *  không ra browser. App mobile không có máy chủ, không nhúng secret dịch vụ,
 *  không có cookie phiên SSO để gọi BFF, danh tính CheckPwd không có chữ ký
 *  trình cho BFF. Chờ quyết kiến trúc token mobile/F-API-01 (endpoint backend
 *  cấp token ngắn hạn sau đăng nhập đã xác minh). App KHÔNG tự mint JWT.
 *
 * Wire format (verify live 2026-12-11): response bọc
 * {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 * Timestamp PHẢI là ISO 8601.
 */
import { ApiClient, ApiError } from '@his-next/api-client';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  formatDotNetTimestamp,
  LoginBOSchema,
  SysDepartmentSchema,
  SysOrgVoSchema,
  SysUserVOSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { md5 } from './md5';

// dot-2286 (verify278 partial-fix238, mẫu web dot-2226/2236-2242):
// Schema rows record lỏng cũ (dot-2115) + baseApiTypedRows
// (dot-2117) còn lọc
// dòng rác lặng — payload lệch spec thành danh sách thiếu dòng giả
// thành công ở probe menu/org/depart (connection.ts runProbe báo
// "ok") và danh sách thuốc (trang chủ/thuoc). Đối chiếu spec .NET
// trực tiếp từng endpoint mobile thực gọi:
// - GetMenuList: SystemController.cs:45-52 SUCCESS với
//   Data = list != null ? Adapt : null; service overload org
//   SysConfigDmnService.cs:180 trả default khi 0 module (cs:189),
//   null khi roleIdList null (cs:207) / vai trò không có module
//   (cs:237) -> Data=null+SUCCESS là rỗng thật, giữ nullable->[]
//   riêng cho menu (BaseApiMenuRowsSchema dưới).
// - OrgList: OrgServiceController.cs:41-50 SUCCESS Data=orgList;
//   SysOrgDmnService.GetOrganizeList cs:11-27 Adapt<List<SysOrgVo>>
//   từ GetByWhereWithAttr (SugarRepository.cs:497-500 ToListAsync
//   luôn List, rỗng là []), không nhánh null -> strict.
// - GetsysDepartList: OrgServiceController.cs:75-82 SUCCESS
//   Data=sysDepartList; SysDepartmentDmnService.GetList cs:22-25
//   FindAllWithAttr (SugarRepository.cs:466-468 ToListAsync luôn
//   List), không nhánh null -> strict.
// - GetMediUsageList/GetDrugFormulationUsageList:
//   SystemController.cs:162-165/174-177 SUCCESS vô điều kiện;
//   SysMedicineService.DrugUsageDic cs:77-84 trả List từ
//   GetByWhereWithAttr (lọc code/yplx bằng ToList),
//   GetDrugFormulationUsageList cs:120-123 Adapt<List<...>> —
//   không nhánh null -> strict z.array(rowSchema).
// Phần tử luôn là object entity/VO dựng từ query/Adapt, không bao
// giờ null/số/chuỗi/mảng/bool; dòng DrugUsage thiếu yfId/yfCode/
// yfmc (field bắt buộc của DrugUsageSchema hiện có) là lệch spec.
// Nay fail-closed: dòng rác ném lỗi để caller hiện lỗi tường minh
// (runProbe -> blocked/error, useQuery -> trạng thái lỗi). Rỗng
// thật [] và guard field nullable cũ của rowSchema giữ nguyên,
// không siết tầng field ngoài rowSchema hiện có.
// dot-2386 (verify383 partial-fix338): export record lỏng còn sót
// từ dot-2115 đã gỡ hẳn — đối chiếu spec .NET trực tiếp cả 7
// đường postBaseChecked trong file này đều dùng schema typed
// riêng theo endpoint (CheckPwd SysUserVSchema,
// GetMediUsageList DrugUsageRowsSchema,
// GetDrugFormulationUsageList
// DrugFormulationUsageRowsSchema, GetMenuList
// BaseApiMenuRowsSchema typed dot-2335, OrgList
// SysOrgVoRowsSchema + GetsysDepartList
// SysDepartmentRowsSchema dot-2334, GetSysUserPage
// SysUserSvcPageSchema dot-2284) và không app/src nào import
// export đó; giữ lại chỉ là bề mặt tái dùng record lỏng (dòng {}
// lọt) cho caller tương lai.

// dot-2286: riêng menu Data=null+SUCCESS là rỗng thật theo spec
// trên -> null thành [], dòng rác vẫn fail-closed.
// dot-2335 (verify327 partial-fix287, đóng residual verify326):
// menu còn record lỏng — dòng {}/thiếu/trắng/sai kiểu lọt thành
// probe "ok" giả. Spec .NET trực tiếp: SystemController.cs:43-52
// SUCCESS Data=list!=null?Adapt<List<SysModuleVO>>:null;
// SysConfigDmnService.cs:180-245 trả default/null khi 0 module/
// roleIdList null/vai trò không có module -> Data=null genuine
// empty giữ nullable->[], validLimit lọc zt=="1". SysModuleVO
// 13 field string? (px int?); SysModuleEntity Id PK + Name
// [Required] Nullable:False, IEntity zt [Required] Nullable:
// False -> id/name/zt reqStr. OrganizeId [Required] ở IEntity
// nhưng cột DB YES nullable, service query OrganizeId==null
// (dùng chung), VO comment null=dùng chung, probe read-only
// 2026-12-22 Sys_Module 58 dòng: Id/Name/zt null/trắng 0/58,
// OrganizeId null 45 + trắng 1, ParentId/EnName/Code/AppId/
// Icon/UrlAddress/Description/px null nhiều, Target cột YES
// -> các field còn lại strictNullable (null/thiếu/trắng giữ,
// sai kiểu fail), px Int32 nullable. [] rỗng thật giữ nguyên,
// đường 401 JWT-gated không đổi.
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

// dot-2334 (verify326 partial-fix286, đóng residual verify325;
// mẫu web svc dot-2313..2333): probeOrgList/probeDepartList còn
// record lỏng cũ — dòng {}/thiếu/trắng/sai kiểu
// lọt thành probe "ok" giả ở connection.ts runProbe (lỗi schema
// -> blocked/error tường minh, đường 401 JWT-gated không đổi).
// Spec .NET trực tiếp:
// - OrgList OrgServiceController.cs:41-50 SUCCESS Data=
//   List<SysOrgVo> 7 field string?; SysOrgDmnService.cs:11-32
//   lọc zt=="1", Adapt từ SysOrganizeEntity, OrganizeId=Id gán
//   tay. Entity Id PK Nullable:False, TopOrganizeId/Name
//   [Required] Nullable:False, ParentId/Code/gjjgdm nullable.
//   Probe read-only 2026-12-21 Sys_Organize 2 dòng: cột NOT
//   NULL Id/TopOrganizeId/Name/zt null/trắng 0/2; gjjgdm null
//   1/2, Code/ParentId cột YES nullable.
// - GetsysDepartList OrgServiceController.cs:74-83 SUCCESS vô
//   điều kiện Data=List<SysDepartmentEntity> đủ 20 field;
//   SysDepartmentDmnService.cs:22-25 không lọc zt/org nên
//   zt='0' hợp lệ. Probe kế thừa dot-2313..2333: 18 dòng,
//   id/organizeId/topOrganizeId/name/code/zt/creatorCode/
//   createTime + mzzybz Int32/yjbz Boolean NOT NULL null/trắng
//   0/18; ParentId/px/iscz/ybksbm2 null 18/18, ybksbm 1/18,
//   LastModifyTime/LastModifierCode 7/18, py/zxks/zlks cột
//   nullable. Nay reqStr/reqInt/boolean field NOT NULL đã chứng
//   minh, strictNullable field cột nullable (null/thiếu/trắng
//   giữ, sai kiểu fail); [] rỗng thật giữ nguyên. Không chạm
//   shared-types/menu/drug/sysuser.
const orgDeptReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field tổ chức/khoa bắt buộc không được trắng');
const orgDeptStrictNullableStr = z.string().nullable().optional();
const deptReqInt = z.number().int().min(-2147483648).max(2147483647);
export const SysOrgVoRowsSchema = baseApiTypedRows(
  SysOrgVoSchema.extend({
    topOrganizeId: orgDeptReqStr,
    organizeId: orgDeptReqStr,
    name: orgDeptReqStr,
    zt: orgDeptReqStr,
    code: orgDeptStrictNullableStr,
    parentId: orgDeptStrictNullableStr,
    gjjgdm: orgDeptStrictNullableStr,
  }),
);
export const SysDepartmentRowsSchema = baseApiTypedRows(
  SysDepartmentSchema.extend({
    id: orgDeptReqStr,
    code: orgDeptReqStr,
    name: orgDeptReqStr,
    organizeId: orgDeptReqStr,
    topOrganizeId: orgDeptReqStr,
    zt: orgDeptReqStr,
    mzzybz: deptReqInt,
    yjbz: z.boolean(),
    creatorCode: orgDeptReqStr,
    createTime: orgDeptReqStr,
    parentId: orgDeptStrictNullableStr,
    py: orgDeptStrictNullableStr,
    ybksbm: orgDeptStrictNullableStr,
    zxks: orgDeptStrictNullableStr,
    zlks: orgDeptStrictNullableStr,
    lastModifyTime: orgDeptStrictNullableStr,
    lastModifierCode: orgDeptStrictNullableStr,
    iscz: orgDeptStrictNullableStr,
    ybksbm2: orgDeptStrictNullableStr,
    px: deptReqInt.nullable().optional(),
  }),
);


// dot-2284 (verify276 partial-fix236, mẫu web-or dot-2261..
// web-base-web dot-2276): probeSysUserPage còn
// rows nullable/optional (record lỏng cũ) + lọc dòng rác lặng
// nên rows=null/thiếu/dòng {} thành probe "ok" giả ở
// connection.ts (runProbe bắt lỗi -> blocked/error tường minh,
// đường 401 JWT-gated không đổi). Spec .NET trực tiếp:
// SysUserController.GetPagintionUserListAsync (Newtouch.HIS.SSO/
// HIS.BaseAPI/Controllers/SysUserController.cs:28-31) SUCCESS vô
// điều kiện BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/SysUserDmnService.cs:
// 24,56-78) dựng new SysUserVO qua GetJoinOrderbyPageList
// (BaseDmnService.cs:276-285, PageIndexOffset cs:367-374) nên
// rows luôn mảng đúng slice (rỗng thật []+total 0, trang vượt
// cuối []+total>0), không null/thiếu. Danh tính
// id/topOrganizeId/account từ bảng chính a (cs:60-62),
// [Required] (SysUserVEntity.cs:19-20,25-26,31-32) -> không
// trắng; KHÔNG siết ngoài danh tính: gh/name/departmentCode/
// organizeId từ c, departmentName từ d qua LEFT JOIN (cs:57),
// organizeName có thể null (cs:74-77), zt/languageType/locked
// nullable live — giữ guard SysUserVOSchema nguyên trạng.
// Khác web: mobile probe cố định offset 0/limit 5, không có
// caller phân trang; factory vẫn nhận offset/limit để khóa
// đúng cửa sổ đã gửi và test trang vượt cuối.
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
 * dot-2284: total C# int (safe-int nonnegative), rows bắt buộc
 * đúng slice PageIndexOffset của cửa sổ offset/limit đã gửi;
 * lệch spec fail-closed thay probe ok giả. offset/limit ngoài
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

/**
 * Bọc mọi gọi BaseAPI (dot-468, không đổi endpoint/payload/auth):
 * - ApiClient dùng chung ném ApiError message "HTTP <mã>" cho HTTP non-2xx —
 *   đổi thành tiếng Việt, giữ nguyên code/status/retryable để probe trạng
 *   thái (connection.ts) vẫn phân biệt được 401 bị chặn.
 * - Envelope code 10000 nhưng data null/thiếu (BusResultSchema cho phép
 *   data nullable) KHÔNG phải thành công/rỗng thật — fail-closed tiếng
 *   Việt, tránh probe báo "Hoạt động", danh sách báo rỗng giả, login vào
 *   danh tính rỗng.
 */
// dot-2082: ZodType<T, Def, unknown> để T là OUTPUT sau transform guard
// shared-types (mẫu ApiClient.post dot-2081); ZodType<T> cũ suy T thành input.
async function postBaseChecked<T>(path: string, body: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T> {
  let data: T;
  try {
    data = await baseApi().post(path, body, dataSchema);
  } catch (e) {
    if (e instanceof ApiError && /^HTTP \d+$/.test(e.message.trim())) {
      throw new ApiError(`Máy chủ phản hồi lỗi (mã ${e.status ?? e.message.replace('HTTP ', '')}), vui lòng thử lại`, {
        code: e.code,
        status: e.status,
        traceId: e.traceId,
        retryable: e.retryable,
      });
    }
    throw e;
  }
  if (data === null || data === undefined) {
    throw new ApiError('Dữ liệu trả về không đúng định dạng, vui lòng thử lại', {
      code: 'BAD_SCHEMA',
    });
  }
  return data;
}

/** Danh tính CheckPwd phải đủ id/account/topOrganizeId mới coi là đăng nhập. */
export function assertVerifiedIdentity<T extends { id: string; account: string; topOrganizeId: string }>(
  user: T | null | undefined,
): T {
  if (
    !user ||
    typeof user.id !== 'string' ||
    typeof user.account !== 'string' ||
    typeof user.topOrganizeId !== 'string' ||
    !user.id.trim() ||
    !user.account.trim() ||
    !user.topOrganizeId.trim()
  ) {
    throw new Error('Đăng nhập thất bại — hệ thống không xác nhận danh tính, vui lòng thử lại');
  }
  // dot-1618: trả bản đã trim — id/account/topOrganizeId khoảng trắng
  // quanh từ server trước đây lưu nguyên vào session rồi gửi nguyên làm
  // OrganizeId cho Sett.API thành rỗng giả. Field khác giữ nguyên.
  return {
    ...user,
    id: user.id.trim(),
    account: user.account.trim(),
    topOrganizeId: user.topOrganizeId.trim(),
  };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở client (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  // dot-1618: username khoảng trắng quanh trim như form/auth đã làm;
  // toàn khoảng trắng chặn tại client bằng tiếng Việt, KHÔNG gửi lên
  // server thành 1 lần đăng nhập sai (đếm khóa tài khoản). Mật khẩu
  // giữ nguyên từng ký tự (khoảng trắng có thể là một phần mật khẩu).
  const account = typeof username === 'string' ? username.trim() : '';
  if (account === '') {
    throw new Error('Tên đăng nhập là bắt buộc, vui lòng nhập lại');
  }
  const parsed = LoginBOSchema.parse({ Username: account, Password: md5(passwordPlain) });
  const user = await postBaseChecked('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
  return assertVerifiedIdentity(user);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật. */
export async function getMediUsageList(code?: string, yplx?: number) {
  // dot-1618: code khoảng trắng quanh trim, toàn khoảng trắng bỏ lọc
  // như ô nhập thuốc đã làm (gửi nguyên thành rỗng giả); yplx thập
  // phân/vô cực fail-closed tiếng Việt thay vì ZodError tiếng Anh.
  const trimmedCode = typeof code === 'string' ? code.trim() : '';
  if (yplx !== undefined && !Number.isInteger(yplx)) {
    throw new Error('Loại thuốc không hợp lệ, vui lòng thử lại');
  }
  const req = DrugUsageRequestSchema.parse({
    code: trimmedCode === '' ? undefined : trimmedCode,
    yplx: yplx ?? undefined,
  });
  return postBaseChecked('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return postBaseChecked(
    '/api/system/GetDrugFormulationUsageList',
    envelope(''),
    DrugFormulationUsageRowsSchema,
  );
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

export async function probeMenuList() {
  return postBaseChecked(
    '/api/system/GetMenuList',
    envelope({ RoleIdList: [], IsRoot: false, IsAdministrator: false, ValidLimit: true }),
    BaseApiMenuRowsSchema,
  );
}

export async function probeOrgList() {
  return postBaseChecked('/api/organize/OrgList', envelope(''), SysOrgVoRowsSchema);
}

export async function probeDepartList() {
  return postBaseChecked(
    '/api/organize/GetsysDepartList',
    envelope(''),
    SysDepartmentRowsSchema,
  );
}

export async function probeSysUserPage() {
  return postBaseChecked(
    '/api/sysuser/GetSysUserPage',
    envelope({
      order: 'asc',
      sort: 'Account',
      offset: 0,
      limit: 5,
      search: '',
      queryParams: { keyword: '' },
    }),
    SysUserSvcPageSchema(0, 5),
  );
}
