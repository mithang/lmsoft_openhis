/**
 * Đích điều hướng sau đăng nhập — helper thuần, dùng được cả ở BFF
 * (sso-adopt, server) lẫn LoginForm (client). Tách khỏi sso-adopt.ts vì
 * file đó import ioredis/env server-only, client không import được.
 *
 * Luật gốc: UALogin chỉ Redirect(returnUrl) khi Url.IsLocalUrl(returnUrl),
 * còn lại về Home/Index. Ở Next, đích không hợp lệ về `/` (fail-closed,
 * không mở open-redirect qua `?next=` của sso-adopt lẫn form login trực
 * tiếp — trước dot-2475 LoginForm push thẳng searchParams.next chưa kiểm).
 */

/**
 * Đích redirect sau adopt/login — CHỈ path tương đối cùng origin.
 * `/`, `/to-chuc`, `/du-lieu-co-ban/danh-muc-thuoc?x=1` được; URL tuyệt
 * đối, `//evil`, backslash, khoảng trắng/control (kể cả `/\t/evil`,
 * CRLF chèn header Location) → `/`.
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  if (!next.startsWith('/') || next.startsWith('//')) return '/';
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f]/.test(next)) return '/';
  return next;
}

/**
 * Đích adopt lấy từ request — theo thứ tự: query `next`, rồi `next` trong
 * URL thô, rồi header `x-adopt-next` do middleware đặt. Cả ba đều qua
 * resolveAdoptTarget (chống open-redirect).
 *
 * Bối cảnh (fix deep link dot-91): middleware rewrite sang
 * `/api/auth/sso-adopt?next=<đường gốc>` làm mất `next` ở
 * `req.nextUrl.searchParams` — deep link rơi về `/` (route handler đọc
 * `req.nextUrl` là URL gốc pre-rewrite). URL thô + header là hai kênh dự
 * phòng độc lập với cơ chế rewrite của Next.js.
 */
export function adoptTargetFromRequest(req: {
  nextUrl: { searchParams: URLSearchParams };
  url: string;
  headers: { get(name: string): string | null };
}): string {
  const fromNextUrl = req.nextUrl.searchParams.get('next');
  if (fromNextUrl) return resolveAdoptTarget(fromNextUrl);
  try {
    const fromRawUrl = new URL(req.url).searchParams.get('next');
    if (fromRawUrl) return resolveAdoptTarget(fromRawUrl);
  } catch {
    // URL thô không parse được — rơi xuống header.
  }
  return resolveAdoptTarget(req.headers.get('x-adopt-next'));
}

/** SSO mặc định local — đúng host-bound 127.0.0.1, không localhost. */
export const DEFAULT_SSO_LOGIN_URL = 'http://127.0.0.1:5208/Login/Index';

/**
 * URL trang đăng nhập chung (A096 ReturnSSOHome phía hiển thị: gốc
 * redirect SSOHomeHost đã cấu hình, thiếu thì về Login/Index).
 * NEXT_PUBLIC_SSO_URL là cấu hình vận hành nhưng vẫn fail-closed:
 * chỉ http/https, không userinfo, không query/hash; sai/thiếu →
 * mặc định 127.0.0.1:5208. Path prefix (nếu có) được giữ, slash
 * thừa ở cuối bị cắt để không ra `//Login/Index`.
 */
export function resolveSsoLoginUrl(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) return DEFAULT_SSO_LOGIN_URL;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return DEFAULT_SSO_LOGIN_URL;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return DEFAULT_SSO_LOGIN_URL;
  }
  if (url.username || url.password) return DEFAULT_SSO_LOGIN_URL;
  const prefix = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${prefix}/Login/Index`;
}
