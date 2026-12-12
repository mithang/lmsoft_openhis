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
export function sessionSecret(): string {
  return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';
}
/** AuthCenter (8015) — cấp app-token cho BFF (dot-73 #82). */
export function authCenterUrl(): string {
  const v = process.env.AUTHCENTER_URL;
  if (!v) throw new Error('Thiếu env AUTHCENTER_URL (vd http://127.0.0.1:8015)');
  return v.replace(/\/+$/, '');
}
/** WebAPI.Manage (8016) — danh mục thuốc GetMedicineList (dot-73 #82). */
export function manageApiUrl(): string {
  const v = process.env.MANAGE_API_URL;
  if (!v) throw new Error('Thiếu env MANAGE_API_URL (vd http://127.0.0.1:8016)');
  return v.replace(/\/+$/, '');
}
/** PDS.API (5337) — tồn kho Stock/query + bộ phận nhà thuốc (dot-73 #82). */
export function pdsApiUrl(): string {
  const v = process.env.PDS_API_URL;
  if (!v) throw new Error('Thiếu env PDS_API_URL (vd http://127.0.0.1:5337)');
  return v.replace(/\/+$/, '');
}
