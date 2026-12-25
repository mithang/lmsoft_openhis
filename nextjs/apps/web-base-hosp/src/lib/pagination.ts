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
 * dot-2644 (review115 X-36): nhãn đếm phân trang trung thực —
 * total null/hỏng (chưa tải, đang tải, lỗi tải vd 502 vendor) là
 * "chưa xác định", không bịa Tổng 0 như danh mục rỗng đã xác nhận
 * (records=0 thật giữ "Tổng 0"). Mẫu NHS/GOV.UK + DataTables
 * server-side: lỗi/chưa tải khác rỗng. totalPages null khi chưa
 * biết tổng để không hiện trang 1/1 giả.
 */
export function pagedCountLabel(
  total: number | null,
  unit: string,
  page: number,
  totalPages: number | null,
  separator = ' — ',
  pageWord = 'trang',
): string {
  if (!isCount(total)) {
    return `Chưa xác định tổng số ${unit} — ${pageWord} ${page}/—`;
  }
  return `Tổng ${total} ${unit}${separator}${pageWord} ${page}/${totalPages ?? '—'}`;
}

/**
 * dot-2687 (review126 X-36): nhãn đếm/trang 3 trạng thái cho client
 * riêng (Gzyb/Role/Combination/OrganizeLookup) — cùng nguyên tắc
 * crudCountLabel dot-2682 của BaseCrudClient nhưng dùng chung ở lib
 * để không chép tay trôi lệch. Đối chiếu gốc jqGrid
 * grid.locale-vi.js: loadtext "Đang tải...", emptyrecords "Không
 * có dữ liệu hiển thị", recordtext/pgtext chỉ khi đã có
 * records/total thật; lỗi tải gốc không có nhãn đếm riêng nên FE
 * nói rõ chưa xác định. Trước đây total null khi đang tải và khi
 * lỗi cùng hiện "Chưa xác định tổng số … — trang p/—" trong
 * aria-live, không phân biệt đang chờ với đã hỏng. Nay: loading ->
 * "Đang tải — chưa xác định…", lỗi -> "Không tải được dữ liệu —
 * chưa xác định…" (lỗi thắng total cũ còn sót, loading thắng error
 * cũ), rỗng thật total=0 mới "Tổng 0"; trang hiển thị kẹp về
 * trang cuối thật (totalPages=0 của EmptyPaged gốc hiện 1/1,
 * không "trang 2/1"/"trang 1/0"), page hỏng/lẻ fail-closed.
 * Mẫu DataTables processing/zeroRecords + status text GOV.UK/NHS.
 * dot-2709 (review130 X-36): showPage:false cho lưới không phân
 * trang (StaffClient) — cùng 3 trạng thái, không bịa đoạn trang.
 */
export function pagedCountStateLabel(state: {
  loading: boolean;
  error: string;
  total: number | null;
  unit: string;
  page: number;
  totalPages: number | null;
  separator?: string;
  pageWord?: string;
  /** dot-2709: lưới không phân trang (Staff) bỏ đoạn trang. */
  showPage?: boolean;
}): string {
  const { loading, error, total, unit, page, totalPages } = state;
  const showPage = state.showPage ?? true;
  const separator = state.separator ?? ' — ';
  const pageWord = state.pageWord ?? 'trang';
  const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
  if (loading)
    return showPage
      ? `Đang tải — chưa xác định tổng số ${unit} — ${pageWord} ${safePage}/—`
      : `Đang tải — chưa xác định tổng số ${unit}`;
  if (error.trim())
    return showPage
      ? `Không tải được dữ liệu — chưa xác định tổng số ${unit} — ${pageWord} ${safePage}/—`
      : `Không tải được dữ liệu — chưa xác định tổng số ${unit}`;
  if (!showPage)
    return isCount(total) ? `Tổng ${total} ${unit}` : `Chưa xác định tổng số ${unit}`;
  if (!isCount(total) || totalPages === null || !isCount(totalPages))
    return pagedCountLabel(total, unit, safePage, null, separator, pageWord);
  const safeTotalPages = Math.max(1, totalPages);
  return pagedCountLabel(
    total,
    unit,
    Math.min(safePage, safeTotalPages),
    safeTotalPages,
    separator,
    pageWord,
  );
}

/**
 * dot-2648 (review117 X-36): kẹp trang yêu cầu về trang cuối thật
 * cho lưới client riêng (Role/Gzyb/Combination/OrganizeLookup) —
 * tải lại trang hiện tại sau xóa/thu hẹp mà trang vượt cuối trước
 * đây hiện nhãn không thể có "trang 2/1" + lưới rỗng giả (cùng
 * defect BaseCrud clampedGridPage dot-2645, mẫu CatalogClient
 * safePage). totalPages 0 (records=0, EmptyPaged gốc) kẹp về 1
 * để rỗng thật giữ "Tổng 0 — trang 1/1"; page hỏng về 1. Caller
 * tải lại trang đã kẹp khi nó nhỏ hơn trang đã xin (giảm nghiêm
 * ngặt nên vòng lặp kết thúc).
 */
export function clampedPagedPage(page: number, totalPages: number): number {
  const safePage = isCount(page) && page >= 1 ? page : 1;
  const safeTotal = isCount(totalPages) && totalPages >= 1 ? totalPages : 1;
  return Math.min(safePage, safeTotal);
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
