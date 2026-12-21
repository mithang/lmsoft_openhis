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
// thật [] giữ nguyên, .nullable()/.optional() ở caller
// (GetSysUserPage rows) giữ nguyên; không siết tầng field ngoài
// rowSchema hiện có.
export const BaseApiRowsSchema = z.array(z.record(z.string(), z.unknown()));

// dot-2237: riêng menu, CẢ HAI endpoint MRQC dùng đều trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null với
// code SUCCESS (SystemController.cs:52 GetMenuList, cs:88
// GetMenuListbyAppId) — service trả null/default khi 0 module hợp
// lệ / vai trò không có module nào (SysConfigDmnService.cs:83
// GetMenuListbyAppId query rỗng, cs:189/207/237 GetMenuList), tức
// null là rỗng thật theo spec, không phải lỗi. Trước đây null ném
// vỡ thành lỗi giả; nay null -> [], dòng rác vẫn fail.
// GetRegAppList không có nhánh null nên giữ mảng strict trên.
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

export async function getUserInfoByToken(accessToken: string): Promise<boolean> {
  try {
    const raw = await postParsed('/api/login/GetUserInfo', envelope({ access_token: accessToken }), z.unknown());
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
  // organizeId/topOrganizeId là dữ liệu tường minh (chon-co-so/menu khớp org
  // hiện tại) — giữ; credential/field kỹ thuật khác vẫn strip.
  return stripPayload(
    await postParsed('/api/organize/OrgList', svcEnvelope('', operator), SysOrgVoRowsSchema, await svcAuth(operator)),
    ['organizeId', 'topOrganizeId'],
  );
}

export async function getDepartList(operator?: SvcOperatorContext | null) {
  return stripPayload(
    await postParsed('/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema, await svcAuth(operator)),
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
  return stripPayload(
    await postParsed('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), z.object({ total: z.number().int().nonnegative(), rows: SysUserVORowsSchema.nullable().optional() }), await svcAuth(operator)),
    ['organizeId', 'topOrganizeId'],
  );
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
        ? await postParsed('/api/login/BuildLoginStatusOpr', svcEnvelope(operator.userId, operator), OperatorModelSchema, auth)
        : operator;
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: full.roleIdList ?? [],
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: full.userId ?? operator.userId ?? undefined,
    ValidLimit: true,
  });
  return stripPayload(await postParsed('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth));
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
  const existing = operator.departmentCode?.trim();
  if (existing) return existing;
  if (!operator.userId) return null;
  const auth = await svcAuth(operator);
  const full = await postParsed(
    '/api/login/BuildLoginStatusOpr',
    svcEnvelope(operator.userId, operator),
    OperatorModelSchema,
    auth,
  );
  return full.departmentCode?.trim() || null;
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
  const userId = operator.userId ?? undefined;
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const token = await getUserToken(operator);
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: [],
    IsRoot: false,
    IsAdministrator: false,
    UserId: userId,
    ValidLimit: true,
    MenuAppId: baseApiAppId(),
  });
  const raw = await postParsed(
    '/api/system/GetMenuListbyAppId',
    { ...envelope(req), OrganizeId: operator.topOrganizeId ?? undefined },
    BaseApiMenuRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeMenuNode);
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, envelope AppId His.NextJS (mẫu verify dot-53). */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return stripPayload(await postParsed('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRowsSchema, await svcAuth(operator)));
}
