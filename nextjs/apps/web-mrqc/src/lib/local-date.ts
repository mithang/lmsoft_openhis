/**
 * dot-1996 — ngày local bệnh viện `yyyy-MM-dd` (Asia/Ho_Chi_Minh) cho
 * input type=date / tham số ngày gửi API. Thay `formatDateISO` của
 * `@his-next/i18n`: bản dist i18n đang tiêu thụ không export tên đó
 * (import warning verify21) và vòng này không sửa packages/i18n —
 * cùng cách dot-1983 web-sso. KHÔNG dùng getter local
 * (getFullYear/getMonth/getDate): component render cả phía server
 * (container UTC) nên 00:00–06:59 ICT sẽ lùi 1 ngày và lệch
 * hydration; cũng KHÔNG cắt chuỗi ISO UTC (cùng lỗi lùi ngày).
 * Không truyền value = hôm nay (ICT). Ngữ nghĩa giữ nguyên dot-1242.
 */
export function formatLocalDate(value: Date = new Date()): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
      .formatToParts(value)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}
