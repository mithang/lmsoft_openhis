/**
 * Đích redirect sau đăng nhập/adopt — CHỈ cho path tương đối cùng origin.
 * Helper THUẦN (không import `node:*`/Redis) để cả LoginForm (client),
 * route sso-adopt (server) dùng chung một luật — trước dot-1852 luật này
 * nằm trong `sso-adopt.ts` (kéo ioredis) nên LoginForm không dùng được
 * và push thẳng `?next=` nguyên văn (open-redirect).
 * `/`, `/lich-mo`, `/phong-mo?x=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng → `/`.
 * dot-1852: ký tự điều khiển/khoảng trắng trong đích cũng → `/` — trình
 * duyệt bỏ tab/LF/CR khi parse URL nên `/\t/evil.example` thành
 * `//evil.example` (protocol-relative) dù không bắt đầu bằng `//`.
 * dot-1939 (edge dot-1923-verify): đích tự quay trang login cũng → `/`
 * — gõ tay `/login/` khi chưa login khác `/login` nên middleware gắn
 * `x-login-next=/login/`, đăng nhập xong LoginForm push về trang login
 * lại (session đã hợp lệ mà vẫn ở form). Cùng lớp qua `?next=/login`,
 * `/login?next=...`, mã hoá `/%6cogin`, `/login%2f` và dot-segment
 * `/./login`, `/x/../login/` (trình duyệt/router chuẩn hoá về /login).
 * Chỉ so pathname đã chuẩn hoá/giải mã để nhận diện, đích hợp lệ vẫn
 * trả NGUYÊN VĂN (không trim, không viết lại); đích login fail-closed
 * về `/`, không fallback query (luật dot-1911 giữ nguyên).
 * dot-1957: dạng hoa/thường lẫn (`/LOGIN`, `/Login/`, `/%4cOGIN`)
 * lọt so khớp phân biệt hoa-thường — middleware chỉ nhận `/login`
 * thường là route công khai nên `/LOGIN` chưa login bị rewrite sang
 * form kèm x-login-next=/LOGIN (hoặc adopt 302 đích đó), đăng nhập
 * xong push/302 về `/LOGIN` không có route (chỉ có thư mục login
 * thường) -> 404 thay vì `/`. Nhận diện trang login không phân
 * biệt hoa-thường; đích thật khác hoa-thường (vd /LOGIN-history,
 * /lich-mo) vẫn trả nguyên văn như cũ.
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  if (!next) return '/';
  // dot-1982: bỏ regex ký tự điều khiển (lint no-control-regex ở
  // build) — kiểm mã ký tự tương đương hệt: <=0x20 (gồm khoảng
  // trắng/tab/LF/CR) hoặc 0x7f DEL đều từ chối như dot-1852.
  for (let i = 0; i < next.length; i++) {
    const code = next.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return '/';
  }
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  let pathname: string;
  try {
    pathname = new URL(next, 'http://or.invalid').pathname;
  } catch {
    return '/';
  }
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // Mã % hỏng: giữ pathname nguyên văn để so, không tự suy đích khác.
  }
  if (/^\/login\/*$/.test(decoded)) return '/';
  // dot-1957: /LOGIN, /Login/, /%4cOGIN cũng là đích trang login
  // (route thật chỉ có login thường) -> fail-closed như /login.
  if (/^\/login\/*$/i.test(decoded)) return '/';
  return next;
}

/**
 * Đích adopt từ header `x-adopt-next` (middleware rewrite) với fallback
 * `?next=` cho gọi trực tiếp. dot-1911: header rỗng/toàn khoảng trắng
 * (Headers/HTTP chuẩn hóa khoảng trắng bao thành '') qua `??` cũ che
 * mất `?next=` thật -> deep link rơi về `/` oan. Chỉ header vắng/rỗng/
 * toàn khoảng trắng mới fallback; header có nội dung vẫn thắng và
 * truyền NGUYÊN VĂN qua resolveSafeNextPath (đệm khoảng trắng vẫn bị
 * từ chối như dot-1852, không trim thành đích hợp lệ, không fallback
 * khi header có nội dung nhưng không hợp lệ).
 */
export function resolveAdoptNextPath(
  headerNext: string | null | undefined,
  queryNext: string | null | undefined,
): string {
  return resolveSafeNextPath(headerNext?.trim() ? headerNext : queryNext);
}

/**
 * Đích sau đăng nhập bằng form: header nội bộ `x-login-next` do
 * middleware gắn khi rewrite deep link sang /login (không có cookie
 * SSO) thắng `?next=` của URL gốc — `?next=` đó thuộc trang đích,
 * không phải chỉ thị đăng nhập. dot-1923: trước đây rewrite /login
 * không mang đích nên LoginForm chỉ thấy `?next=` vắng -> đăng nhập
 * xong rơi về `/`, mất deep link oan (đường adopt có cookie SSO đã
 * giữ đích qua `x-adopt-next` từ dot-91). Vào thẳng /login?next=...
 * thì header vắng (middleware xóa header giả từ client ở route công
 * khai) -> fallback query như cũ. Cùng luật dot-1911/1852: header
 * rỗng/toàn khoảng trắng mới fallback; header có nội dung truyền
 * nguyên văn qua resolveSafeNextPath, đệm khoảng trắng/đích xấu bị
 * từ chối về `/`, không trim thành hợp lệ, không fallback query.
 */
export function resolveLoginNextPath(
  headerNext: string | null | undefined,
  queryNext: string | null | undefined,
): string {
  return resolveAdoptNextPath(headerNext, queryNext);
}

/**
 * URL cổng SSO cho link "Mở trang đăng nhập chung" ở LoginForm (client
 * nên đọc NEXT_PUBLIC_SSO_URL, không dùng được ssoUrl() server-side
 * trong lib/env). dot-1885 (fix-forward tùy chọn của dot-1879-verify):
 * bản sao sót trim env dot-1879 — env đệm khoảng trắng (dán từ
 * .env/compose) qua `??` rồi href `${SSO_URL}/Login/Index` hỏng oan,
 * env rỗng/toàn khoảng trắng không về mặc định (`??` không bắt '   '
 * nên href thành '   /Login/Index'), `/` cuối thành `//Login/Index`.
 * Trim + trắng/rỗng = mặc định cũ + strip `/` cuối như các URL trong
 * lib/env; giá trị thật không đệm giữ nguyên.
 */
export function resolveSsoLoginUrl(raw: string | null | undefined): string {
  // dot-1894 (dot-1885-verify mục 5): env '/'/'///' trim còn '/'
  // truthy rồi strip thành '' -> href '/Login/Index' tương đối cùng
  // origin thay vì cổng SSO; strip xong rỗng = mặc định như trắng.
  const v = raw?.trim().replace(/\/+$/, '');
  if (!v) return 'http://127.0.0.1:5208';
  return v;
}
