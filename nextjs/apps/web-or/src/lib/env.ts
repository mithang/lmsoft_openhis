/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác.
 * dot-1879: URL/AppId/tài khoản dịch vụ đệm khoảng trắng (dán từ .env/
 * compose) trước đây qua guard truthy rồi fetch/AppId/Account trần hỏng
 * oan, env toàn khoảng trắng còn không báo thiếu cấu hình mà lỗi URL
 * khó hiểu ở downstream — bản sao sót trim SVC_NEXTJS_ACCOUNT ở
 * user-token (đường OR.API qua svcNextjsAccount chưa trim). Trim các
 * giá trị định danh/URL, trắng = thiếu như chưa đặt; MẬT KHẨU/secret
 * (redisPassword/sessionSecret/svcNextjsPassword) giữ nguyên văn. */
/**
 * dot-1894: env URL suy biến '/'/'///'/' / ' trim còn '/' truthy qua
 * guard thiếu cấu hình rồi strip `/` cuối thành '' — downstream fetch
 * URL tương đối/rỗng hoặc Redis '' thay vì báo thiếu cấu hình rõ ràng
 * (cùng lớp guard '/' resolveSsoLoginUrl dot-1885-verify mục 5).
 * Strip xong rỗng = thiếu cấu hình như chưa đặt; URL thật giữ nguyên.
 */
function envUrl(name: string, example: string): string {
  const v = process.env[name]?.trim().replace(/\/+$/, '');
  if (!v) throw new Error(`Thiếu cấu hình ${name} (vd ${example})`);
  return v;
}
export function baseApiUrl(): string {
  return envUrl('BASE_API_URL', 'http://127.0.0.1:7001');
}
export function baseApiAppId(): string {
  return process.env.BASE_API_APP_ID?.trim() || 'HIS.BaseAPI';
}
export function ssoUrl(): string {
  return envUrl('SSO_URL', 'http://127.0.0.1:5208');
}
/** AuthCenter (8015) — cấp JWT theo user thật (GetUserToken, dot-107 #59). */
export function authCenterUrl(): string {
  return envUrl('AUTHCENTER_URL', 'http://127.0.0.1:8015');
}
export function sessionSecret(): string {
  return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  return envUrl('REDIS_URL', 'redis://127.0.0.1:6379');
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  return process.env.REDIS_PASSWORD || '';
}
/** WebAPI.Manage — central API (port 8016, dot-125 #137: HisDoctorQuery nhân viên). */
export function manageApiUrl(): string {
  return envUrl('MANAGE_API_URL', 'http://127.0.0.1:8016');
}

/** OR.API (5331) — endpoint parity dot-152 bọc controller gốc OR Web. */
export function orApiUrl(): string {
  return envUrl('OR_API_URL', 'http://127.0.0.1:5331');
}
export function svcNextjsAccount(): string {
  const v = process.env.SVC_NEXTJS_ACCOUNT?.trim();
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ BFF)');
  return v;
}
export function svcNextjsPassword(): string {
  const v = process.env.SVC_NEXTJS_PASSWORD;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ BFF)');
  return v;
}
