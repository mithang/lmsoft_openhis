/**
 * Option dropdown lọc khoa (UsersClient) suy từ chính các dòng user.
 *
 * dot-1897: trước đây UsersClient dedupe theo departmentCode nguyên
 * văn nên cùng một khoa đệm char 'KS01' và 'KS01   ' thành 2 option
 * trông giống hệt nhau (nhãn "Khoa Nội (KS01)" / "Khoa Nội (KS01   )"),
 * trong khi giá trị lọc đã bị BFF zod .trim() và filterByDepartmentCode
 * (dot-1876, lib/users.ts) trim cả hai phía — hai option cho cùng một
 * kết quả lọc. Nay dedupe theo mã đã trim (verify dot-1890 mục 5:
 * chỉ trim, gộp biến thể hoa/thường 'ks01'/'KS01' là quyết định riêng
 * chưa làm vòng này dù filter vốn không phân biệt hoa/thường);
 * code của option là mã đã trim của dòng đầu tiên gặp, giá trị lọc đó
 * vẫn khớp mọi dòng đệm nhờ dot-1876.
 *
 * dot-2033 (mẫu dot-2032 EMR/OR/BaseWeb/BaseHosp/MRMS): quyết định
 * gộp hoa/thường nay làm — khóa dedupe là mã đã trim + thường, vì
 * filterByDepartmentCode vốn không phân biệt hoa/thường nên 'ks01'/
 * 'KS01' là một khoa cho cùng một kết quả lọc; mã 'NaN'/'Infinity'/
 * '-Infinity' (chuỗi rác số) không thành option.
 *
 * Tên khoa: giữ nguyên văn kể cả đệm (dot-1890 sắp theo tên đã trim);
 * tên toàn khoảng trắng/vắng rơi về mã đã trim (dot-1865: không nhãn
 * trắng), và nếu dòng đầu của khoa chưa có tên thật mà dòng sau cùng
 * khoa có thì lấy tên thật đó thay nhãn mã. Mã toàn khoảng trắng/vắng
 * không thành option. Sắp xếp như dot-1890: tên đã trim 'vi', tie-break
 * nguyên văn, thêm mã làm tie-break cuối cho thứ tự xác định.
 */
export interface DepartmentOption {
  code: string;
  name: string;
}

export function buildDepartmentOptions(
  rows: readonly { departmentCode?: string | null; departmentName?: string | null }[],
): DepartmentOption[] {
  const seen = new Map<string, { code: string; name: string; hasName: boolean }>();
  for (const row of rows) {
    const code = row.departmentCode?.trim();
    if (!code || code === 'NaN' || code === 'Infinity' || code === '-Infinity') continue;
    const key = code.toLowerCase();
    const hasName = Boolean(row.departmentName?.trim());
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, { code, name: hasName ? (row.departmentName as string) : code, hasName });
    } else if (!existing.hasName && hasName) {
      existing.name = row.departmentName as string;
      existing.hasName = true;
    }
  }
  return [...seen.values()]
    .map(({ code, name }) => ({ code, name }))
    .sort(
      (a, b) =>
        a.name.trim().localeCompare(b.name.trim(), 'vi') ||
        a.name.localeCompare(b.name, 'vi') ||
        a.code.localeCompare(b.code, 'vi'),
    );
}

/**
 * Offset trang kế khi gom dropdown khoa (dot-2033, copy mẫu
 * dot-2032/CIS dot-1690/1704; đặt ở lib client-safe này thay vì
 * UsersClient như dot-2032 để test import không kéo react/JSX):
 * bước theo cửa sổ offset+limit bất kể số dòng BFF trả; dừng khi
 * cửa sổ kế chạm min(total, trần 1000).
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

