/**
 * Phân trang jqGrid dùng chung server/client (dot-2533, review78
 * X-12) — module thuần, không import env/crypto để helper client
 * (user/staff-relations) dùng cùng một bất biến với BasePagedSchema
 * phía BFF thay vì chép tay dễ trôi lệch.
 *
 * Spec gốc HOSP.API: Page() ép page nguyên >= 1, rows/trang
 * 1..500 (mặc định 15 khi thiếu/hỏng/<=0); Pagination.total =
 * ceil(records/rows) và records=0 -> total=0; Paged() trả đúng
 * slice OFFSET/FETCH của trang yêu cầu, EmptyPaged trả
 * {rows:[],total:0,page:trang yêu cầu,records:0}. Backend không
 * echo rows/trang nên không suy ra được độ dài slice chính xác;
 * các bound dưới đây là mọi hệ quả producer luôn bảo đảm:
 * - ceil(records/500) <= total <= records (rows/trang 1..500),
 * - slice một trang <= 500 dòng, records >= rows.length,
 * - page > total -> slice rỗng; page <= total + records>0 ->
 *   slice không rỗng; page < total -> records > rows.length.
 * Lệch bất kỳ bound nào là payload hỏng/total giả -> fail-closed,
 * không Math.max/fallback nâng thành tổng trang bịa (dot-2182).
 * App tương tự (jqGrid/DataTables server-side) cũng chỉ tin
 * total/records khi nhất quán với page/rows đã yêu cầu.
 */
export const MAX_PAGE_ROWS = 500;
export const DEFAULT_PAGE_ROWS = 15;
/** page backend là int32; vượt ngưỡng binding/OFFSET tràn. */
export const MAX_PAGE_NUMBER = 2147483647;

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/** Bất biến {rows.length,total,page,records} của Paged()/EmptyPaged(). */
export function isConsistentPagedCounts(
  rowsLength: number,
  total: unknown,
  page: unknown,
  records: unknown,
): boolean {
  if (
    !isCount(rowsLength) ||
    !isCount(total) ||
    !isCount(page) ||
    !isCount(records) ||
    page < 1 ||
    rowsLength > MAX_PAGE_ROWS ||
    records < rowsLength ||
    (records === 0) !== (total === 0)
  ) {
    return false;
  }
  if (records === 0) return rowsLength === 0;
  if (total > records || total < Math.ceil(records / MAX_PAGE_ROWS)) {
    return false;
  }
  if (page > total) return rowsLength === 0;
  if (rowsLength === 0) return false;
  if (page < total && records <= rowsLength) return false;
  return true;
}

/**
 * Chuẩn hóa page/rows trong payload BFF mirror Page() gốc: chỉ
 * đụng key đang có kiểu chuỗi/số (thiếu key giữ nguyên để backend
 * tự mặc định; kiểu khác như mảng dữ liệu ghi không bị ép). Hỏng/
 * âm/0/không hữu hạn -> page=1, rows=15 như gốc (trước đây chuỗi
 * hỏng lùi rows=20 lệch mặc định backend 15, số âm/lẻ/tràn int32
 * lọt thẳng xuống binding). Lẻ cắt phần nguyên như jqGrid gửi int.
 */
export function normalizePageParams(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  for (const k of ['page', 'rows'] as const) {
    const raw = payload[k];
    if (typeof raw !== 'string' && typeof raw !== 'number') continue;
    const n = typeof raw === 'string' && raw.trim() === '' ? NaN : Number(raw);
    if (!Number.isFinite(n) || n <= 0) {
      payload[k] = k === 'page' ? 1 : DEFAULT_PAGE_ROWS;
    } else if (k === 'page') {
      payload[k] = Math.min(Math.trunc(n), MAX_PAGE_NUMBER);
    } else {
      payload[k] = Math.min(Math.trunc(n), MAX_PAGE_ROWS);
    }
  }
  return payload;
}
