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
    if (!code) continue;
    const key = code;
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
