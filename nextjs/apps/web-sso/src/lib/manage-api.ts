import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import { authCenterUrl, manageApiUrl } from './env';
import { normalizeRegApp, type RegApp } from './reg-apps';
import { decodeJwtExp } from './user-token';
import { pickIdentityText } from './identity-text';

/**
 * Client BFF gọi WebAPI.Manage 8016 (central API) — dot-103 (#102: chi tiết
 * 1 ứng dụng đã đăng ký, mở rộng #58). Chỉ 1 endpoint đọc, đã probe PASS.
 *
 * Luồng xác thực (đúng mẫu vendor `AuthenManageHelper.GetToken()`, theo
 * `web-mrqc/src/lib/manage-api.ts` dot-60):
 * - BFF gọi AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"His.NextJS", Data:"API.Manage"}` → app-token target `API.Manage`,
 *   TTL 1h (probe-gate dot-103: 200 / code 10000, JWT 3 phần, len 1131).
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`), KHÔNG ghi
 *   file/log/commit, KHÔNG trả ra browser.
 * - Mỗi request 8016 bọc envelope vendor `RequestBus`:
 *   `{AppId, OrganizeId, Timestamp:"yyyy-MM-dd HH:mm:ss", Data}`
 *   + header `Authorization: Bearer <app-token>` (ApiClient tự redact
 *   header này khi log lỗi).
 *
 * ĐIỂM KHÁC BIỆT QUAN TRỌNG so với các action 8016 khác (đã chứng minh bằng
 * probe-gate dot-103, không đoán): `ApplicationQuery` dùng `request.AppId`
 * (envelope) làm KHÓA TRA CỨU app cần xem — KHÔNG phải AppId của caller.
 * Probe: envelope AppId=`His.NextJS` → đúng 1 dòng His.NextJS;
 * envelope AppId=`HIS.BaseAPI` → đúng 1 dòng HIS.BaseAPI (AuthId khác,
 * AppName khác). Vì vậy `getAppDetail(appId)` đặt envelope AppId = appId
 * được yêu cầu, còn token vẫn xin bằng AppId BFF `His.NextJS`.
 * - AppId không tồn tại → 200 / BusData code 40004 "Không tìm thấy ứng dụng
 *   đích", data `{}` (probe bogus dot-103) → ApiClient ném ApiError code
 *   40004; BFF route/page dịch thành 404 + thông báo rõ, không crash.
 * - BFF KHÔNG tự mint JWT, KHÔNG dùng token user cho central API.
 * - Chỉ-đọc: `AddApplication`/`DelApplication` là ghi, chờ quyết #1 —
 *   không có hàm, không có route, không nút.
 */

/** AppId BFF His.NextJS — friend → API.Manage (Sys_Auth_AppFriend zt=1, parent đăng ký 2026-12-13 theo lệnh user). */
export const MANAGE_APP_ID = 'His.NextJS';
/** Target token cho WebAPI.Manage. */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/** Tổ chức demo — giá trị mặc định đã probe (dùng khi session thiếu TopOrganizeId). */
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

