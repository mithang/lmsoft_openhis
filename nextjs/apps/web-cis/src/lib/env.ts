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
/** AuthCenter (8015) — cấp JWT theo user thật (GetUserToken, dot-54 #59). */
export function authCenterUrl(): string {
  const v = process.env.AUTHCENTER_URL;
  if (!v) throw new Error('Thiếu cấu hình AUTHCENTER_URL (vd http://127.0.0.1:8015)');
  return v.replace(/\/+$/, '');
}
/** WebAPI.Manage — central API (port 8016, dot-72 #89: tra cứu LIS / PACS). */
export function manageApiUrl(): string {
  const v = process.env.MANAGE_API_URL;
  if (!v) throw new Error('Thiếu cấu hình MANAGE_API_URL (vd http://127.0.0.1:8016)');
  return v.replace(/\/+$/, '');
}
/** CIS.API — dữ liệu khám tra cứu (port 5334, dot-76 E4/E5). */
export function cisApiUrl(): string {
  const v = process.env.CIS_API_URL;
  if (!v) throw new Error('Thiếu cấu hình CIS_API_URL (vd http://127.0.0.1:5334)');
  return v.replace(/\/+$/, '');
}
/**
 * Sett.API — cổng đọc chỉ-đọc (port 7002, dot-110 #121): BFF CIS gọi
 * `POST api/PatientAnon/InHosPatientQuery` tokenless để lấy danh sách
 * nội trú (cùng endpoint web-sett đã wire ở #49). Sett.API KHÔNG có auth
 * middleware — các route PatientAnon đều [IgnoreTokenDecrypt], không yêu
 * cầu JWT/token (xem web-sett src/lib/settapi.ts).
 */
export function settApiUrl(): string {
  const v = process.env.SETT_API_URL;
  if (!v) throw new Error('Thiếu cấu hình SETT_API_URL (vd http://127.0.0.1:7002)');
  return v.replace(/\/+$/, '');
}
/**
 * Tài khoản dịch vụ cho BFF gọi CIS.API Auth/GetToken (dot-76, đường (b)).
 * Credential chỉ nằm ở env do người triển khai cấp (vd source từ file env
 * mode 600 ngoài repo) — KHÔNG commit, KHÔNG ghi log. BFF tự MD5 mật khẩu
 * lúc gọi GetToken; token GUID chỉ giữ in-memory server-side.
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
 * Mật khẩu Redis của stack (đã có trong ~/.redis.env, .NET dùng qua
 * RedisConfig__Connection). Tùy chọn ở code — nhưng trên VM này Redis bắt
 * buộc auth nên thiếu là adopt thất bại (về form login, không crash).
 */
export function redisPassword(): string {
  return process.env.REDIS_PASSWORD || '';
}
