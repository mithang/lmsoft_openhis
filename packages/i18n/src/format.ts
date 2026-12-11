/**
 * Format ngày/tiền/số đúng vi-VN — BẮT BUỘC dùng qua module này, không tự
 * format bằng toString()/toLocaleString() không tham số.
 *
 * Bài học xương máu (culture fix D-CULTURE-FIX-001): form POST decimal '37.5'
 * thành 375 khi sai culture. Ở tầng hiển thị, Intl.NumberFormat('vi-VN') là
 * chốt chặn: 37.5 -> "37,5"; 1234567.89 -> "1.234.567,89".
 */
export const LOCALE = 'vi-VN' as const;
export const TIME_ZONE = 'Asia/Ho_Chi_Minh' as const;

const numberFmt = new Intl.NumberFormat(LOCALE);
const numberFmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currencyFmt = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'VND' });
const currencyFmtNoSymbol = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const dateFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const timeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false });

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return numberFmt.format(value);
}

export function formatNumber2(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return numberFmt2.format(value);
}

/** Tiền VND: 1234567 -> "1.234.567 ₫". */
export function formatCurrencyVND(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return currencyFmt.format(value);
}

export function formatCurrencyVNDNoSymbol(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return currencyFmtNoSymbol.format(value);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return dateTimeFmt.format(d);
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return timeFmt.format(d);
}

/**
 * Parse số người dùng nhập theo vi-VN ("37,5" -> 37.5; "1.234.567,89" -> 1234567.89).
 * Dùng khi nhận input tiền/số từ form — không dùng Number("37,5") (ra NaN).
 */
export function parseViNumber(input: string): number | null {
  const s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  const normalized = s.replace(/\./g, '').replace(',', '.');
  const n = Number(normalized);
  return Number.isNaN(n) ? null : n;
}
