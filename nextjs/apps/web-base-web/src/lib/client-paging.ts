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
 *
 * Vòng 72 S4: lát vẫn đọc trực tiếp trên mảng gốc nên
 * getter phần tử sửa độ dài mảng giữa chừng cho lát có lỗ
 * lệch tổng đọc sau đó. Nay chụp snapshot mảng thuần trong
 * lúc kiểm tra lỗ (đọc mỗi phần tử một lần, tổng chốt trước,
 * độ dài đổi giữa chừng là ném) rồi mới cắt lát trên
 * snapshot; []/tổng 0 và trang vượt cuối giữ nguyên.
 */
export function pageClientRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  if (!Array.isArray(rows)) {
    throw new TypeError('Danh sách phân trang phía trình duyệt phải là mảng');
  }
  // Vòng 78 S4: phần tử accessor gọi getter lúc chụp
  // snapshot (đổi giá trị/ném lỗi) thay vì dữ liệu JSON ổn
  // định — chốt theo descriptor trước khi đọc phần tử nào.
  if (
    Object.values(Object.getOwnPropertyDescriptors(rows)).some(
      (descriptor) =>
        descriptor.get !== undefined || descriptor.set !== undefined,
    )
  ) {
    throw new TypeError(
      'Danh sách phân trang phía trình duyệt chứa thuộc tính accessor',
    );
  }
  if (Object.getOwnPropertySymbols(rows).length > 0) {
    throw new TypeError(
      'Danh sách phân trang phía trình duyệt chứa khóa symbol',
    );
  }
  let indexCount = 0;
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
    indexCount += 1;
  }
  // Vòng 74 S4: mảng thưa chốt theo đếm chỉ số thật trước
  // khi chụp snapshot, không phụ thuộc vị trí lỗ đầu tiên.
  if (indexCount !== rows.length) {
    throw new TypeError('Danh sách phân trang phía trình duyệt chứa lỗ');
  }
  // Chụp snapshot trong lúc kiểm tra lỗ: getter phần tử sửa
  // mảng giữa chừng (co lại thì lỗ ném, dài ra thì độ dài
  // lệch tổng đã chốt ném) không tạo được lát giả.
  const total = rows.length;
  const snapshot: T[] = [];
  for (let i = 0; i < total; i += 1) {
    if (!(i in rows)) {
      throw new TypeError('Danh sách phân trang phía trình duyệt chứa lỗ');
    }
    snapshot.push(rows[i]);
  }
  if (rows.length !== total) {
    throw new TypeError(
      'Danh sách phân trang phía trình duyệt đổi độ dài giữa chừng',
    );
  }
  const size =
    Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 20;
  const current = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const start = (current - 1) * size;
  return {
    rows: snapshot.slice(start, start + size),
    total,
  };
}
