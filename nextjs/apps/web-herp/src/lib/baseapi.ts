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
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal Herp.
 * Sao theo mẫu web-sample (Phase 0), đổi AppId mặc định sang Herp
 * (AppId đọc trong Newtouch.Herp.Web/appsettings.json BusinessConfig.AppId="Herp"; CheckPwd với AppId=Herp sẽ verify live ở E2E vòng này — chưa từng verify trước đây).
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
 *  cho OrgList + BuildLoginStatusOpr ở dot-58 (#63): BFF xin JWT theo user
 *  thật từ AuthCenter 8015 (`@/lib/user-token`, GetUserToken caller His.NextJS)
 *  rồi gọi kèm `Authorization: Bearer <token>` (xem getOrgListForOperator /
 *  buildLoginStatusOprForOperator dưới đây). Các hàm không-token cũ
 *  (buildLoginStatusOpr/getOrgList/getDepartList) chỉ còn dùng cho route
 *  /api/connection-status probe trạng thái thật — không xóa để khỏi phá probe.
 *  Các hàm còn lại vẫn BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/login/GetUserInfo
 *  - POST api/organize/GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList, ...
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2236 (partial-fix188, đảo lọc lặng dot-2116/2118; mẫu
// web-emr dot-2224/2226): spec .NET trực tiếp HIS.BaseAPI —
// GetMenuList BusResult<List<SysModuleVO>> (SystemController.cs:45),
// GetRegAppList BusResult<List<AuthAppVO>> (cs:148), GetMediUsageList
// List<DrugUsageEntity> (cs:162), GetDrugFormulationUsageList
// List<DrugFormulationUsageVO> (cs:174), OrgList List<SysOrgVo>
// (OrgServiceController.cs:41), GetsysDepartList
// List<SysDepartmentEntity> (cs:75), GetSysUserPage rows
// List<SysUserVO> (SysUserController.cs:28). Phần tử luôn là object
// entity/VO dựng từ query service/Adapt, không bao giờ
// null/số/chuỗi/mảng/bool; field danh tính bắt buộc theo rowSchema
// (DrugUsage yfId/yfCode/yfmc, SysDepartment id, SysUserVO
// id/topOrganizeId/account) còn SysOrgVo/DrugFormulationUsageVO mọi
// field nullable/optional qua guard cũ nên dòng hợp lệ không trượt.
// Lọc lặng biến payload lệch spec thành danh sách thiếu dòng giả
// thành công. Nay fail-closed: dòng rác ném lỗi để caller hiện lỗi
// tường minh (trang chủ/connection-status allSettled rejected,
// /chon-co-so panel lỗi qua fetchOrgsData). Rỗng thật [] giữ nguyên,
// .nullable()/.optional() ở caller (GetSysUserPage rows) giữ nguyên;
// không siết tầng field ngoài rowSchema hiện có.
export const BaseApiRowsSchema = z.array(z.record(z.string(), z.unknown()));

// dot-2236: riêng menu, controller trả Data = list != null ?
// list.Adapt<List<SysModuleVO>>() : null với code SUCCESS
// (SystemController.cs:52) — service trả null/default khi 0 module
// hợp lệ / vai trò không có module nào (SysConfigDmnService.cs:180,
// 189,207,237), tức null là rỗng thật theo spec, không phải lỗi.
// Trước đây null ném vỡ thành lỗi giả; nay null -> [], dòng rác vẫn
// fail. GetRegAppList không có nhánh null nên giữ mảng strict trên.
export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable().transform(
  (rows) => rows ?? [],
);

export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
export const SysDepartmentRowsSchema = baseApiTypedRows(SysDepartmentSchema);
export const SysUserVORowsSchema = baseApiTypedRows(SysUserVOSchema);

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

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (Herp không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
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

/**
 * OrgList + BuildLoginStatusOpr — ĐÃ MỞ KHÓA ở dot-58 (#63).
 * - JWT theo user thật (AuthCenter GetUserToken, caller His.NextJS) + Bearer.
 * - Envelope bắt buộc OrganizeId (lấy từ session server-side, KHÔNG từ
 *   client/body); Timestamp ISO 8601.
 * - Đã probe sống 2026-12-13: OrgList → code 10000, data [] (rỗng đúng trên
 *   demo đơn cơ sở); BuildLoginStatusOpr → code 10000, OperatorModel
 *   organizeId = topOrganizeId, needChooseOrgFlag = false.
 * - GIỚI HẠN THẬT (probe FAIL): envelope OrganizeId bị API bỏ qua — đổi
 *   context sang org khác KHÔNG làm được; xem src/lib/orgs.ts.
 */
export async function getOrgListForOperator(operator: OperatorModel) {
  const token = await getUserToken(operator);
  const organizeId = operator.topOrganizeId ?? operator.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return baseApi().post(
    '/api/organize/OrgList',
    { AppId: baseApiAppId(), OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: '' },
    SysOrgVoRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

export async function buildLoginStatusOprForOperator(operator: OperatorModel) {
  const token = await getUserToken(operator);
  const userId = operator.userId ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const organizeId = operator.topOrganizeId ?? operator.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return baseApi().post(
    '/api/login/BuildLoginStatusOpr',
    { AppId: baseApiAppId(), OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: userId },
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

export async function getSysUserPage(page: number, rows: number, keyword?: string, operator?: SvcOperatorContext | null) {
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), z.object({ total: z.number().int().nonnegative(), rows: SysUserVORowsSchema.nullable().optional() }), await svcAuth(operator));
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

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, envelope AppId His.NextJS (mẫu verify dot-53). */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRowsSchema, await svcAuth(operator));
}
