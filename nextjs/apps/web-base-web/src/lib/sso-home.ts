/**
 * Trang chủ SSO cho Login/ReturnSSOHome (dot-3349, mục #7 ma trận
 * review100): gốc Redirect(SSOHomeHost) khi đã cấu hình, thiếu thì về
 * Login/Index của cổng này. Phía Next.js SSOHomeHost là env SSO_URL
 * (server-side, vd http://127.0.0.1:5208 — host-bound 127.0.0.1, không
 * localhost). Fail-closed theo mẫu web-base-hosp (login-target.ts):
 * chỉ http/https, không userinfo, không backslash, path không bắt đầu
 * `//`; query/hash bị cắt. Sai/thiếu -> null để route về /login đúng
 * gốc, không tự đoán host khi vận hành chưa cấu hình.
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

/** Token an toàn để đưa vào tên cookie Set-Cookie (không chèn header). */
export function isSafeCookieToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9._-]+$/.test(value);
}
