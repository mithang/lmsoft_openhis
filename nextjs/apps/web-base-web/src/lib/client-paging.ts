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
 *
 * Vòng 69 S4: rows không phải mảng vẫn qua được ở runtime
 * (chuỗi cho tổng = độ dài chuỗi giả, object giống mảng cho
 * lát/tổng bịa) và mảng thưa tính lỗ vào tổng thành số dòng
 * giả. Nay sai shape ném TypeError rõ; [] tổng 0 thật, trang
 * âm/NaN/không nguyên lùi trang 1 như hợp đồng cũ.
 *
 * Vòng 71 S4: thuộc tính lạ/symbol trên mảng rows bị bỏ lặng
 * và slice bị ghi đè (own property hoặc prototype lớp con)
 * trả lát giả lệch tổng thật. Nay thuộc tính lạ/symbol ném
 * TypeError như envelope-strip, lát cắt bằng
 * Array.prototype.slice gốc; []/tổng 0 và trang vượt cuối
 * rỗng + tổng thật giữ nguyên.
 */
export function pageClientRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  if (!Array.isArray(rows)) {
    throw new TypeError('Danh sách phân trang phía trình duyệt phải là mảng');
  }
  if (Object.getOwnPropertySymbols(rows).length > 0) {
    throw new TypeError(
      'Danh sách phân trang phía trình duyệt chứa khóa symbol',
    );
  }
  for (const name of Object.getOwnPropertyNames(rows)) {
    if (name === 'length') continue;
    const idx = Number(name);
    if (
      !Number.isSafeInteger(idx) ||
      idx < 0 ||
      idx >= rows.length ||
      String(idx) !== name
    ) {
      throw new TypeError(
        'Danh sách phân trang phía trình duyệt chứa thuộc tính lạ',
      );
    }
  }
  for (let i = 0; i < rows.length; i += 1) {
    if (!(i in rows)) {
      throw new TypeError('Danh sách phân trang phía trình duyệt chứa lỗ');
    }
  }
  const size =
    Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 20;
  const current = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const start = (current - 1) * size;
  return {
    rows: Array.prototype.slice.call(rows, start, start + size) as T[],
    total: rows.length,
  };
}
