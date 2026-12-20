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
 */
export function arrangeDateFilterDefaults(now: Date = new Date()): {
  ksrq: string;
  jsrq: string;
} {
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const targetMonth = m === 12 ? 1 : m + 1;
  const targetYear = m === 12 ? y + 1 : y;
  const lastDayTarget = new Date(targetYear, targetMonth, 0).getDate();
  const jsrqDay = Math.min(now.getDate(), lastDayTarget);
  return { ksrq: fmt(y, m, 1), jsrq: fmt(targetYear, targetMonth, jsrqDay) };
}
