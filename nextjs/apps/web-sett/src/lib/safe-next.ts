/**
 * Đích redirect sau đăng nhập/adopt — CHỈ path tương đối cùng origin.
 * `/`, `/tong-quan?x=1` được; `https://...`, `//evil`, backslash,
 * chuỗi rỗng -> `/` (chống open-redirect qua `?next=`).
 * dot-1611: tách khỏi sso-adopt (server-only, kéo ioredis) để LoginForm
 * client dùng cùng một luật — trước đây LoginForm `router.push(next)`
 * thẳng, `?next=//evil`/`https://evil` lọt.
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  if (!next) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
