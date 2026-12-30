/**
 * dot-3359 (slice 5/6 web-base-web vòng 3): helper a11y thuần cho
 * form/dialog dùng chung — test được, không phụ thuộc DOM.
 * OceanConfirmDialog dùng trapFocusIndex để giữ Tab trong hộp thoại
 * xác nhận thay window.confirm (trước đây hộp thoại trình duyệt
 * không theo giao diện ocean, không gắn nhãn tiếng Việt cho trình
 * đọc màn hình theo ngữ cảnh nghiệp vụ).
 */

/**
 * Chỉ số phần tử nhận focus kế tiếp khi Tab/Shift+Tab trong hộp
 * thoại có `total` nút: vòng tròn hai đầu (nút cuối -> nút đầu và
 * ngược lại). currentIndex = -1 (focus đang ngoài hộp thoại) thì
 * Tab vào nút đầu, Shift+Tab vào nút cuối. total <= 0 trả -1.
 */
export function trapFocusIndex(
  currentIndex: number,
  total: number,
  shiftKey: boolean,
): number {
  if (!Number.isSafeInteger(total) || total <= 0) return -1;
  if (!Number.isSafeInteger(currentIndex) || currentIndex < 0 || currentIndex >= total) {
    return shiftKey ? total - 1 : 0;
  }
  return shiftKey
    ? (currentIndex - 1 + total) % total
    : (currentIndex + 1) % total;
}

/** Câu cảnh báo dùng chung khi biểu mẫu còn thay đổi chưa lưu. */
export const DIRTY_FORM_MESSAGE =
  'Biểu mẫu có thay đổi chưa lưu. Hủy bỏ các thay đổi này?';

/**
 * Vòng 27 S3: chọn đích trả tiêu điểm khi đóng hộp thoại xác
 * nhận. Nút mở còn trong DOM, không bị vô hiệu và không phải
 * body thì trả về nút mở; nút mở đã bị vô hiệu vì thao tác đang
 * ghi, đã gỡ khỏi DOM (dòng bị xóa, biểu mẫu đã đóng) hoặc vốn
 * là body (mở bằng chuột vào vùng không nhận tiêu điểm) thì
 * focus() lên nó lặng lẽ không tác dụng và tiêu điểm rơi về đầu
 * trang — khi đó lùi về vùng main tabIndex -1 của Shell. Không
 * có main dự phòng thì trả 'none', không bịa đích.
 */
export function focusRestoreTarget(state: {
  connected: boolean;
  disabled: boolean;
  isBody: boolean;
  hasMain: boolean;
}): 'opener' | 'main' | 'none' {
  if (state.connected && !state.disabled && !state.isBody) return 'opener';
  return state.hasMain ? 'main' : 'none';
}
