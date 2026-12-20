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
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  if (!next) return '/';
  if (/[\u0000-\u0020\u007f]/.test(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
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
