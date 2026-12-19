/**
 * dot-1554: khoảng ngày mặc định lưới ký nhận theo gốc
 * RecordManage/Views/Record/Receive.cshtml:120-122 — txt_ksrq =
 * ngày 01 của tháng hiện tại ("01/MM/yyyy"), txt_jsrq = ngày mai
 * (DateTime.Now.AddDays(1)). Backend GetPagintionList lọc
 * cqrq between kssj and jssj+' 23:59:59' khi cả hai có giá trị;
 * SqlDateStringHelper nhận "yyyy-MM-dd" nên trả ISO cho input date.
 * Tính theo Asia/Ho_Chi_Minh (múi giờ bệnh viện), không theo TZ máy
 * chủ render trang.
 */
export function receiveDateRange(now: Date = new Date()): { kssj: string; jssj: string } {
  const base = Number.isNaN(now.getTime()) ? new Date() : now;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(base).map((p) => [p.type, p.value]),
  );
  const y = Number(parts.year);
  const m = Number(parts.month);
  const d = Number(parts.day);
  const pad = (n: number) => String(n).padStart(2, '0');
  // Ngày mai theo lịch VN: cộng ngày trên UTC thuần để qua tháng/năm đúng.
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
  const jssj = `${tomorrow.getUTCFullYear()}-${pad(tomorrow.getUTCMonth() + 1)}-${pad(tomorrow.getUTCDate())}`;
  return { kssj: `${y}-${pad(m)}-01`, jssj };
}
