/**
 * dot-2086 (partial-fix41): parse tham số nguyên từ query string — mẫu
 * intParamOf web-sett dot-1675 áp cho portal này. Number() trần nhận
 * "0x10"->16, "1e2"->100, "1.5"->1.5, "1e999"->Infinity thành trang/
 * kích thước/lọc giả (page=Infinity còn serialize JSON thành null).
 * Chỉ nguyên thập phân thuần (kể cả 0/âm/007) mới qua để caller tự
 * clamp/throw như cũ; còn lại về fallback, chuỗi quá safe-integer
 * cũng về fallback.
 */
export function intParamOf(raw: string | null | undefined, fallback: number): number {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return fallback;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : fallback;
}

/**
 * dot-2100 (partial-fix55): tổng lưới từ records/total của BFF.
 * Backend Pagination.records/total là int (Lib.Base Pagination.cs:
 * records int?, total int? tính từ records/rows) nhưng client từng
 * Number(records ?? total ?? rows.length) trần: true->[1] thành 1,
 * "0x10"->16/"1e2"->100, 2.5/-5 hiện "2.5/-5 bản ghi", "abc"->NaN
 * hiện NaN và page>=totalPages(NaN) luôn false nên nút Trang sau
 * không bao giờ khóa. Chỉ int không âm (số hoặc chuỗi nguyên thập
 * phân thuần như Number() cũ vẫn nhận "25") mới là tổng; records
 * hỏng lùi total, cả hai hỏng lùi số dòng thật đang thấy.
 */
export function gridTotalOf(records: unknown, total: unknown, rowCount: number): number {
  for (const v of [records, total]) {
    if (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) return v;
    if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
      const n = Number(v.trim());
      if (Number.isSafeInteger(n)) return n;
    }
  }
  return Number.isSafeInteger(rowCount) && rowCount > 0 ? rowCount : 0;
}

/** Như intParamOf nhưng không hợp lệ -> undefined (tham số lọc tùy chọn). */
export function optionalIntParamOf(raw: string | null | undefined): number | undefined {
  const n = intParamOf(raw, NaN);
  return Number.isNaN(n) ? undefined : n;
}
