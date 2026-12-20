/**
 * dot-533 (carry dot-511 #6): giới hạn upload Herp — một nguồn sự thật.
 * Giới hạn thật/công bố là 5MB: backend LicLicenceApp/ProductApp
 * ValidateSize dùng config `imageMaxSize` mặc định 5, message controller
 * Herp.API + hint UI đều ghi "tối đa 5MB". Trước đây route BFF để
 * MAX_BYTES=6MB trong khi message báo 5MB (lệch nhau; backend chia nguyên
 * size/1024/1024 <= 5 nên đúng 6MB cũng bị từ chối upstream).
 * Message suy từ cùng hằng số MAX_MB nên không drift lại được.
 */
export const HERP_UPLOAD_MAX_MB = 5;
export const HERP_UPLOAD_MAX_BYTES = HERP_UPLOAD_MAX_MB * 1024 * 1024;
export const HERP_UPLOAD_TOO_LARGE_MESSAGE =
  `Tập tin vượt quá kích thước tối đa ${HERP_UPLOAD_MAX_MB}MB`;

/** Đúng bằng giới hạn thì qua; lớn hơn mới chặn. */
export function isHerpUploadTooLarge(size: number): boolean {
  return size > HERP_UPLOAD_MAX_BYTES;
}
