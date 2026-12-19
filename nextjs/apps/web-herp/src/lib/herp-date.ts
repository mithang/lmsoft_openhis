/**
 * dot-1693: ngày/giờ mặc định Herp theo giờ Việt Nam tường minh.
 *
 * Gốc .NET render mặc định bằng `DateTime.Now` trên server bệnh
 * viện (giờ Việt Nam): Query/Approval/MyTemporaryCrkdj hôm nay,
 * ApplyOutStock AddMonths(-1)..hôm nay, PurchasingPlan/Order đầu
 * tháng..hôm nay, Purchase/Index -6 tháng..hôm nay, Licence/Form
 * qxrq hôm nay + sxrq AddYears(1), envelope Timestamp =
 * DateTime.Now (Lib Request.cs; backend Herp chỉ bắt buộc có
 * Timestamp, không kiểm cửa sổ lệch giờ). Next trước đây dùng
 * getFullYear/getMonth/getDate theo TZ của tiến trình Next: nếu
 * server chạy UTC thì 00:00-07:00 ICT ngày mặc định lùi một ngày
 * (đầu tháng lùi một tháng) và Timestamp lệch 7 giờ so với gốc;
 * riêng giay-phep đã tự vá Asia/Ho_Chi_Minh từ dot-1589. Nay mọi
 * đường mặc định qua helper này, không phụ thuộc TZ tiến trình
 * hay trình duyệt.
 */

export const HERP_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export interface HerpVietnamParts {
  year: number;
  /** 1-12. */
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: HERP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const pad = (n: number) => String(n).padStart(2, '0');
const fmtDate = (y: number, m: number, d: number) =>
  `${y}-${pad(m)}-${pad(d)}`;

/** Thành phần ngày/giờ Việt Nam của một thời điểm (instant). */
export function herpVietnamParts(now = new Date()): HerpVietnamParts {
  const parts: Record<string, number> = {};
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    // hourCycle h23 cho 00-23; % 24 phòng engine trả 24 lúc nửa đêm.
    hour: parts.hour % 24,
    minute: parts.minute,
    second: parts.second,
  };
}

/** Hôm nay giờ Việt Nam, `yyyy-mm-dd` cho ô date. */
export function herpVietnamToday(now = new Date()): string {
  const p = herpVietnamParts(now);
  return fmtDate(p.year, p.month, p.day);
}

/** Ngày đầu tháng hiện tại giờ Việt Nam, `yyyy-mm-01`. */
export function herpVietnamFirstOfMonth(now = new Date()): string {
  const p = herpVietnamParts(now);
  return fmtDate(p.year, p.month, 1);
}

/**
 * Hôm nay giờ Việt Nam cộng `years` năm như DateTime.AddYears gốc:
 * 29/02 + 1 năm kẹp về 28/02, không tràn 01/03 như Date JS.
 */
export function herpVietnamTodayPlusYears(
  years: number,
  now = new Date(),
): string {
  const p = herpVietnamParts(now);
  const year = p.year + years;
  const lastDay = new Date(Date.UTC(year, p.month, 0)).getUTCDate();
  return fmtDate(year, p.month, Math.min(p.day, lastDay));
}

/** Timestamp envelope `yyyy-mm-ddTHH:mm:ss` giờ Việt Nam. */
export function herpVietnamTimestamp(now = new Date()): string {
  const p = herpVietnamParts(now);
  return `${fmtDate(p.year, p.month, p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
}
