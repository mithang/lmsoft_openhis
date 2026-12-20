/**
 * Logic in/tải hồ sơ — tính năng #18 (Sett dot-16, nghiên cứu 2026-12-12 §3 #18).
 *
 * Pattern: Mayo Clinic Patient Portal / Univ. of Kansas Health System —
 * in/lưu PDF từ dữ liệu đã tra cứu bằng nút printer trên từng trang, dùng
 * window.print() + print stylesheet, không cần server render PDF.
 *
 * GIỚI HẠN THẬT: đây là in bản sao dữ liệu tra cứu, KHÔNG phải bản sao hồ sơ
 * chính thức có đóng dấu (bản chính thức cần luồng Release of Information —
 * ghi/xác thực, không làm trong đợt này); không in được nội dung lâm sàng
 * (không có endpoint lâm sàng). Chỉ in những gì đã hiển thị thật; khối rỗng
 * ẩn khỏi bản in (class print-empty-section trong globals.css).
 *
 * File này KHÔNG chứa dữ liệu bệnh nhân/doanh nghiệp thật, không gọi API.
 * Logic thuần để unit test được (vitest, môi trường node, không có window).
 */

/** Disclaimer bắt buộc: hiện trên giao diện mỗi trang có nút in + trên bản in (footer). */
export const PRINT_DISCLAIMER =
  'Bản in sao dữ liệu tra cứu — KHÔNG phải bản sao hồ sơ chính thức có đóng dấu. ' +
  'Cần bản sao chính thức, liên hệ quầy hồ sơ.';

/** Giới hạn lâm sàng: hiện trên bản in (footer) + trang có khối lâm sàng rỗng. */
export const PRINT_CLINICAL_LIMIT = 'Không in được nội dung lâm sàng (không có điểm cuối API lâm sàng).';

/** Ghi chú khi nút in bị vô hiệu vì chưa có dữ liệu để in. */
export const PRINT_EMPTY_NOTE = 'Chưa có dữ liệu để in — tra cứu có kết quả rồi hãy in.';

/** Nhãn nút in dùng chung cho cả 5 trang tra cứu. */
export const PRINT_BUTTON_LABEL = 'In / Lưu PDF';

/** Nhãn ghi rõ khối rỗng trên bản in (khi khối không bị ẩn hẳn). */
export const PRINT_EMPTY_SECTION_LABEL = 'chưa có dữ liệu';

/**
 * Nút in chỉ BẬT khi có dữ liệu thật đang hiển thị, không loading, không lỗi.
 * Khi rỗng: nút vẫn render nhưng disabled kèm PRINT_EMPTY_NOTE — KHÔNG in
 * khối rỗng, không in trang trắng.
 */
export function shouldShowPrintButton(args: { hasData: boolean; loading: boolean; error: boolean }): boolean {
  // dot-1651: args null/truthy lạ không crash/bật in giả.
  return args?.hasData === true && args.loading !== true && args.error !== true;
}

/** Có ít nhất một khối có dữ liệu thật để in hay không. */
export function hasPrintableData(rowCounts: number[]): boolean {
  return Array.isArray(rowCounts) && rowCounts.some((n) => Number.isInteger(n) && n > 0);
}

/**
 * Class print cho từng khối kết quả: khối 0 dòng mang `print-empty-section`
 * (globals.css @media print ẩn hẳn khỏi bản in); khối có dữ liệu in đủ.
 */
export function printSectionClassName(rowCount: number): string {
  return Number.isInteger(rowCount) && rowCount > 0 ? '' : 'print-empty-section';
}

/** Nhãn "chưa có dữ liệu" cho khối rỗng khi khối đó vẫn được in (vd tiêu đề khối). */
export function emptySectionPrintNote(rowCount: number): string | null {
  return Number.isInteger(rowCount) && rowCount > 0 ? null : PRINT_EMPTY_SECTION_LABEL;
}

/**
 * Gọi hộp thoại in của trình duyệt (người dùng chọn "Lưu thành PDF" để tải
 * PDF — không sinh file giả, không in thật ra giấy trong test: E2E stub
 * window.print). Trả false khi không có window (vd unit test node).
 */
export function printNow(): boolean {
  if (typeof window === 'undefined' || typeof window.print !== 'function') return false;
  window.print();
  return true;
}
