/**
 * Option dropdown khoa từ dòng người dùng thật (dot-2036, copy mẫu
 * EMR/OR/Base/MRMS dot-2032 + MRQC dot-2033; Herp là cổng cuối còn
 * chỉ gom 100 user đầu): mã đệm/khác hoa-thường là MỘT khoa (dedupe
 * trim/thường, giữ mã đầu đã trim — BFF lọc khoa không phân biệt
 * hoa/thường nên gộp không đổi kết quả lọc); mã trắng/NaN/Infinity
 * không thành option; tên trống lùi mã, dòng sau có tên thật thì
 * nâng tên. Client-safe để test import không kéo react/JSX.
 */
export function deptOptionsFromRows(
  rows: { departmentCode?: unknown; departmentName?: unknown }[],
): { code: string; name: string }[] {
  const seen = new Map<string, { code: string; name: string }>();
  for (const row of rows) {
    const raw: unknown = row.departmentCode;
    const code =
      typeof raw === 'string' || (typeof raw === 'number' && Number.isFinite(raw))
        ? String(raw).trim()
        : '';
    if (!code || code === 'NaN' || code === 'Infinity' || code === '-Infinity') continue;
    const key = code.toLowerCase();
    const existing = seen.get(key);
    if (!existing || existing.name === existing.code) {
      const rawName: unknown = row.departmentName;
      const name =
        typeof rawName === 'string' || (typeof rawName === 'number' && Number.isFinite(rawName))
          ? String(rawName).trim()
          : '';
      if (name) seen.set(key, { code: existing?.code ?? code, name });
      else if (!existing) seen.set(key, { code, name: code });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/**
 * Offset trang kế khi gom dropdown khoa (dot-2036, copy dot-2032):
 * bước theo cửa sổ offset+limit bất kể số dòng BFF trả; dừng khi cửa
 * sổ kế chạm min(total, trần 1000). BFF khóa limit≤100, offset tự do.
 */
export function deptOptionsNextOffset(
  currentOffset: number,
  total: number,
  pageRows: number,
  limit = 100,
  cap = 1000,
): number | null {
  void pageRows;
  if (!Number.isFinite(total) || !Number.isFinite(currentOffset)) return null;
  const lim = Number.isFinite(limit) && limit > 0 ? Math.trunc(limit) : 100;
  const ceiling = Number.isFinite(cap) && cap > 0 ? Math.trunc(cap) : 1000;
  const next = Math.max(0, Math.trunc(currentOffset)) + lim;
  if (next >= Math.min(Math.trunc(total), ceiling)) return null;
  return next;
}
