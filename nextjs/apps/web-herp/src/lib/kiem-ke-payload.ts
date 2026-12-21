/**
 * dot-2157 (verify151 partial-fix111): chuẩn hoá payload kiểm kê
 * fail-closed cho 2 nguồn chính của KiemKeClient. Spec đối chiếu:
 * - .NET Herp.API HerpController.Storage: InventoryDates trả
 *   List<VInventoryDateDropDownEntity> (GetPdSj); InventoryQueryList/
 *   InventoryQueryNoPc trả Paged(rows, pagination) — object
 *   {rows,total,page,records}, rows là List entity kiểm kê.
 * - BFF /api/herp (herp-actions): InventoryDates kind 'rows'
 *   (HerpRowsSchema: mảng row object), InventoryQuery* kind 'paged'
 *   (HerpPagedSchema: {rows: mảng row object,total,page,records}).
 * Trước đây client set trần `Array.isArray(data) ? data : []` và
 * `Array.isArray(d.rows) ? d.rows : []`: payload lạ (null/object/
 * chuỗi/số, row null/rác còn crash đọc r.pdId) bị nuốt thành
 * "Chưa có đợt kiểm kê" giả (mời Bắt đầu đợt mới) / lưới rỗng giả.
 * Nay sai shape -> throw lỗi tường minh cho caller hiện alert;
 * [] thật và {rows: []} thật giữ nguyên hành vi cũ. records/total
 * vẫn qua gridTotalOf (dot-2100) như cũ, không validate lại ở đây.
 * Ngoài phạm vi: CurrentUserKfList/BmWzLb là nạp phụ không chặn
 * (fallback kho mặc định backend / bỏ lọc loại, dot-1540) — giữ
 * nguyên, ghi residual.
 */

export type KiemKeRow = Record<string, unknown>;

const isPlainObject = (v: unknown): v is KiemKeRow =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** InventoryDates: data phải là mảng row object; [] thật = chưa có đợt. */
export function kiemKeDateRowsOf(data: unknown): KiemKeRow[] {
  if (!Array.isArray(data) || !data.every(isPlainObject)) {
    throw new Error('Dữ liệu đợt kiểm kê trả về không đúng định dạng');
  }
  return data;
}

export interface KiemKePaged {
  rows: KiemKeRow[];
  records: unknown;
  total: unknown;
}

/** InventoryQueryList/NoPc: data phải là object paged có rows mảng row. */
export function kiemKePagedOf(data: unknown): KiemKePaged {
  if (!isPlainObject(data) || !Array.isArray(data.rows) || !data.rows.every(isPlainObject)) {
    throw new Error('Dữ liệu chi tiết kiểm kê trả về không đúng định dạng');
  }
  return { rows: data.rows, records: data.records, total: data.total };
}
