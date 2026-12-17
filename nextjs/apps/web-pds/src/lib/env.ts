/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */
export function baseApiUrl(): string {
  const v = process.env.BASE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình BASE_API_URL (vd http://127.0.0.1:7001)');
  return v.replace(/\/+$/, '');
}
export function baseApiAppId(): string {
  return process.env.BASE_API_APP_ID || 'HIS.BaseAPI';
}
export function ssoUrl(): string {
  const v = process.env.SSO_URL;
  if (!v) throw new Error('Thiếu cấu hình SSO_URL (vd http://127.0.0.1:5208)');
  return v.replace(/\/+$/, '');
}
export function sessionSecret(): string {
  return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';
}
/** AuthCenter (8015) — cấp app-token cho BFF (dot-73 #82). */
export function authCenterUrl(): string {
  const v = process.env.AUTHCENTER_URL;
  if (!v) throw new Error('Thiếu cấu hình AUTHCENTER_URL (vd http://127.0.0.1:8015)');
  return v.replace(/\/+$/, '');
}
/** WebAPI.Manage (8016) — danh mục thuốc GetMedicineList (dot-73 #82). */
export function manageApiUrl(): string {
  const v = process.env.MANAGE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình MANAGE_API_URL (vd http://127.0.0.1:8016)');
  return v.replace(/\/+$/, '');
}
/** PDS.API (5337) — tồn kho Stock/query + bộ phận nhà thuốc (dot-73 #82). */
export function pdsApiUrl(): string {
  const v = process.env.PDS_API_URL;
  if (!v) throw new Error('Thiếu cấu hình PDS_API_URL (vd http://127.0.0.1:5337)');
  return v.replace(/\/+$/, '');
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). (dot-88, theo mẫu dot-84.) */
export function redisUrl(): string {
  const v = process.env.REDIS_URL;
  if (!v) throw new Error('Thiếu cấu hình REDIS_URL (vd redis://127.0.0.1:6379)');
  return v.replace(/\/+$/, '');
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  return process.env.REDIS_PASSWORD || '';
}

/** Tài khoản dịch vụ BFF svc-nextjs (dot-160: JWT dịch vụ trang chủ qua AuthCenter). */
export function svcNextjsAccount(): string {
  const v = process.env.SVC_NEXTJS_ACCOUNT;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ BFF)');
  return v;
}
export function svcNextjsPassword(): string {
  const v = process.env.SVC_NEXTJS_PASSWORD;
  if (!v) throw new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ BFF)');
  return v;
}
/**
 * Sett.API .NET thật (mặc định http://127.0.0.1:7002, ghi đè SETT_API_URL) —
 * dot-163: api/OutpatientPharmacy/* phát thuốc ngoại trú. Cùng mẫu web-sett.
 */
export function settApiUrl(): string {
  return (process.env.SETT_API_URL || 'http://127.0.0.1:7002').replace(/\/+$/, '');
}
