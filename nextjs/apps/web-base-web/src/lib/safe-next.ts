/**
 * Đích chuyển hướng sau đăng nhập/nhận phiên — chỉ path tương đối
 * cùng origin (dot-3395, vòng 9 slice 2/6, họ F1 L1).
 *
 * Trước dot-3395 luật này chỉ nằm trong sso-adopt (route adopt áp
 * đúng) còn LoginForm đẩy thẳng `searchParams.get('next')` vào
 * router.push: liên kết `/login?next=https://...` hoặc
 * `next=//host-la` đăng nhập xong là rời cổng sang host lạ
 * (open-redirect), `next=/api/auth/return-sso-home` còn tự hủy
 * phiên vừa mint. Helper thuần (không import Redis/session) để cả
 * client LoginForm lẫn server sso-adopt dùng chung một luật:
 * - Chỉ `/...` tương đối; tuyệt đối, `//host`, backslash -> `/`.
 * - Ký tự điều khiển/khoảng trắng (kể cả CRLF đã giải mã từ query)
 *   -> `/`: không để đích bẩn lọt vào header Location/router.
 * - `/login` (kể cả query/hash/subpath) -> `/`: đã đăng nhập mà
 *   quay lại biểu mẫu là vòng lặp khó hiểu.
 * - `/api/...` -> `/`: đích sau đăng nhập là trang, không phải
 *   endpoint (tránh GET tự hủy phiên/đăng xuất qua liên kết next).
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  if (!next) return '/';
  if (/[\u0000-\u0020\u007f]/.test(next)) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return '/';
  }
  if (
    next === '/login' ||
    next.startsWith('/login?') ||
    next.startsWith('/login#') ||
    next.startsWith('/login/')
  ) {
    return '/';
  }
  if (next === '/api' || next.startsWith('/api/')) return '/';
  return next;
}
