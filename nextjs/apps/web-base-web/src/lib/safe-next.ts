/**
 * Có ký tự điều khiển/khoảng trắng hay không — đúng tập cũ
 * U+0000..U+0020 và U+007F (dot-3415). Kiểm tra theo mã ký tự
 * thay cho biểu thức chính quy chứa ký tự điều khiển, vốn bị
 * luật lint `no-control-regex` chặn khi dựng bản; ngữ nghĩa
 * fail-closed giữ nguyên từng mã, không nới cũng không siết thêm.
 */
function hasControlOrSpace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return false;
}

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
  if (hasControlOrSpace(next)) return '/';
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
