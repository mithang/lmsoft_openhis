/**
 * dot-2053: ô kết quả StockActionPanel — trước đây String(v) biến
 * object thành '[object Object]', mảng ['1'] tra nhãn zt '1' giả,
 * bool thành 'true'/'false' thô, chuỗi toàn khoảng trắng hiện ô
 * trắng, Infinity/NaN hiện nguyên. Nay: chuỗi trim (đệm char) +
 * tra nhãn theo mã đã trim, số hữu hạn tra nhãn/giữ nguyên, bool
 * tra nhãn 'true'/'false' nếu cột khai, không thì Có/Không như
 * formatCellValue các portal; còn lại '—' như thiếu dữ liệu.
 */
export function stockResultCellText(
  labels: Record<string, string> | undefined,
  value: unknown,
): string {
  if (typeof value === 'string') {
    const s = value.trim();
    if (s === '') return '—';
    return labels?.[s] ?? s;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '—';
    return labels?.[String(value)] ?? String(value);
  }
  if (typeof value === 'boolean') {
    return labels?.[String(value)] ?? (value ? 'Có' : 'Không');
  }
  return '—';
}

/** dot-2053: dòng kết quả chỉ nhận object thường; null/số/chuỗi/
 * mảng lồng trước đây render row[key] crash hoặc ô rác. */
export function stockResultRows(data: unknown): Record<string, unknown>[] {
  const arr = Array.isArray(data) ? data : [data];
  return arr.filter(
    (r): r is Record<string, unknown> =>
      !!r && typeof r === 'object' && !Array.isArray(r),
  );
}
