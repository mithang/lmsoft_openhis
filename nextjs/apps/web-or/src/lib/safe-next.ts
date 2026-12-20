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
