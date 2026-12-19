/**
 * Đích redirect sau đăng nhập/adopt — CHỈ cho path tương đối cùng origin.
 * `/`, `/ho-so`, `/ho-so/xem-truoc?zyh=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng → `/`. Module thuần (không import server) để cả
 * LoginForm phía client và route adopt phía server dùng chung một luật,
 * không mở open-redirect qua `?next=` (dot-1608).
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
