/**
 * dot-1983 — ngày local bệnh viện `yyyy-MM-dd` (Asia/Ho_Chi_Minh) cho
 * input type=date / tham số ngày gửi API (tjrq workspace). Thay
 * `formatDateISO` của `@his-next/i18n`: bản dist i18n đang tiêu thụ
 * không còn export tên đó, và vòng này không sửa packages/i18n.
 * KHÔNG dùng `formatDate` của i18n — đó là ngày hiển thị `dd/MM/yyyy`,
 * phá value của input type=date. KHÔNG dùng getter local
 * (getFullYear/getMonth/getDate): component render cả phía server
 * (container UTC) nên 00:00–06:59 ICT sẽ lùi 1 ngày và lệch hydration;
 * cũng KHÔNG `toISOString().slice(0, 10)` (ngày UTC, cùng lỗi).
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