const AppTokenSchema = z.object({ Token: z.string().min(1) }).passthrough();

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let _manageClient: ApiClient | null = null;
function manageClient(): ApiClient {
  _manageClient ??= new ApiClient({ baseUrl: manageApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _manageClient;
}

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;

/** App-token target API.Manage; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post('/api/Auth/GetAppToken', { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET }, AppTokenSchema);
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

/** Timestamp envelope vendor: "yyyy-MM-dd HH:mm:ss" (đúng format probe đã gọi thành công). */
export function formatManageTimestamp(d = new Date()): string {
  // dot-2050: Timestamp envelope là giờ tường naive (không múi giờ)
  // — gốc .NET gửi DateTime.Now trên server bệnh viện (ICT), backend
  // chỉ bắt buộc có Timestamp, không kiểm cửa sổ lệch giờ (mẫu Herp
  // dot-1693). Getter local trên container UTC lệch -7 giờ; nay quy
  // instant về Asia/Ho_Chi_Minh, giữ nguyên định dạng. Date invalid
  // fallback giờ hiện tại thay chuỗi NaN (mẫu Sett dot-1637).
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(safe).map((p) => [p.type, p.value]),
  );
  const hour = String(Number(parts.hour) % 24).padStart(2, '0');
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day} ${hour}:${parts.minute}:${parts.second}`;
}

/**
 * Envelope `RequestBus` gửi WebAPI.Manage.
 * `queryAppId` = AppId của app cần tra cứu (đối với ApplicationQuery);
 * các action khác dùng AppId caller thì truyền MANAGE_APP_ID.
 */
export function manageEnvelope<T>(data: T, organizeId: string, queryAppId: string = MANAGE_APP_ID) {
  return { AppId: queryAppId, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data };
}

// dot-2076 (mẫu dot-2073/2074/2075): inline nullable cũ ném vỡ cả
// danh sách/envelope vì 1 field sai kiểu, z.number() còn cho
// Infinity/NaN lọt thành số giả. Chỉ chuỗi thật (nguyên văn) + số
// hữu hạn mới thành chuỗi, chỉ số hữu hạn thật mới là số; bool/
// Infinity/NaN/object/mảng -> null (thiếu), null/thiếu giữ nguyên.
const optStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const optNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );
const AppDetailSchema = z
  .object({
    AuthId: optStr,
    AppId: optStr,
    AppName: optStr,
    Domain: optStr,
    Host: optStr,
    AuthType: optNum,
  })
  .passthrough();

/**
 * #102 — Chi tiết 1 ứng dụng đã đăng ký qua
 * `POST api/AppManage/ApplicationQuery` (probe-gate dot-103 PASS).
 * Trả đúng 6 field có thật: AuthId, AppId, AppName, Domain, Host, AuthType
 * (1=Web, 2=WebApi — xem `authTypeLabel` ở reg-apps.ts). Domain/Host rỗng
 * trên demo thì giữ rỗng, không bịa giá trị. Không có friend list hay
 * secret trong response — không bao giờ hiện secret.
 * AppId không tồn tại → ném ApiError code 40004 (BFF dịch thành 404).
 */
export async function getAppDetail(appId: string, operator: OperatorModel): Promise<RegApp> {
  const cleanId = appId.trim();
  if (!cleanId) throw new Error('Thiếu mã ứng dụng cần xem chi tiết');
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  const token = await getAppToken();
  const raw = await manageClient().post(
    '/api/AppManage/ApplicationQuery',
    manageEnvelope('', organizeId, cleanId),
    AppDetailSchema as z.ZodType<z.infer<typeof AppDetailSchema>>,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const app = normalizeRegApp(raw);
  if (!app.appId) throw new ApiError('Không tìm thấy ứng dụng đích', { code: 40004, status: 200 });
  return app;
}

/**
 * dot-142 — Thêm/xóa ứng dụng đăng ký qua WebAPI.Manage
 * `POST api/AppManage/AddApplication|DelApplication` (endpoint sẵn có,
 * AppManageController bọc IAppManageDmnService.AddAuthApp/DelAuthApp).
 * Envelope AppId = His.NextJS (caller), Data = AuthAppVO. Response
 * AddApplication là SysAuthAppEntity — chỉ trả field an toàn, không secret.
 */
export interface AppWriteInput {
  appId: string;
  appName: string;
  domain?: string;
  host?: string;
  authType?: number;
  authId?: string;
}

const AppWriteResultSchema = z
  .object({
    AuthId: optStr,
    AppId: optStr,
    AppName: optStr,
    authId: optStr,
    appId: optStr,
    appName: optStr,
  })
  .passthrough();

export async function addApplication(app: AppWriteInput, operator: OperatorModel) {
  if (!app.appId.trim() || !app.appName.trim()) {
    throw new Error('Mã ứng dụng và tên ứng dụng không được để trống');
  }
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  const token = await getAppToken();
  const raw = await manageClient().post(
    '/api/AppManage/AddApplication',
    manageEnvelope(
      {
        AppId: app.appId.trim(),
        AppName: app.appName.trim(),
        Domain: app.domain ?? '',
        Host: app.host ?? '',
        AuthType: app.authType ?? 1,
      },
      organizeId,
    ),
    AppWriteResultSchema as z.ZodType<z.infer<typeof AppWriteResultSchema>>,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  // dot-2068: AuthId/AppId/AppName trắng/'Infinity' ở khóa đầu không
  // chặn alias thật/fallback app đã gửi (mẫu pickIdentityText dot-2064).
  return {
    authId: pickIdentityText(raw, 'AuthId', 'authId') || null,
    appId: pickIdentityText(raw, 'AppId', 'appId') || app.appId,
    appName: pickIdentityText(raw, 'AppName', 'appName') || app.appName,
  };
}

export async function delApplication(app: AppWriteInput, operator: OperatorModel) {
  // dot-1401: DelAuthApp backend chỉ đọc/Require AuthId (thiếu -> FailedException
  // "Vui lòng truyền quyền hệ thống Id"); trước đây FE chỉ check appId nên dòng
  // thiếu authId gửi AuthId='' và chắc chắn Fail ở backend.
  if (!app.authId?.trim()) throw new Error('Thiếu mã ủy quyền (AuthId) của ứng dụng cần xóa');
  if (!app.appId.trim()) throw new Error('Thiếu mã ứng dụng cần xóa');
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  const token = await getAppToken();
  const raw = await manageClient().post(
    '/api/AppManage/DelApplication',
    manageEnvelope(
      {
        AuthId: app.authId ?? '',
        AppId: app.appId.trim(),
        AppName: app.appName ?? '',
        AuthType: app.authType ?? 1,
      },
      organizeId,
    ),
    z.unknown(),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return { deleted: raw !== false, appId: app.appId };
}
