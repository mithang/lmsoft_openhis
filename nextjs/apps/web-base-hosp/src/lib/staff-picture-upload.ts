/**
 * dot-2779 (review141 slice4, A211 Staff/GetFormPicture + upload
 * ảnh chữ ký nhân viên dzqmUpload/FileUpLoad A208): validate
 * thuần phía client cho file ảnh chữ ký trước preview local.
 *
 * Đối chiếu gốc:
 * - Views/Staff/Form.cshtml dzqmUpload change: regex file.type
 *   bmp|png|jpeg|jpg, size > 10*1024 cảnh báo "Ảnh tải lên
 *   không được vượt quá 10kb", FileReader preview dzqmImage.
 * - StaffController.FileUpLoad: size > 10*1024 ném FailedException
 *   cùng câu, đuôi (Path.GetExtension, lower) chỉ .jpg/.png ném
 *   "Ảnh tải lên chỉ hỗ trợ định dạng .jpg/.png", ghi file
 *   wwwroot/PictureUploadFile + SysStaffSignature
 *   ImagePrefix="data:"+ContentType+";base64,", ImageData base64.
 * - HOSP.API Staff_FileUpLoad hiện Blocked ("upload cần endpoint
 *   file riêng"), BFF không allowlist action này — lưu lên máy
 *   chủ CHƯA mở, slice này không gửi POST nào.
 *
 * Gap gốc đóng tại đây (senior tự approve, mẫu HIS/EMR profile
 * signature: validate trước preview, lỗi inline, trạng thái
 * chưa-lưu tách bạch): client gốc cho .bmp/.jpeg qua rồi server
 * reject mà error handler rỗng nên chết lặng; tin file.type nên
 * file giả mạo đuôi/MIME lọt tới server; không kiểm magic bytes.
 * Nay chặn ngay khi chọn: đuôi chỉ .jpg/.png như server, MIME
 * phải khớp đuôi, kích thước 1..10*1024, magic bytes phải khớp
 * loại khai (PNG signature+IHDR+IEND, JPEG SOI..EOI). Ảnh hợp
 * lệ chỉ preview local kèm cảnh báo chưa lưu — không nút/nút
 * giả "tải lên thành công".
 */

export const STAFF_PICTURE_MAX_BYTES = 10 * 1024;
export const STAFF_PICTURE_ACCEPT = '.jpg,.png,image/jpeg,image/png';

export const STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE =
  'Ảnh hợp lệ và đang xem trước tại chỗ, nhưng chưa được lưu lên máy chủ: ' +
  'upload ảnh/chữ ký (Staff_FileUpLoad) đang bị chặn, cần endpoint file riêng. ' +
  'Rời trang hoặc chọn nhân viên khác sẽ mất lựa chọn này.';

export type StaffPictureKind = 'jpg' | 'png';

export type StaffPictureValidation =
  | {
      ok: true;
      kind: StaffPictureKind;
      mime: 'image/jpeg' | 'image/png';
      extension: '.jpg' | '.png';
      size: number;
    }
  | { ok: false; error: string };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, prefix: readonly number[]): boolean {
  return prefix.every((b, i) => bytes[i] === b);
}

