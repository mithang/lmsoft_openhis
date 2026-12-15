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
import { ApiClient } from '@his-next/api-client';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  formatDotNetTimestamp,
  LoginBOSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { md5 } from './md5';

let _client: ApiClient | null = null;

export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: data };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở client (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5(passwordPlain) });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật. */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), z.array(DrugUsageSchema));
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post(
    '/api/system/GetDrugFormulationUsageList',
    envelope(''),
    z.array(DrugFormulationUsageSchema),
  );
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

export async function probeMenuList() {
  return baseApi().post(
    '/api/system/GetMenuList',
    envelope({ RoleIdList: [], IsRoot: false, IsAdministrator: false, ValidLimit: true }),
    z.array(z.object({}).passthrough()),
  );
}

export async function probeOrgList() {
  return baseApi().post('/api/organize/OrgList', envelope(''), z.array(z.object({}).passthrough()));
}

export async function probeDepartList() {
  return baseApi().post(
    '/api/organize/GetsysDepartList',
    envelope(''),
    z.array(z.object({}).passthrough()),
  );
}

export async function probeSysUserPage() {
  return baseApi().post(
    '/api/sysuser/GetSysUserPage',
    envelope({
      order: 'asc',
      sort: 'Account',
      offset: 0,
      limit: 5,
      search: '',
      queryParams: { keyword: '' },
    }),
    z.object({ total: z.number(), rows: z.array(z.object({}).passthrough()).nullable().optional() }),
  );
}
