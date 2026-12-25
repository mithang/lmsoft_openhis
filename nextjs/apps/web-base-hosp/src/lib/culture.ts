/**
 * dot-2539 (review80 slice3, X-11 culture vi-VN): ngày dd/MM/yyyy
 * parity gốc — Program.cs HOSP.Web đặt culture vi-VN (binding ngày
 * dd/MM/yyyy) và ViDateTimeJsonConverter HOSP.API thử dd/MM/yyyy
 * trước ISO rồi mới US MM/dd/yyyy.
 *
 * Phía Next input type=date chỉ nhận yyyy-MM-dd. Trước đây
 * dateInputValue giữ nguyên chuỗi không phải tiền tố ISO (vd
 * '02/01/1990' nạp vào input date hiện trống nhưng state vẫn giữ,
 * submit gửi nguyên chuỗi mơ hồ) và cắt 10 ký tự đầu bất kể ngày
 * có tồn tại ('2026-02-30' qua required rồi gửi backend). Nay
 * parse fail-closed tại đây:
 * - Nhận ISO yyyy-MM-dd (kèm giờ [T ]HH:mm[:ss[.frac]] hợp lệ,
 *   dạng GetFormJson/API trả) và dd/MM/yyyy (d/M/yyyy, kèm giờ
 *   tùy chọn — đúng họ format đầu của converter gốc).
 * - Ngày phải tồn tại thật trên lịch (29/02 chỉ năm nhuận),
 *   giờ/phút/giây trong miền; năm 0001-9999.
 * - KHÔNG đoán US MM/dd: '01/13/2026' trả '' thay vì lặng lẽ
 *   hiểu 13/01 như fallback cuối của converter — giao diện
 *   vi-VN không sinh dạng US, đoán là ghi sai ngày.
 * - Còn lại (object/bool/số/rác) -> '' như thiếu dữ liệu.
 * Thuần, để test khóa ma trận ngày.
 */

function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

function isRealTime(hh?: string, mm?: string, ss?: string): boolean {
  if (hh === undefined) return true;
  return Number(hh) <= 23 && Number(mm) <= 59 && (ss === undefined || Number(ss) <= 59);
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Chuỗi ngày gốc/API -> 'yyyy-MM-dd' cho input date, hỏng -> ''. */
export function parseViDateToIso(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(s);
  if (iso) {
    const [, y, mo, d, hh, mm, ss] = iso;
    return isRealCalendarDate(Number(y), Number(mo), Number(d)) && isRealTime(hh, mm, ss)
      ? `${y}-${mo}-${d}`
      : '';
  }
  const vi = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (vi) {
    const [, d, mo, y, hh, mm, ss] = vi;
    return isRealCalendarDate(Number(y), Number(mo), Number(d)) && isRealTime(hh, mm, ss)
      ? `${y}-${pad2(Number(mo))}-${pad2(Number(d))}`
      : '';
  }
  return '';
}

/** Hiển thị dd/MM/yyyy từ ngày thật; hỏng/thiếu -> '—' (không bịa 30/02). */
export function formatViDateDisplay(raw: unknown): string {
  const iso = parseViDateToIso(raw);
  if (!iso) return '—';
  const [y, mo, d] = iso.split('-');
  return `${d}/${mo}/${y}`;
}
