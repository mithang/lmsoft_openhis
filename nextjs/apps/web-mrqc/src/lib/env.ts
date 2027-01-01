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
/** AuthCenter cấp JWT theo user thật (GetUserToken) — dot-53/dot-54. */
export function authCenterUrl(): string {
  const v = process.env.AUTHCENTER_URL;
  if (!v) throw new Error('Thiếu cấu hình AUTHCENTER_URL (vd http://127.0.0.1:8015)');
  return v.replace(/\/+$/, '');
}
/** WebAPI.Manage — central API MRQC (port 8016, dot-60). */
export function manageApiUrl(): string {
  const v = process.env.MANAGE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình MANAGE_API_URL (vd http://127.0.0.1:8016)');
  return v.replace(/\/+$/, '');
}
export function sessionSecret(): string {
  return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';
}
/** Redis chứa phiên SSO .NET (cùng Redis với stack .NET: 127.0.0.1:6379). */
export function redisUrl(): string {
  const v = process.env.REDIS_URL;
  if (!v) throw new Error('Thiếu cấu hình REDIS_URL (vd redis://127.0.0.1:6379)');
  return v.replace(/\/+$/, '');
}
/**
 * Mật khẩu Redis của stack (đã có trong ~/workspace/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  return process.env.REDIS_PASSWORD || '';
}
/** MRQC.API — endpoint QC nội bộ (hạng mục/chấm điểm/đơn xin), cổng 5320, dot-143. */
export function mrqcApiUrl(): string {
  const v = process.env.MRQC_API_URL;
  if (!v) throw new Error('Thiếu cấu hình MRQC_API_URL (vd http://127.0.0.1:5320)');
  return v.replace(/\/+$/, '');
}
/**
 * Tài khoản dịch vụ cho BFF gọi MRQC.API Auth/GetToken (mẫu CIS.API dot-76).
 * Credential chỉ qua env SVC_NEXTJS_*; BFF tự MD5 mật khẩu lúc gọi.
 */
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
 * EMR.API — đọc toàn văn văn bản hồ sơ (GetRecordContent) cho
 * MedicalCenter/PreView, vòng 18 S5. Mặc định cổng 5335 như web-emr
 * (contract dot-145); ghi đè bằng EMR_API_URL khi triển khai khác.
 */
export function emrApiUrl(): string {
  return (process.env.EMR_API_URL || 'http://127.0.0.1:5335').replace(/\/+$/, '');
}
