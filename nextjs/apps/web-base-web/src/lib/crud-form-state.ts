/**
 * dot-3351 (slice 3/6 web-base-web vòng 2): trạng thái form/CRUD dùng
 * chung cho BaseCrudClient — thuần, test được, không phụ thuộc DOM.
 * Trước đây lỗi validation chỉ hiện ở banner chung trên cùng, người
 * dùng không biết trường nào sai; danh sách rỗng không phân biệt
 * "chưa có dữ liệu" với "lọc không ra kết quả"; hủy form đã sửa mất
 * thay đổi lặng lẽ. Các helper này khóa ba trạng thái đó.
 */

/** Id DOM ổn định cho một trường form (để focus + aria-describedby). */
export function crudFieldDomId(prefix: string, fieldName: string): string {
  const clean = (s: string) => s.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return `${clean(prefix) || 'crud'}-field-${clean(fieldName) || 'x'}`;
}

/** Id phần tử thông báo lỗi của trường, gắn qua aria-describedby. */
export function crudFieldErrorId(prefix: string, fieldName: string): string {
  return `${crudFieldDomId(prefix, fieldName)}-error`;
}

/**
 * Form có thay đổi chưa lưu so với lúc mở hay không. So sánh nguyên
 * văn (không trim): gõ thêm khoảng trắng vào mật khẩu cũng là thay
 * đổi thật; khóa thiếu coi như rỗng.
 */
export function isCrudFormDirty(
  form: Record<string, string> | null,
  initial: Record<string, string>,
): boolean {
  if (!form) return false;
  const keys = new Set([...Object.keys(form), ...Object.keys(initial)]);
  for (const k of keys) {
    if ((form[k] ?? '') !== (initial[k] ?? '')) return true;
  }
  return false;
}

/**
 * Đang có điều kiện lọc khác mặc định hay không (từ khóa hoặc trường
 * tìm kiếm lệch giá trị mặc định khai trong config). `excludeKeys`
 * bỏ qua khóa không phải lọc (vd itemId = loại từ điển đang chọn,
 * chọn loại không tính là đang lọc).
 */
export function hasActiveCrudFilter(
  keyword: string,
  search: Record<string, string>,
  defaults: Record<string, string>,
  excludeKeys: readonly string[] = [],
): boolean {
  if (keyword.trim() !== '') return true;
  const excluded = new Set(excludeKeys);
  const keys = new Set([...Object.keys(search), ...Object.keys(defaults)]);
  for (const k of keys) {
    if (excluded.has(k)) continue;
    if ((search[k] ?? '').trim() !== (defaults[k] ?? '').trim()) return true;
  }
  return false;
}

export type CrudEmptyState = 'needs-type' | 'load-error' | 'filtered' | 'empty';

/**
 * Phân loại trạng thái rỗng của bảng để hiện đúng hướng dẫn + nút
 * thật tương ứng (chọn loại / tải lại / xóa lọc / thêm mới), thay vì
 * một câu "Chưa có dữ liệu." cho mọi trường hợp.
 */
export function crudEmptyState(input: {
  needsType: boolean;
  loadFailed: boolean;
  hasFilter: boolean;
}): CrudEmptyState {
  if (input.needsType) return 'needs-type';
  if (input.loadFailed) return 'load-error';
  if (input.hasFilter) return 'filtered';
  return 'empty';
}
