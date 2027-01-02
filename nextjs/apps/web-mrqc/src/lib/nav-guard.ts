/**
 * MRQC r72 S2: chốt chống điều hướng chồng cho NavLink (Shell)
 * và ContentLink.
 *
 * Truy vết residual "TypeError: Error in input stream" sau vòng
 * 69/70: toàn bộ src không còn liên kết Next tự tải trước,
 * không gọi hàm tải trước của router, hover -> bấm nhanh vòng 71 sạch
 * 3/3, nhưng bấm menu chuẩn vẫn tái hiện một lần ở chunk router
 * của Next. Đọc bản cài Next 15.5.31
 * (dist/client/components/router-reducer/fetch-server-response.js):
 * fetch RSC chỉ bị hủy chủ động khi pagehide; lỗi stream còn lại
 * chỉ phát sinh khi stream RSC đang bay bị cắt/hủy giữa chừng,
 * và Next ghi lỗi đó ra console trong nhánh catch. Nguồn cắt
 * stream phía client còn lại trong code ứng dụng là điều hướng
 * chồng: NavLink/ContentLink trước đây gọi router.push vô điều
 * kiện, nên bấm đúp cùng một mục (hoặc bấm lại mục của trang
 * hiện tại) mở thêm một fetch RSC force-dynamic chồng lên stream
 * đang bay, stream trước bị thay thế/hủy giữa chừng.
 *
 * Chốt này chặn đúng hai trường hợp đó mà không đổi hành vi
 * thường: đích trùng trang hiện tại (bỏ phần #hash) thì không
 * điều hướng; cùng một cặp trang hiện tại -> đích vừa được nhận
 * trong cửa sổ chờ thì lần bấm lặp bị bỏ qua. Bấm sang đích khác
 * vẫn được nhận ngay (người dùng đổi ý), cửa sổ chờ hết hạn thì
 * bấm lại được nếu điều hướng trước không thành. Phím bổ trợ/
 * chuột giữa không qua chốt này (trình duyệt tự mở tab mới).
 */
const PENDING_WINDOW_MS = 15_000;

let pending: { key: string; at: number } | null = null;

function stripHash(url: string): string {
  const hashAt = url.indexOf('#');
  return hashAt === -1 ? url : url.slice(0, hashAt);
}

/**
 * Nhận một lần điều hướng client khi bấm thường. Trả về true nếu
 * được phép router.push(href), false nếu là bấm trùng trang hiện
 * tại hoặc bấm lặp cùng đích đang chờ.
 */
export function claimClientNavigation(href: string, current: string, now: number = Date.now()): boolean {
  const target = stripHash(href);
  if (target === '' || target === stripHash(current)) return false;
  const key = `${stripHash(current)}->${target}`;
  if (pending && pending.key === key && now - pending.at < PENDING_WINDOW_MS) return false;
  pending = { key, at: now };
  return true;
}
