/**
 * Đích redirect sau đăng nhập/adopt — CHỈ path tương đối cùng origin.
 * `/`, `/tong-quan?x=1` được; `https://...`, `//evil`, backslash,
 * chuỗi rỗng -> `/` (chống open-redirect qua `?next=`).
 * dot-1621: chứa ký tự điều khiển/khoảng trắng (\u0000-\u0020, gồm
 * tab/LF/CR/space) -> `/` — URL parser xoá tab/LF/CR nên
 * `/\t/evil.example` thành `http://evil.example/` (bypass dot-1611).
 * dot-1611: tách khỏi sso-adopt (server-only, kéo ioredis) để LoginForm
 * client dùng cùng một luật — trước đây LoginForm `router.push(next)`
 * thẳng, `?next=//evil`/`https://evil` lọt.
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  // dot-1633: runtime không phải chuỗi (cast từ envelope/header lạ) không
  // crash .startsWith; DEL/C1 control (\u007f-\u009f) cũng từ chối như
  // \u0000-\u0020 — không để ký tự điều khiển lọt vào Location/router.
  if (typeof next !== 'string' || !next) return '/';
  if (/[\u0000-\u0020]/.test(next)) return '/';
  if (/[\u007f-\u009f]/.test(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
