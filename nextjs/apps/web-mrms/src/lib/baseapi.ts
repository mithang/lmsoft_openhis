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
import { normalizeMenuNode, type MenuNode } from './menu';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal MRMS.
 * Sao theo mẫu web-sample (Phase 0), đổi AppId mặc định sang MR (appsettings.json: AppId "MR")
 * (AppId này đã verify live: CheckPwd với AppId=MR trả 10000 cho 000000 (verify ở vòng này)).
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

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (MRMS không có luồng hồ sơ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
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
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng (UserId)');
  const token = await getUserToken(operator);
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: [],
    IsRoot: false,
    IsAdministrator: false,
    UserId: userId,
    ValidLimit: true,
    MenuAppId: baseApiAppId(),
  });
  const raw = await baseApi().post(
    '/api/system/GetMenuListbyAppId',
    { ...envelope(req), OrganizeId: operator.topOrganizeId ?? undefined },
    z.array(z.object({}).passthrough()),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeMenuNode);
}
