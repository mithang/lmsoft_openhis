/**
 * dot-1549 (fix-forward verify dot-1518): format ngày theo lịch local
 * "yyyy-MM-dd". KHÔNG dùng `toISOString().slice(0, 10)` cho ngày dựng bằng
 * `new Date(y, m, d)` giờ local: toISOString đổi sang UTC nên ở múi giờ
 * dương (Asia/Saigon) ngày bị lùi 1 (jsrj dự định ngày mai thành hôm nay,
 * SQL `Czsj < @endTime` cắt mất chứng từ hôm nay; qsrj lùi thêm 1 ngày).
 */
export function formatLocalDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * dot-1757: cộng/trừ tháng như `DateTime.AddMonths` của gốc .NET — ngày
 * vượt cuối tháng đích thì kẹp về ngày cuối tháng đích. KHÔNG dựng thẳng
 * `new Date(y, m - k, d)`: JS tràn sang tháng sau (31/03 - 1 tháng thành
 * 03/03 thay vì 28/02; 31/08 - 2 tháng thành 01/07 thay vì 30/06) nên
 * ngày bắt đầu lọc bị đẩy muộn, cắt mất chứng từ/phiếu lĩnh cuối kỳ
 * trước. Gốc: ReceiptApproval `AddMonths(-2)`, ApplyOutStock
 * `AddMonths(-1)`.
 */
export function addMonthsClamped(d: Date, months: number): Date {
  const first = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(
    first.getFullYear(),
    first.getMonth(),
    Math.min(d.getDate(), lastDay),
    d.getHours(),
    d.getMinutes(),
    d.getSeconds(),
    d.getMilliseconds(),
  );
}
