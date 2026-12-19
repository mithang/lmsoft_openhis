/**
 * Màn hình phòng chờ kết hợp #43 (dot-38) — logic thuần (dễ unit test).
 *
 * Ghép 3 thứ đã có thành một màn hình TV tự chạy:
 * - Bảng hàng đợi #3 (QueueBoard, chế độ `tv`: số lớn, tự làm mới 60s).
 * - Gọi số giọng nói #23 (call-number.ts — TTS tiếng Việt + chuông).
 * - Khối thông báo #32 xoay vòng (hospital-notices.ts — nội dung tĩnh).
 *
 * Hằng số hiển thị:
 * - TV_AUTO_REFRESH_MS = 60_000 — bảng hàng đợi tự làm mới mỗi 60 giây
 *   (như #11 wall mode; trang hàng đợi thường là 30 giây).
 * - NOTICE_ROTATE_MS = 12_000 — khối thông báo đổi tin mỗi 12 giây.
 */

/** Bảng hàng đợi trên màn hình TV tự làm mới mỗi 60 giây. */
export const TV_AUTO_REFRESH_MS = 60_000;

/** Khối thông báo xoay vòng mỗi 12 giây. */
export const NOTICE_ROTATE_MS = 12_000;

/**
 * Tin tiếp theo trong vòng xoay (quay vòng về 0 khi hết danh sách).
 * total <= 0 thì ở yên 0 (không có tin nào để xoay).
 */
export function nextNoticeIndex(current: number, total: number): number {
  // dot-1651: total/current NaN/Infinity/lẻ/âm thành index NaN -> khối tin
  // rỗng giả + "Tin NaN/n"; chỉ nguyên hợp lệ mới xoay.
  if (!Number.isInteger(total) || total <= 0) return 0;
  if (!Number.isInteger(current) || current < 0 || current >= total) return 0;
  return (current + 1) % total;
}
