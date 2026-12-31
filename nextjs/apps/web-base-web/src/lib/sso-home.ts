/**
 * Về trang chủ SSO — mục #7 ma trận review100 (`Login/ReturnSSOHome`,
 * PARTIAL) và quyết định cho mục #6 (`Login/GetUALoginAddres`, MISSING).
 *
 * Gốc .NET (`Newtouch.HIS.Base.Web/Controllers/LoginController.cs`
 * ReturnSSOHome): hủy phiên cổng này (RemoveCurrent), xóa cookie
 * `<AppId>_<UserCode>_LoginFlag` + `<AppId>_LoginFromFlag`, rồi
 * Redirect(SSOHomeHost); thiếu cấu hình thì về Login/Index. Phiên SSO
 * tự nó KHÔNG bị hủy ở gốc — giữ nguyên kiến trúc SSO (SSO 5208 +
 * Redis + cookie `His.SSO_...` là nguồn xác thực duy nhất, dot-96).
 *
 * SSOHomeHost phía Next là env `SSO_URL` (server-side, cùng cấu hình
 * sso-adopt dùng). Fail-closed như gốc thiếu cấu hình: sai/thiếu ->
 * null để route về `/login`, không tự đoán host, không open-redirect
 * qua giá trị cấu hình bẩn (userinfo/query/hash/backslash bị loại).
 *
 * Mục #6 GetUALoginAddres — quyết định đóng bằng fail-closed, KHÔNG
 * port chiều ra: gốc ghép địa chỉ cổng đích + `access_token` chính là
 * khóa phiên SSO trong Redis (`OHIS:<token>`). Trả token đó cho JS
 * trình duyệt qua BFF là lộ khóa phiên đăng nhập chung; caller thật
 * của action này là tile trên host SSO 5208 (chiều vào đã có
 * sso-adopt), cổng này không có nhu cầu sinh địa chỉ chiều ra và
 * không có registry host ứng dụng (AppAPIHost) để ghép đúng — bịa
 * host map là dữ liệu giả. Tiền lệ web-base-hosp giữ 404/405
 * fail-closed cho cùng action. Test dot3352 khóa: không route auth
 * nào trả access_token/token SSO ra response.
 */

import { sessionCookieSecureAttr } from './session';

/** Token an toàn để đưa vào tên cookie/Set-Cookie header. */
export function isSafeCookieToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9._-]+$/.test(value);
}

/**
 * Trang chủ SSO từ cấu hình vận hành: chỉ http/https, không userinfo,
 * không backslash, prefix path giữ nguyên (cắt slash thừa cuối).
 * Sai/thiếu -> null (route về `/login` đúng gốc thiếu SSOHomeHost).
 */
export function resolveSsoHomeUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  if (raw.includes('\\')) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (url.pathname.startsWith('//')) return null;
  const prefix = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${prefix}/`;
}

/**
 * Header xóa cookie flag — Secure khớp cookie lúc set.
 * Vòng 45 S2: dùng chung quyết định Secure với cookie phiên
 * (lib/session.ts vòng 43 S5: production HOẶC địa chỉ công
 * khai https) thay vì chỉ production — triển khai https mà
 * NODE_ENV không phải production trước đây xóa flag không
 * Secure trong khi cookie phiên cấp/xóa đều Secure, hai
 * header xóa của cùng response return-sso-home lệch nhau và
 * header xóa flag không khớp cookie flag đã cấp qua https.
 * http nội bộ/demo vẫn không ép Secure như cookie phiên.
 */
export function clearFlagCookieHeader(name: string): string {
  const secure = sessionCookieSecureAttr();
  return `${name}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
