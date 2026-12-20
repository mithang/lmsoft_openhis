/**
 * Đích redirect sau adopt/login — CHỈ cho path tương đối cùng origin.
 * Helper thuần (không import Redis/env) để cả server (sso-adopt) lẫn
 * client (LoginForm) dùng chung một luật chống open-redirect (dot-530).
 * `/`, `/workspace`, `/quan-tri/menu?x=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng, ký tự điều khiển (CRLF/NUL/tab/DEL — chống
 * response-splitting qua Location) → `/`.
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  if (/[\u0000-\u001f\u007f]/.test(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
