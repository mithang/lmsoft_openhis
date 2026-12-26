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
 * - HOSP.API Staff_FileUpLoad mở dot-2794: BFF allowlist +
 *   validator strict dùng chính validate này, backend validate
 *   lại + SubmitFor; UI nút lưu thật + nạp lại ảnh.
 *
 * Gap gốc đóng tại đây (senior tự approve, mẫu HIS/EMR profile
 * signature: validate trước preview, lỗi inline, trạng thái
 * chưa-lưu tách bạch): client gốc cho .bmp/.jpeg qua rồi server
 * reject mà error handler rỗng nên chết lặng; tin file.type nên
 * file giả mạo đuôi/MIME lọt tới server; không kiểm magic bytes.
 * Nay chặn ngay khi chọn: đuôi chỉ .jpg/.png như server, MIME
 * phải khớp đuôi, kích thước 1..10*1024, magic bytes phải khớp
 * loại khai (PNG signature+IHDR+IEND, JPEG SOI..EOI). Ảnh hợp
 * lệ preview local rồi nút lưu thật POST base64; trạng thái
 * chưa-lưu tách bạch tới khi máy chủ xác nhận + nạp lại ảnh.
 */

export const STAFF_PICTURE_MAX_BYTES = 10 * 1024;
export const STAFF_PICTURE_ACCEPT = '.jpg,.png,image/jpeg,image/png';
/** Trần tên file BFF/backend Staff_FileUpLoad (dot-2814). */
export const STAFF_PICTURE_MAX_NAME_LENGTH = 100;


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

function u32be(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset] * 0x1000000 +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}


/**
 * dot-2786 (review142 A211): cấu trúc ảnh thật, không chỉ magic
 * đầu/cuối của dot-2779 — PNG signature+IHDR+IEND không IDAT và
 * JPEG SOI+EOI không SOF/SOS từng qua validate "ảnh thật" rồi vỡ
 * ở preview. PNG: đi từng chunk (độ dài trong file, IHDR 13 byte
 * đầu tiên với rộng/cao > 0, có IDAT, IEND rỗng (không ép CRC chunk:
 * gốc/backend/trình duyệt đều bỏ qua CRC lệch mà ảnh vẫn
 * hiển thị — ép CRC ở dot-2814 làm hỏng fixture PNG 1x1
 * thật đang dùng, senior quyết giữ parity gốc); sau IEND chỉ đệm byte 0 như trần đúng 10kb dot-2779).
 * JPEG: đi từng marker segment tới SOS, bắt buộc SOF0/1/2 rộng/
 * cao > 0 trước SOS, dữ liệu quét kết thúc EOI FF D9 ở cuối file.
 */
function hasCompleteStructure(kind: StaffPictureKind, bytes: Uint8Array): boolean {
  if (kind === 'png') {
    let offset = PNG_SIGNATURE.length;
    let seenIdat = false;
    let first = true;
    while (offset + 12 <= bytes.length) {
      const length = u32be(bytes, offset);
      const dataStart = offset + 8;
      const dataEnd = dataStart + length;
      if (length > bytes.length || dataEnd + 4 > bytes.length) return false;
      for (let i = offset + 4; i < dataStart; i += 1) {
        const c = bytes[i];
        if (!((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a))) return false;
      }
      if (first) {
        if (!asciiAt(bytes, offset + 4, 'IHDR') || length !== 13) return false;
        if (u32be(bytes, dataStart) === 0 || u32be(bytes, dataStart + 4) === 0) {
          return false;
        }
        first = false;
      } else if (asciiAt(bytes, offset + 4, 'IDAT')) {
        if (length === 0) return false;
        seenIdat = true;
      } else if (asciiAt(bytes, offset + 4, 'IEND')) {
        if (length !== 0 || !seenIdat) return false;
        // Sau IEND chỉ đệm 0 (file đệm tới đúng trần 10kb).
        for (let i = dataEnd + 4; i < bytes.length; i += 1) {
          if (bytes[i] !== 0) return false;
        }
        return true;
      }
      offset = dataEnd + 4;
    }
    return false;
  }
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let offset = 2;
  let seenSof = false;
  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) return false;
    let marker = bytes[offset + 1];
    // Byte đệm FF liên tiếp trước marker thật.
    while (marker === 0xff && offset + 2 < bytes.length) {
      offset += 1;
      marker = bytes[offset + 1];
    }
    if (marker === 0x00 || marker === 0xd8 || marker === 0xd9) return false;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) return false;
    const segmentLength = (bytes[offset + 2] << 8) + bytes[offset + 3];
    if (segmentLength < 2 || offset + 2 + segmentLength > bytes.length) {
      return false;
    }
    const dataStart = offset + 4;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      // SOF: precision(1) + height(2) + width(2) + components(1)...
      if (segmentLength < 8) return false;
      const height = (bytes[dataStart + 1] << 8) + bytes[dataStart + 2];
      const width = (bytes[dataStart + 3] << 8) + bytes[dataStart + 4];
      if (height === 0 || width === 0 || bytes[dataStart + 5] === 0) return false;
      seenSof = true;
    }
    offset += 2 + segmentLength;
    if (marker === 0xda) {
      // SOS: sau header là dữ liệu quét, phải có SOF trước và
      // kết thúc đúng EOI ở cuối file (FF00 là byte FF nhồi).
      if (!seenSof) return false;
      return (
        bytes.length - offset >= 2 &&
        bytes[bytes.length - 2] === 0xff &&
        bytes[bytes.length - 1] === 0xd9
      );
    }
  }
  return false;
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
  // dot-2814 (review147 A211): BFF/backend chặn tên file
  // >100 ký tự, client trước đây không cap nên preview PASS
  // rồi lưu chắc chắn bị chặn — chặn ngay khi chọn.
  if (name.length > STAFF_PICTURE_MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `Tên tệp ảnh chữ ký không được vượt quá ${STAFF_PICTURE_MAX_NAME_LENGTH} ký tự, vui lòng đổi tên ngắn hơn rồi chọn lại`,
    };
  }
  // dot-2819 (review148 A211): gương nốt chuẩn tên BFF
  // validateStaffPictureUpload + backend Staff_FileUpLoad —
  // tên chứa '/'/'\\' (đường dẫn), đệm trắng đầu/cuối hay ký
  // tự điều khiển trước đây preview PASS rồi lưu bị chặn.
  // Khoảng trắng giữa tên vẫn hợp lệ như BFF/backend.
  if (
    name !== name.trim() ||
    /[/\\]/.test(name) ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f]/.test(name)
  ) {
    return {
      ok: false,
      error:
        'Tên tệp ảnh chữ ký không hợp lệ (không chứa đường dẫn, khoảng trắng đầu/cuối hay ký tự điều khiển), vui lòng đổi tên rồi chọn lại',
    };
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
  // dot-2786: giải mã toàn bộ (đã có trần độ dài) và kiểm cấu
  // trúc đầy đủ — trước đây chỉ 16 byte đầu nên data URI cắt cụt
  // magic-only qua được pictureFromData thành ảnh vỡ.
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  const declared: StaffPictureKind =
    match[1].toLowerCase() === 'png' ? 'png' : 'jpg';
  return staffPictureMagicKind(bytes) === declared &&
    hasCompleteStructure(declared, bytes)
    ? declared
    : null;
}

/** Kích thước hiển thị cạnh tên tệp đã chọn, dấu phẩy thập phân vi. */
export function formatStaffPictureSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
}
