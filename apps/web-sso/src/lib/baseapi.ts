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
import { BFF_APP_ID, getUserToken } from './user-token';
import { normalizeRegApp, type RegApp } from './reg-apps';
export { authTypeLabel, normalizeRegApp, type RegApp } from './reg-apps';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal SSO.
 * Sao theo mẫu web-sample (Phase 0) + web-mrqc (P1), đổi AppId mặc định sang
 * His.SSO (verify trong HIS.SSO/appsettings.json: BusinessConfig.AppId =
 * "His.SSO" — AppId này là danh tính của chính cổng SSO .NET 5208).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — đã mở khóa
 *  cho GetRegAppList ở dot-53 (#58): BFF xin JWT theo user thật từ AuthCenter
 *  8015 (`@/lib/user-token`, GetUserToken caller His.NextJS) rồi gọi kèm
 *  `Authorization: Bearer <token>`; các hàm còn lại vẫn BLOCKED cho tới khi
 *  có vòng mở tương tự:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetAppMenuList
 *  BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. Các hàm
 *  JWT-gated chưa mở dưới đây chỉ dùng để PROBE trạng thái thật (route
 *  /api/connection-status) — không bịa dữ liệu từ lỗi 401.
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

function envelope<T>(data: T, appId = baseApiAppId()) {
  return { AppId: appId, Timestamp: formatDotNetTimestamp(), Data: data };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (SSO không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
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

/**
 * Danh sách ứng dụng đã đăng ký — ĐÃ MỞ KHÓA ở dot-53 (#58).
 * - Gọi `POST api/system/GetRegAppList` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Envelope AppId = `His.NextJS` (app BFF đã đăng ký) — đúng body đã verify
 *   sống 2 lần ở vòng BFF-APP-REG (`{"AppId":"His.NextJS"}` → code 10000,
 *   12 app); `{}` → 40004 "AppId bắt buộc phải truyền".
 * - AuthAppVO (code vendor, Sys_Auth_App zt=1): AuthId, AppId, AppName,
 *   Domain, Host, AuthType (1=Web, 2=WebApi). Endpoint KHÔNG trả zt — service
 *   lọc zt=1 ở server (`GetByWhere(p => p.zt == "1")`) nên mọi dòng trả về
 *   đều là ứng dụng đang hoạt động; UI hiển thị đúng trạng thái đó, không bịa
 *   thêm cột zt.
 */
export async function getRegAppList(operator: OperatorModel): Promise<RegApp[]> {
  const token = await getUserToken(operator);
  const raw = await baseApi().post(
    '/api/system/GetRegAppList',
    envelope('', BFF_APP_ID),
    z.array(z.object({}).passthrough()),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeRegApp);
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
  return baseApi().post('/api/system/GetAppMenuList', envelope({ ...req, MenuAppId: operator.menuAppId ?? baseApiAppId() }), z.array(z.object({}).passthrough()));
}
