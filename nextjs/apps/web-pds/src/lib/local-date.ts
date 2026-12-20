/**
 * dot-1549 (fix-forward verify dot-1518): format ngày "yyyy-MM-dd".
 * KHÔNG dùng `toISOString().slice(0, 10)` (ngày UTC lùi 1 ở Asia/Saigon).
 * dot-2044: cũng KHÔNG dùng getter local (getFullYear/getMonth/getDate):
 * các trang mặc định ngày render phía server, container chạy UTC nên
 * 00:00–06:59 ICT getter local vẫn là hôm qua — ngày mặc định lọc
 * (hôm nay, hôm nay-31, ngày mai, đầu tháng) đều lùi 1 ngày/1 tháng so
 * với gốc .NET `DateTime.Now` trên server bệnh viện. Nay mọi đường qua
 * lịch bệnh viện Asia/Ho_Chi_Minh tường minh (như web-mrqc dot-1996,
 * web-herp dot-1693), không phụ thuộc TZ tiến trình/trình duyệt.
 */
const hospitalFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const pad = (n: number) => String(n).padStart(2, '0');
const fmt = (y: number, m: number, d: number) =>
  `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;

/** Thành phần ngày bệnh viện (ICT) của một thời điểm. */
export function hospitalDateParts(d: Date): { year: number; month: number; day: number } {
  const parts: Record<string, number> = {};
  for (const part of hospitalFormatter.formatToParts(d)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return { year: parts.year, month: parts.month, day: parts.day };
}

export function formatLocalDate(d: Date): string {
  const p = hospitalDateParts(d);
  return fmt(p.year, p.month, p.day);
}

/**
 * dot-2044: ngày bệnh viện cộng/trừ `days` ngày (hôm nay-31, ngày mai).
 * Tính trên lịch ICT bằng số học UTC của (năm, tháng, ngày) ICT — không
 * dựng `new Date(now.getFullYear(), ...)` vì getter local trên server
 * UTC đã lùi ngày trước khi cộng/trừ.
 */
export function hospitalDateOffset(d: Date, days: number): string {
  const p = hospitalDateParts(d);
  const shifted = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
  return fmt(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
}

/** dot-2044: ngày 01 tháng hiện tại theo lịch bệnh viện (kssj gốc). */
export function hospitalMonthStart(d: Date): string {
  const p = hospitalDateParts(d);
  return fmt(p.year, p.month, 1);
}

/**
 * dot-1757: cộng/trừ tháng như `DateTime.AddMonths` của gốc .NET — ngày
 * vượt cuối tháng đích thì kẹp về ngày cuối tháng đích. KHÔNG dựng thẳng
 * `new Date(y, m - k, d)`: JS tràn sang tháng sau (31/03 - 1 tháng thành
 * 03/03 thay vì 28/02; 31/08 - 2 tháng thành 01/07 thay vì 30/06) nên
 * ngày bắt đầu lọc bị đẩy muộn, cắt mất chứng từ/phiếu lĩnh cuối kỳ
 * trước. Gốc: ReceiptApproval `AddMonths(-2)`, ApplyOutStock
 * `AddMonths(-1)`.
 * dot-2044: mốc tháng lấy theo lịch bệnh viện; kết quả dựng 12:00 UTC
 * của ngày đích để `formatLocalDate` (ICT) ra đúng ngày đích ở mọi TZ.
 */
export function addMonthsClamped(d: Date, months: number): Date {
  const p = hospitalDateParts(d);
  const first = new Date(Date.UTC(p.year, p.month - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return new Date(
    Date.UTC(
      first.getUTCFullYear(),
      first.getUTCMonth(),
      Math.min(p.day, lastDay),
      12,
    ),
  );
}
