/** Env server-side cho BFF. Lỗi rõ ràng nếu thiếu — không default lén sang host khác. */
export function baseApiUrl(): string {
  const v = process.env.BASE_API_URL;
  if (!v) throw new Error('Thiếu env BASE_API_URL (vd http://127.0.0.1:7001)');
  return v.replace(/\/+$/, '');
}
export function baseApiAppId(): string {
  return process.env.BASE_API_APP_ID || 'HIS.BaseAPI';
}
export function ssoUrl(): string {
  const v = process.env.SSO_URL;
  if (!v) throw new Error('Thiếu env SSO_URL (vd http://127.0.0.1:5208)');
  return v.replace(/\/+$/, '');
}
/** Sett.API .NET thật (http://127.0.0.1:7002) — không yêu cầu JWT (xem lib/settapi.ts). */
export function settApiUrl(): string {
  return (process.env.SETT_API_URL || 'http://127.0.0.1:7002').replace(/\/+$/, '');
}
export function sessionSecret(): string {
  return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';
}
