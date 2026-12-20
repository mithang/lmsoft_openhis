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
  // Ký tự điều khiển (CRLF/NUL/tab/DEL) bằng vòng lặp charCode — không
  // dùng regex chứa ký tự điều khiển (eslint no-control-regex, dot-1983).
  for (let i = 0; i < next.length; i += 1) {
    const c = next.charCodeAt(i);
    if (c <= 0x1f || c === 0x7f) return '/';
  }
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
