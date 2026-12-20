/**
 * dot-2042: format ngày "yyyy-MM-dd", KHÔNG dùng
 * `toISOString().slice(0, 10)` (UTC lùi 1 ngày 00:00–07:00 ICT).
 * dot-2049: cũng KHÔNG dùng getter local (getFullYear/getMonth/
 * getDate) — như PDS dot-2044/MRQC dot-1996, lịch bệnh viện
 * Asia/Ho_Chi_Minh tường minh: trình duyệt/máy ngoài múi giờ bệnh
 * viện từng cho kssj/jssj mặc định Hljl lệch 1 ngày so với gốc
 * .NET `DateTime.Now` trên server bệnh viện, cắt ghi chép hôm nay.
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

/** Ngày bệnh viện cộng/trừ `days` ngày (số học UTC trên lịch ICT). */
export function hospitalDateOffset(d: Date, days: number): string {
  const p = hospitalDateParts(d);
  const shifted = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
  return fmt(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
}

/**
 * Ngày bệnh viện cộng/trừ `years` năm như `DateTime.AddYears` gốc:
 * 29/02 kẹp 28/02 năm đích không nhuận (JS setFullYear tràn 01/03).
 */
export function hospitalYearOffset(d: Date, years: number): string {
  const p = hospitalDateParts(d);
  const year = p.year + years;
  const lastDay = new Date(Date.UTC(year, p.month, 0)).getUTCDate();
  return fmt(year, p.month, Math.min(p.day, lastDay));
}
