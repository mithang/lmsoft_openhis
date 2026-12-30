/**
 * Vòng 16 S3 (live L3, defect D8 checklist vòng 14): một số action
 * lưới gốc trả toàn bộ danh sách và bỏ qua page/rows
 * (ItemsData_GetGridJson, ItemsType_GetTreeGridJson), BFF gói mảng
 * thành tổng = số dòng. Thanh phân trang của BaseCrudClient hứa
 * 20 dòng/trang nên lưới khai clientPaging phải cắt lát phía trình
 * duyệt, nếu không mọi trang hiện cùng toàn bộ danh sách.
 * Hàm thuần: tổng luôn là số dòng thật, trang vượt cuối cho lát
 * rỗng trung thực (không lùi trang lặng lẽ), trang/kích thước
 * không hợp lệ lùi về trang 1/kích thước mặc định của caller.
 */
export function pageClientRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  const size =
    Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 20;
  const current = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const start = (current - 1) * size;
  return { rows: rows.slice(start, start + size), total: rows.length };
}
