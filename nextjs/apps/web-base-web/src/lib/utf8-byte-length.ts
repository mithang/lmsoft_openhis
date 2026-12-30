/**
 * Vòng 21 S2 (LC-055): giới hạn cột varchar tính theo byte, không
 * theo ký tự. Cột `xt_ypyf.yfmc` (tên cách dùng thuốc) là
 * varchar(50): vòng 20 live-check tạo tên giả 47 ký tự có dấu vẫn
 * vượt 50 byte khi ghi, backend ném lỗi cắt cụt (truncation) và
 * DbErrorSanitizer biến thành "Không kết nối được cơ sở dữ liệu,
 * vui lòng liên hệ quản trị viên" — sai bản chất, người dùng tưởng
 * mất kết nối trong khi chỉ cần rút ngắn tên.
 *
 * Đếm byte UTF-8 (TextEncoder, có sẵn cả trình duyệt lẫn Node):
 * ký tự ASCII 1 byte, chữ tiếng Việt có dấu 2–3 byte. Đây là cách
 * đếm khớp bằng chứng live vòng 20 (47 ký tự có dấu > 50 byte) và
 * không bao giờ cho qua một tên chắc chắn bị cắt cụt ở cột
 * varchar(50). Kiểm tra này chỉ chặn sớm đúng những giá trị trước
 * đây ghi thất bại ở cơ sở dữ liệu, kèm thông báo rõ giới hạn;
 * giá trị trong giới hạn giữ nguyên payload/nghiệp vụ.
 */
const encoder = new TextEncoder();

/** Số byte UTF-8 của chuỗi (không cắt khoảng trắng bao). */
export function utf8ByteLength(value: string): number {
  return encoder.encode(value).length;
}

/**
 * Thông báo lỗi tiếng Việt có dấu khi `value` vượt `maxBytes`
 * byte UTF-8, hoặc null khi trong giới hạn. Nêu rõ giới hạn,
 * số byte hiện tại và lý do chữ có dấu tốn nhiều byte hơn ký tự
 * để người dùng tự rút ngắn được, thay cho lỗi kết nối sai cũ.
 */
export function byteLimitError(
  label: string,
  value: string,
  maxBytes: number,
): string | null {
  const bytes = utf8ByteLength(value);
  if (bytes <= maxBytes) return null;
  return `${label} quá dài: tối đa ${maxBytes} byte (hiện tại ${bytes} byte; chữ có dấu tính nhiều byte hơn một ký tự). Vui lòng rút ngắn ${label.charAt(0).toLowerCase()}${label.slice(1)} rồi lưu lại.`;
}
