/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */
// dot-1651: env toàn khoảng trắng/có khoảng trắng quanh trước đây qua guard
// `if (!v)` rồi fetch " http://.../ " hỏng khó hiểu / AppId " " gửi xuống
// gốc. URL/AppId/account trim + trắng = thiếu; mật khẩu KHÔNG trim giá trị
// thật, chỉ trắng-hoàn-toàn mới coi là thiếu.
function requiredEnv(name: string, hint: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Thiếu cấu hình ${name} (vd ${hint})`);
  return v;
}
// dot-1675: URL env toàn "/" bị strip thành '' (fetch tương đối hỏng khó
// hiểu, optional không về fallback), "http://"/không scheme/thiếu host
// cũng vậy. Chỉ URL parse được + scheme http/https/redis(s) + có host
// mới thật; giá trị thật (kèm path/credentials) giữ nguyên từng ký tự.
function validServiceUrl(v: string): string | null {
  const stripped = v.replace(/\/+$/, '');
  try {
    const u = new URL(stripped);
    if (!['http:', 'https:', 'redis:', 'rediss:'].includes(u.protocol) || !u.hostname) return null;
    return stripped;
  } catch {
    return null;
  }
}
function requiredUrl(name: string, hint: string): string {
  const v = validServiceUrl(requiredEnv(name, hint));
  if (!v) throw new Error(`Thiếu cấu hình ${name} (vd ${hint})`);
  return v;
}
function optionalUrl(name: string, fallback: string): string {
  const v = process.env[name]?.trim();
  return (v && validServiceUrl(v)) || fallback;
}
export function baseApiUrl(): string {
  return requiredUrl('BASE_API_URL', 'http://127.0.0.1:7001');
}
export function baseApiAppId(): string {
  return process.env.BASE_API_APP_ID?.trim() || 'HIS.BaseAPI';
}
export function ssoUrl(): string {
  return requiredUrl('SSO_URL', 'http://127.0.0.1:5208');
}
/** AuthCenter (8015) — cấp app-token cho BFF (dot-79: GetsysDepartList + GetsysPatiAreaList + GetsysWardDeptRelation). */
export function authCenterUrl(): string {
  return requiredUrl('AUTHCENTER_URL', 'http://127.0.0.1:8015');
}
/** WebAPI.Manage 8016 — danh mục phí GetChargeItemPage (dot-116 #128). */
export function manageApiUrl(): string {
  return requiredUrl('MANAGE_API_URL', 'http://127.0.0.1:8016');
}
/** Sett.API .NET thật (http://127.0.0.1:7002) — không yêu cầu JWT (xem lib/settapi.ts). */
export function settApiUrl(): string {
  return optionalUrl('SETT_API_URL', 'http://127.0.0.1:7002');
}
export function sessionSecret(): string {
  return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  return requiredUrl('REDIS_URL', 'redis://127.0.0.1:6379');
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  const v = process.env.REDIS_PASSWORD;
  // dot-1664: mật khẩu toàn khoảng trắng = chưa cấu hình (không thử auth
  // bằng "   "); giá trị thật có khoảng trắng quanh giữ nguyên.
  return !v || v.trim() === '' ? '' : v;
}

/** HOSP.API 5333 — BaseController (dot-162: User_SubmitPersonalPassword). */
export function hospApiUrl(): string {
  return optionalUrl('HOSP_API_URL', 'http://127.0.0.1:5333');
}
/** Tài khoản dịch vụ BFF svc-nextjs (dot-160: JWT dịch vụ trang chủ qua AuthCenter). */
export function svcNextjsAccount(): string {
  return requiredEnv('SVC_NEXTJS_ACCOUNT', 'tài khoản dịch vụ BFF');
}
export function svcNextjsPassword(): string {
  const v = process.env.SVC_NEXTJS_PASSWORD;
  if (!v || v.trim() === '') throw new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ BFF)');
  return v;
}
