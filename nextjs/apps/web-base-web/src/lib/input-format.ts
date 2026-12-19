/**
 * dot-1773: định dạng ô nhập đúng handler gốc .NET mà FE chưa có.
 *
 * - SysChargeItem/Form cxjje (Giá trần BHYT):
 *   `oninput="value=value.replace(/[^\d]/g,'')"` — gõ/dán chỉ giữ
 *   chữ số, dấu chấm thập phân/dấu trừ/chữ e đều bị xóa ngay
 *   (1500.5 → 15005, -5 → 5, 1e3 → 13 như gốc). Giá trị thập
 *   phân cũ nạp sửa mà không đụng ô vẫn giữ nguyên gửi đi như
 *   gốc formSerialize nạp rồi post nguyên văn — chỉ khi gõ mới
 *   lọc. Khai `digitsOnly: true` đúng field đó.
 * - SysMedicineAdd lsj/pfj: `onblur="lsjOnBlur();"` /
 *   `onblur="pfjOnBlur();"` — rời ô là
 *   `parseFloat(v).toFixed(4)` (rỗng thì giữ rỗng), nên giá
 *   1.5 hiện/gửi 1.5000 và 1.23456 làm tròn 1.2346 như gốc.
 *   Khai `blurDecimals: 4` đúng 2 field đó. Giá trị không parse
 *   được (ô number FE không gõ chữ được, gốc text thì thành
 *   "NaN") giữ nguyên để validate số của client báo lỗi thay
 *   vì ghi "NaN" vào state.
 * Thuần, để test khóa.
 */

/** dot-1773: nguyên văn regex oninput gốc cxjje SysChargeItem. */
export function digitsOnlyValue(value: string): string {
  return value.replace(/[^\d]/g, '');
}

/** dot-1773: nguyên văn lsjOnBlur/pfjOnBlur gốc — rỗng giữ rỗng,
 * còn lại parseFloat rồi toFixed(decimals). */
export function blurDecimalValue(value: string, decimals: number): string {
  if (value.trim() === '') return value;
  const n = parseFloat(value);
  return Number.isFinite(n) ? n.toFixed(decimals) : value;
}