function asciiAt(bytes: Uint8Array, offset: number, text: string): boolean {
  if (bytes.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

/**
 * Nhận diện loại ảnh từ magic bytes đầu file (chữ ký), không tin
 * đuôi/MIME khai. PNG: 8 byte signature; JPEG: FF D8 FF.
 * Dùng cho data URI máy chủ trả (GetFormPicture) — producer gốc
 * chỉ ghi .jpg/.png <=10kb nhưng DB cũ có thể chứa byte hỏng.
 */
export function staffPictureMagicKind(bytes: Uint8Array): StaffPictureKind | null {
  if (bytes.length >= PNG_SIGNATURE.length && startsWith(bytes, PNG_SIGNATURE)) {
    return 'png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }
  return null;
}

/**
 * Kiểm tra cấu trúc tối thiểu của file chọn tại chỗ, chặt hơn
 * chữ ký đầu: PNG phải có chunk IHDR ngay sau signature và
 * chunk IEND ở cuối vùng dữ liệu ảnh; JPEG phải kết thúc EOI
 * FF D9. File cắt cụt/giả mạo bị chặn trước preview.
 */
function hasCompleteStructure(kind: StaffPictureKind, bytes: Uint8Array): boolean {
  if (kind === 'png') {
    if (!asciiAt(bytes, 12, 'IHDR')) return false;
    // IEND: 4 byte độ dài 0 + "IEND" + CRC AE 42 60 82; tìm trong
    // toàn file (<=10kb) để chịu byte đệm sau IEND.
    for (let i = 8; i + 12 <= bytes.length; i += 1) {
      if (
        bytes[i] === 0 &&
        bytes[i + 1] === 0 &&
        bytes[i + 2] === 0 &&
        bytes[i + 3] === 0 &&
        asciiAt(bytes, i + 4, 'IEND')
      ) {
        return true;
      }
    }
    return false;
  }
  return (
    bytes.length >= 4 &&
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9
  );
}

function extensionOf(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  // ".png" (không tên) và "file." đều không phải đuôi hợp lệ.
  if (dot <= 0 || dot === base.length - 1) return '';
  return base.slice(dot).toLowerCase();
}

/**
 * Validate 1 file ảnh chữ ký đã đọc byte tại chỗ. Thứ tự lỗi:
 * rỗng/lệch byte -> quá 10kb (câu gốc) -> đuôi -> MIME -> magic.
 * Trả lỗi tiếng Việt tường minh cho UI hiện inline, không ném.
 */
export function validateStaffPictureFile(input: {
  name: string;
  type: string;
  size: number;
  bytes: Uint8Array;
}): StaffPictureValidation {
  const { name, size, bytes } = input;
  if (!name.trim() || size <= 0 || bytes.length === 0) {
    return { ok: false, error: 'Vui lòng chọn một tệp ảnh chữ ký (jpg/png)' };
  }
  if (size !== bytes.length) {
    return {
      ok: false,
      error: 'Không đọc trọn tệp ảnh đã chọn, vui lòng chọn lại',
    };
  }
  if (size > STAFF_PICTURE_MAX_BYTES) {
    return { ok: false, error: 'Ảnh tải lên không được vượt quá 10kb' };
  }
  const extension = extensionOf(name);
  if (extension !== '.jpg' && extension !== '.png') {
    return {
      ok: false,
      error:
        'Ảnh tải lên chỉ hỗ trợ định dạng .jpg/.png ' +
        '(máy chủ gốc không nhận .jpeg/.bmp)',
    };
  }
  const kind: StaffPictureKind = extension === '.png' ? 'png' : 'jpg';
  const mime = kind === 'png' ? 'image/png' : 'image/jpeg';
  const declared = input.type.trim().toLowerCase();
  // image/jpg là alias regex client gốc cho phép; chuẩn hóa về
  // image/jpeg như ContentType trình duyệt gửi cho .jpg.
  const declaredOk =
    kind === 'png'
      ? declared === 'image/png'
      : declared === 'image/jpeg' || declared === 'image/jpg';
  if (!declaredOk) {
    return {
      ok: false,
      error: `Loại tệp khai báo (${declared || 'không rõ'}) không khớp đuôi ${extension}, vui lòng chọn ảnh ${kind === 'png' ? 'PNG' : 'JPG'} thật`,
    };
  }
  if (staffPictureMagicKind(bytes) !== kind || !hasCompleteStructure(kind, bytes)) {
    return {
      ok: false,
      error:
        'Tệp đã chọn không phải ảnh ' +
        (kind === 'png' ? 'PNG' : 'JPG') +
        ' thật hoặc đã hỏng/cắt cụt, vui lòng chọn lại',
    };
  }
  return { ok: true, kind, mime, extension, size };
}

/**
 * Data URI ảnh máy chủ (ImagePrefix+ImageData) -> loại ảnh theo
 * magic bytes, null khi MIME khai lệch byte thật/base64 rác.
 * Chỉ giải mã khi độ dài hợp lý (producer gốc <=10kb nên base64
 * ~13,7k ký tự; trần rộng 1,4M ký tự cho dữ liệu cũ, quá trần
 * coi như hỏng thay vì giải mã vô hạn trong trình duyệt).
 */
export function staffPictureDataUriKind(dataUri: string): StaffPictureKind | null {
  const match = /^data:image\/(jpe?g|png);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(
    dataUri,
  );
  if (!match || match[2].length > 1_400_000) return null;
  let binary: string;
  try {
    binary = atob(match[2]);
  } catch {
    return null;
  }
  const head = new Uint8Array(Math.min(binary.length, 16));
  for (let i = 0; i < head.length; i += 1) head[i] = binary.charCodeAt(i);
  const magic = staffPictureMagicKind(head);
  const declared: StaffPictureKind =
    match[1].toLowerCase() === 'png' ? 'png' : 'jpg';
  return magic === declared ? magic : null;
}

/** Kích thước hiển thị cạnh tên tệp đã chọn, dấu phẩy thập phân vi. */
export function formatStaffPictureSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
}
