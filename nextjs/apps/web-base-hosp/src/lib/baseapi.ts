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
// dot-2116: rows passthrough (mảng object rỗng) còn trần — 1 dòng null/số/chuỗi/mảng lồng ném vỡ cả danh sách
// menu/ứng dụng, trong khi pagedRows (dot-2108/2114) và baseapi
// sett/cis/or/pds/mobile (dot-2115) đã lọc dòng object thật. Dòng gốc
// là entity object (List<SysModuleVO>/List<AuthAppVO> — HIS.BaseAPI
// SystemController/SysUserController); lọc dòng rác, data không phải
// mảng vẫn fail-closed như cũ, bản .nullable() giữ nguyên null.
export const BaseApiRowsSchema = z
  .array(z.unknown())
  .transform((rows) =>
    rows.filter(
      (r): r is Record<string, unknown> =>
        !!r && typeof r === 'object' && !Array.isArray(r),
    ),
  );

// dot-2118: z.array(XSchema) strict còn trần ở BaseAPI — 1 dòng
// null/số/chuỗi/mảng lồng hoặc thiếu field bắt buộc (DrugUsage
// yfId/yfCode/yfmc, SysDepartment id, SysUserVO id/topOrganizeId/
// account) ném vỡ cả danh sách, trong khi BaseApiRowsSchema
// (dot-2116) đã lọc dòng rác cho passthrough và sett/cis/or/pds/
// sample/mobile đã chốt typed rows ở dot-2117. Backend HIS.BaseAPI
// trả List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75) + rows
// List<SysUserVO> (SysUserController.cs:28) — dòng hợp lệ giữ
// nguyên output schema cũ (kể cả guard field dot-2077/2078),
// dòng rác bị bỏ, không bịa danh tính; data không phải mảng vẫn
// fail-closed, bản .nullable().optional() giữ null/undefined.
export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(z.unknown()).transform((rows, ctx): T[] => {
    const valid = rows.flatMap((r) => {
      const parsed = rowSchema.safeParse(r);
      return parsed.success ? [parsed.data] : [];
    });
    // Mảng có dòng mà 0 dòng hợp lệ = lệch schema, fail-closed
    // như cũ thay vì rỗng giả (mẫu dot-2117).
    if (rows.length > 0 && valid.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Không có dòng dữ liệu hợp lệ' });
      return z.NEVER;
    }
    return valid;
  });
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
  return baseApi().post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiRowsSchema, auth);
}

/**
 * Danh sách ứng dụng đã đăng ký — JWT-gated, chỉ dùng để PROBE.
 * AuthAppVO chưa có schema trong @his-next/shared-types (chưa kiểm chứng field)
 * nên validate data passthrough; khi mở khóa mới đối chiếu field thật với
 * Base.Domain rồi thêm schema.
 */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRowsSchema, await svcAuth(operator));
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
  return baseApi().post('/api/system/GetAppMenuList', envelope({ ...req, MenuAppId: operator.menuAppId ?? baseApiAppId() }), BaseApiRowsSchema);
}
