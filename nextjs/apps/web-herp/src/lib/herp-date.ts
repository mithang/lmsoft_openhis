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
// dot-1789 (fix-forward verify dot-1777): đệm năm đủ 4 chữ số —
// năm 0100-0999 trước đây ra "999-01-01" không hợp lệ cho ô
// input type=date (chuỗi ma hiện trống); sentinel 0001 vẫn về
// '' ở herpDateInputValue như pin dot-1777.
const fmtDate = (y: number, m: number, d: number) =>
  `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;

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

/**
 * dot-1769: giá trị prefill cho ô `input type=date` khi bấm Sửa.
 * Herp.API serialize DateTime "yyyy-MM-dd HH:mm:ss"
 * (ApiControllerBase DateFormatString) nên dòng giấy phép mang
 * qxrq/sxrq dạng "2026-12-20 00:00:00"; prefill nguyên văn vào
 * ô date là giá trị không hợp lệ — trình duyệt hiện ô trống dù
 * state vẫn giữ chuỗi datetime, người dùng tưởng ngày bắt buộc
 * bị mất/nhập lại làm đổi ngày gốc (gốc Licence/Form cũng cắt
 * data.qxrq.substring(0,10) khi nạp sửa). Nay cắt đúng phần ngày
 * yyyy-mm-dd (kèm biến thể dd/MM/yyyy của ô WdatePicker gốc),
 * ngày lịch không tồn tại/kiểu lạ -> '' để câu bắt buộc chạy
 * thay vì giữ chuỗi ma không hiện được. Chỉ prefill hiển thị:
 * khóa gửi đi vẫn fld.name chuẩn, giá trị gửi là yyyy-mm-dd như
 * ô date người dùng tự chọn.
 */
export function herpDateInputValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(s);
  const dmy = iso ? null : /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!iso && !dmy) return '';
  const year = Number(iso ? iso[1] : dmy![3]);
  const month = Number(iso ? iso[2] : dmy![2]);
  const day = Number(iso ? iso[3] : dmy![1]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year
    || check.getUTCMonth() !== month - 1
    || check.getUTCDate() !== day
  ) return '';
  return fmtDate(year, month, day);
}
