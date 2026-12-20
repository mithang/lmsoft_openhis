/**
 * Đích redirect sau đăng nhập/adopt — CHỈ cho path tương đối cùng origin.
 * `/`, `/ho-so`, `/ho-so/xem-truoc?zyh=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng → `/`. Module thuần (không import server) để cả
 * LoginForm phía client và route adopt phía server dùng chung một luật,
 * không mở open-redirect qua `?next=` (dot-1608). dot-1616: từ chối mọi
 * ký tự điều khiển (U+0000–U+001F, U+007F) ở bất kỳ vị trí nào — WHATWG
 * URL parser loại bỏ tab/LF/CR nên `/<TAB>/evil.example` từng qua guard
 * rồi được giải thành `http://evil.example/` (bypass verify dot-1608).
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  // dot-1996: kiểm mã ký tự thay regex ký tự điều khiển (lint
  // no-control-regex) — tương đương hết: U+0000–U+001F hoặc U+007F.
  for (let i = 0; i < next.length; i++) {
    const code = next.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return '/';
  }
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
