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
 * CRLF chèn header Location), dot-segment/encoded tạo `//` sau chuẩn
 * hoá (`/..//evil`, `/%2f%2fevil`, dot-2684) → `/`.
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  if (!next.startsWith('/') || next.startsWith('//')) return '/';
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f]/.test(next)) return '/';
  // dot-2684: lớp decode/chuẩn hoá phía sau (router.push, Location,
  // proxy) có thể biến đích trông-nội-bộ thành host ngoài:
  // - dot-segment `/..//evil`, `/.//evil`, `/%2e%2e//evil` chuẩn hoá
  //   thành path `//evil` (WHATWG URL) — một số client giải tiếp
  //   thành host evil.
  // - slash/backslash/control mã hoá trong PATH (`/%2f%2fevil`,
  //   `/%5cevil`, `/%09/evil`) decode thành `//`/`/\`/tab.
  // Chỉ kiểm path (trước ?/#): encoded trong query là dữ liệu tìm
  // kiếm hợp lệ, giữ nguyên. Mã hoá hỏng (%zz) fail-closed về `/`.
  const path = next.split(/[?#]/)[0];
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(path);
  } catch {
    return '/';
  }
  if (decodedPath.startsWith('//') || decodedPath.startsWith('/\\')) return '/';
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f]/.test(decodedPath)) return '/';
  try {
    if (new URL(next, 'http://local.invalid').pathname.startsWith('//')) return '/';
    // dot-2691: tổ hợp encoded dot-segment + encoded slash
    // (`/%2e%2e/%2fevil`, `/..%2f%2fevil`, `/a/%2e%2e/%2fevil`)
    // decode một lớp thành `/..//evil` — chuẩn hoá chuỗi gốc không
    // thấy `//` (pathname `/%2fevil`), phải chuẩn hoá cả decodedPath
    // mới lộ path `//evil` mà lớp decode phía sau giải thành host
    // ngoài. Đích nội bộ (`/a/b/../c`, `/a/%2e%2e/c`) chuẩn hoá
    // không bắt đầu `//` nên giữ nguyên.
    if (new URL(decodedPath, 'http://local.invalid').pathname.startsWith('//')) return '/';
  } catch {
    return '/';
  }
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
function parseSsoBaseUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  // dot-2684: backslash thô bị URL parser của scheme đặc biệt lặng lẽ
  // đổi thành '/' (`http://host\@evil` -> path `/@evil`) — cấu hình
  // chứa backslash là sai/độc, fail-closed thay vì đoán ý vận hành.
  if (raw.includes('\\')) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  // dot-2684: prefix `//...` fail-closed (một số client giải
  // `http://host//evil/Login` lệch host). Query/hash vẫn bỏ như
  // dot-2475 (chủ đích: host lấy từ config, query bị cắt nên không
  // giấu được đích chuyển hướng).
  if (url.pathname.startsWith('//')) return null;
  const prefix = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${prefix}`;
}

export function resolveSsoLoginUrl(raw: string | null | undefined): string {
  const base = parseSsoBaseUrl(raw);
  return base ? `${base}/Login/Index` : DEFAULT_SSO_LOGIN_URL;
}

/**
 * Trang chủ SSO cho A096 ReturnSSOHome (route return-sso-home):
 * gốc Redirect(SSOHomeHost), thiếu cấu hình -> Login/Index của cổng.
 * Khác resolveSsoLoginUrl (hiển thị, có mặc định local), ở đây
 * sai/thiếu trả null để route về /login đúng gốc, không tự đoán host
 * khi vận hành chưa cấu hình SSO_URL.
 */
export function resolveSsoHomeUrl(raw: string | null | undefined): string | null {
  const base = parseSsoBaseUrl(raw);
  return base ? `${base}/` : null;
}
