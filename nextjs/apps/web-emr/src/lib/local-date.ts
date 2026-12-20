/**
 * dot-2042: format ngày theo lịch local "yyyy-MM-dd" (copy mẫu PDS
 * dot-1549/SSO). KHÔNG dùng `toISOString().slice(0, 10)` cho ngày dựng
 * bằng giờ local: toISOString đổi sang UTC nên ở múi giờ dương
 * (Asia/Saigon) khoảng 00:00–07:00 ngày bị lùi 1 — jssj dự định ngày mai
 * thành hôm nay, lọc `jlwzsj between kssj/jssj` cắt mất ghi chép điều
 * dưỡng hôm nay; kssj cũng lùi thêm 1 ngày.
 */
export function formatLocalDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
