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
