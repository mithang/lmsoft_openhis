/**
 * dot-1667: mặc định filter ngày của grid sắp xếp gốc
 * (OpArrangement/Index.cshtml): txt_ksrq = DateTime.Now "01/MM/yyyy"
 * (ngày 1 tháng hiện tại), txt_jsrq = DateTime.Now.AddMonths(1)
 * "dd/MM/yyyy". Next.js trước đây không có filter ksrq/jsrq nên grid
 * GetGridList hiện mọi thời gian, lệch gốc (backend chỉ lọc
 * a.sssj between @ksrq and @jsrq+1 ngày khi cả hai khác null —
 * OpArrangementDmnService.GetArrangeList).
 *
 * AddMonths của .NET kẹp ngày cuối tháng (31/01 -> 28/02, năm nhuận
 * 29/02); helper sao đúng semantics đó. Giá trị trả yyyy-MM-dd cho
 * input type=date + DTO DateTime? (mẫu lich-mo ksrq/jsrq sẵn có);
 * người dùng xóa một trong hai -> buildParams gửi null -> backend
 * bỏ lọc ngày như gốc khi ô trống.
 *
 * dot-2044: mốc "hôm nay" lấy theo lịch bệnh viện Asia/Ho_Chi_Minh
 * tường minh thay getter local — dashboard render phía server
 * (container UTC) nên 00:00–06:59 ICT getter local là hôm qua, ca mổ
 * "hôm nay" tra nhầm ngày hôm trước; đầu tháng còn lùi cả tháng.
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

function hospitalParts(now: Date): { year: number; month: number; day: number } {
  const parts: Record<string, number> = {};
  for (const part of hospitalFormatter.formatToParts(now)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return { year: parts.year, month: parts.month, day: parts.day };
}

/** dot-2044: hôm nay yyyy-MM-dd theo lịch bệnh viện (dashboard ORPatList). */
export function hospitalToday(now: Date = new Date()): string {
  const p = hospitalParts(now);
  return fmt(p.year, p.month, p.day);
}

export function arrangeDateFilterDefaults(now: Date = new Date()): {
  ksrq: string;
  jsrq: string;
} {
  const p = hospitalParts(now);
  const targetMonth = p.month === 12 ? 1 : p.month + 1;
  const targetYear = p.month === 12 ? p.year + 1 : p.year;
  const lastDayTarget = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const jsrqDay = Math.min(p.day, lastDayTarget);
  return { ksrq: fmt(p.year, p.month, 1), jsrq: fmt(targetYear, targetMonth, jsrqDay) };
}
