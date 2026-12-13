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
import { getUserToken } from './user-token';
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
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), z.array(DrugUsageSchema));
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), z.array(DrugFormulationUsageSchema));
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
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu Id tổ chức');
  return baseApi().post(
    '/api/organize/OrgList',
    { AppId: baseApiAppId(), OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: '' },
    z.array(SysOrgVoSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

export async function buildLoginStatusOprForOperator(operator: OperatorModel) {
  const token = await getUserToken(operator);
  const userId = operator.userId ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu Id người dùng');
  const organizeId = operator.topOrganizeId ?? operator.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu Id tổ chức');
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

export async function getOrgList() {
  return baseApi().post('/api/organize/OrgList', envelope(''), z.array(SysOrgVoSchema));
}

export async function getDepartList() {
  return baseApi().post('/api/organize/GetsysDepartList', envelope(''), z.array(SysDepartmentSchema));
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
  return baseApi().post('/api/sysuser/GetSysUserPage', envelope(req), z.object({ total: z.number(), rows: z.array(SysUserVOSchema).nullable().optional() }));
}

export async function getMenuList(operator: { userId?: string | null; roleIdList?: string[] | null; isRoot?: boolean; isAdministrator?: boolean }) {
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: operator.roleIdList ?? [],
    IsRoot: operator.isRoot ?? false,
    IsAdministrator: operator.isAdministrator ?? false,
    UserId: operator.userId ?? undefined,
    ValidLimit: true,
  });
  // SysModuleVO chưa kiểm chứng field -> validate BusResult với data passthrough.
  return baseApi().post('/api/system/GetMenuList', envelope(req), z.array(z.object({}).passthrough()));
}
