import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  STAFF_PICTURE_ACCEPT,
  STAFF_PICTURE_MAX_BYTES,
  STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE,
  formatStaffPictureSize,
  staffPictureDataUriKind,
  staffPictureMagicKind,
  validateStaffPictureFile,
} from '@/lib/staff-picture-upload';
import { pictureFromData } from '@/app/to-chuc/nhan-vien/staff-picture';

/**
 * dot-2779 (review141 slice4, A211 Staff/GetFormPicture + upload
 * ảnh nhân viên dzqmUpload/FileUpLoad A208). Gốc
 * Views/Staff/Form.cshtml: change dzqmUpload kiểm file.type
 * bmp/png/jpeg/jpg + size >10*1024 cảnh báo, FileReader preview
 * dzqmImage; submitForm xong POST /Staff/FileUpLoad (lỗi lặng).
 * StaffController.FileUpLoad: >10kb ném, đuôi chỉ .jpg/.png
 * (.jpeg/.bmp qua client rồi chết lặng phía server), ghi file
 * wwwroot/PictureUploadFile + SysStaffSignature
 * ImagePrefix="data:"+ContentType+";base64,". HOSP.API
 * Staff_FileUpLoad hiện Blocked, BFF không allowlist — Next chỉ
 * có preview đọc (dot-2521/2629/2641), không chọn/kiểm tra file.
 * Slice này đóng phần client thật: chọn file + validate
 * đuôi/MIME/kích thước/magic bytes + preview local + lỗi trung
 * thực CHƯA LƯU (không POST, không lưu file thật). Ảnh giả
 * ZZFAKE chỉ là byte trong test này.
 */

// ZZFAKE 1x1 PNG/JPEG thật về magic bytes, chỉ tồn tại trong test.
const ZZFAKE_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
const ZZFAKE_JPG_B64 =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';
const zzfakePng = new Uint8Array(Buffer.from(ZZFAKE_PNG_B64, 'base64'));
const zzfakeJpg = new Uint8Array(Buffer.from(ZZFAKE_JPG_B64, 'base64'));

const previewSrc = readFileSync(
  join(process.cwd(), 'src/app/to-chuc/nhan-vien/StaffSignaturePreview.tsx'),
  'utf8',
);

describe('dot2779 validate file ảnh chữ ký ZZFAKE (A211)', () => {
  it('hằng số đúng gốc: tối đa 10*1024 byte, accept chỉ jpg/png', () => {
    expect(STAFF_PICTURE_MAX_BYTES).toBe(10 * 1024);
    expect(STAFF_PICTURE_ACCEPT).toBe('.jpg,.png,image/jpeg,image/png');
  });

  it('ZZFAKE png/jpg hợp lệ qua đuôi + MIME + magic bytes', () => {
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE-chu-ky.png',
        type: 'image/png',
        size: zzfakePng.length,
        bytes: zzfakePng,
      }),
    ).toMatchObject({ ok: true, kind: 'png', mime: 'image/png' });
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE-chu-ky.JPG',
        type: 'image/jpeg',
        size: zzfakeJpg.length,
        bytes: zzfakeJpg,
      }),
    ).toMatchObject({ ok: true, kind: 'jpg', mime: 'image/jpeg' });
    // alias image/jpg của regex client gốc chuẩn hóa về image/jpeg
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE-chu-ky.jpg',
        type: 'image/jpg',
        size: zzfakeJpg.length,
        bytes: zzfakeJpg,
      }),
    ).toMatchObject({ ok: true, mime: 'image/jpeg' });
  });

  it('đuôi .jpeg/.bmp/.gif/đôi đuôi bị chặn trước, nói rõ server gốc chỉ .jpg/.png', () => {
    for (const name of [
      'ZZFAKE.jpeg',
      'ZZFAKE.bmp',
      'ZZFAKE.gif',
      'ZZFAKE.png.exe',
      'ZZFAKE',
      '.png',
    ]) {
      const r = validateStaffPictureFile({
        name,
        type: 'image/png',
        size: zzfakePng.length,
        bytes: zzfakePng,
      });
      expect(r.ok, name).toBe(false);
      if (!r.ok) expect(r.error).toContain('.jpg/.png');
    }
  });

  it('MIME lệch đuôi / rỗng / không phải ảnh bị chặn', () => {
    for (const type of ['image/jpeg', '', 'application/octet-stream', 'image/svg+xml']) {
      const r = validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type,
        size: zzfakePng.length,
        bytes: zzfakePng,
      });
      expect(r.ok, type).toBe(false);
    }
  });

  it('magic bytes giả mạo: nội dung text/HTML đội đuôi+MIME png/jpg bị chặn', () => {
    const fake = new TextEncoder().encode('<html>ZZFAKE not an image</html>');
    for (const [name, type] of [
      ['ZZFAKE.png', 'image/png'],
      ['ZZFAKE.jpg', 'image/jpeg'],
    ] as const) {
      const r = validateStaffPictureFile({
        name,
        type,
        size: fake.length,
        bytes: fake,
      });
      expect(r.ok, name).toBe(false);
      if (!r.ok) expect(r.error).toContain('không phải ảnh');
    }
    // PNG thật đội tên .jpg (và ngược lại) cũng chặn: magic phải khớp đuôi
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.jpg',
        type: 'image/jpeg',
        size: zzfakePng.length,
        bytes: zzfakePng,
      }).ok,
    ).toBe(false);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: zzfakeJpg.length,
        bytes: zzfakeJpg,
      }).ok,
    ).toBe(false);
  });

  it('PNG thiếu IHDR/IEND và JPG thiếu EOI (cắt cụt) bị chặn', () => {
    const pngSigOnly = zzfakePng.slice(0, 8);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: pngSigOnly.length,
        bytes: pngSigOnly,
      }).ok,
    ).toBe(false);
    const jpgNoEoi = zzfakeJpg.slice(0, zzfakeJpg.length - 2);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.jpg',
        type: 'image/jpeg',
        size: jpgNoEoi.length,
        bytes: jpgNoEoi,
      }).ok,
    ).toBe(false);
  });

  it('rỗng / quá 10kb / size lệch byte đọc được bị chặn, đúng 10kb qua', () => {
    expect(
      validateStaffPictureFile({ name: 'ZZFAKE.png', type: 'image/png', size: 0, bytes: new Uint8Array() }).ok,
    ).toBe(false);
    const over = new Uint8Array(STAFF_PICTURE_MAX_BYTES + 1);
    over.set(zzfakePng);
    const rOver = validateStaffPictureFile({
      name: 'ZZFAKE.png',
      type: 'image/png',
      size: over.length,
      bytes: over,
    });
    expect(rOver.ok).toBe(false);
    if (!rOver.ok) expect(rOver.error).toContain('10kb');
    // đệm byte 0 sau IEND tới đúng trần: vẫn nhận (<= như gốc)
    const exact = new Uint8Array(STAFF_PICTURE_MAX_BYTES);
    exact.set(zzfakePng);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: exact.length,
        bytes: exact,
      }).ok,
    ).toBe(true);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: zzfakePng.length + 1,
        bytes: zzfakePng,
      }).ok,
    ).toBe(false);
  });

  it('magic kind + data URI kind phân biệt png/jpg/rác', () => {
    expect(staffPictureMagicKind(zzfakePng)).toBe('png');
    expect(staffPictureMagicKind(zzfakeJpg)).toBe('jpg');
    expect(staffPictureMagicKind(new TextEncoder().encode('ZZFAKE'))).toBeNull();
    expect(staffPictureDataUriKind(`data:image/png;base64,${ZZFAKE_PNG_B64}`)).toBe('png');
    expect(staffPictureDataUriKind(`data:image/jpeg;base64,${ZZFAKE_JPG_B64}`)).toBe('jpg');
    // MIME khai png nhưng byte là jpg -> null
    expect(staffPictureDataUriKind(`data:image/png;base64,${ZZFAKE_JPG_B64}`)).toBeNull();
    expect(staffPictureDataUriKind('data:image/png;base64,AAAA')).toBeNull();
  });

  it('pictureFromData chặn base64 canonical không phải ảnh thật (AAAA)', () => {
    expect(() => pictureFromData({ image: 'data:image/png;base64,AAAA' })).toThrow();
    expect(() =>
      pictureFromData({ image: `data:image/png;base64,${ZZFAKE_JPG_B64}` }),
    ).toThrow();
    expect(pictureFromData({ image: `data:image/png;base64,${ZZFAKE_PNG_B64}` })).toContain(
      'data:image/png',
    );
  });

  it('format kích thước + thông điệp blocked trung thực chưa lưu', () => {
    expect(formatStaffPictureSize(512)).toBe('512 B');
    expect(formatStaffPictureSize(2048)).toBe('2,0 KB');
    expect(STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE).toContain('chưa được lưu');
    expect(STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE).toContain('Staff_FileUpLoad');
  });
});

describe('dot2779 UI chọn/kiểm tra/preview local, không upload giả (A211)', () => {
  it('có input file dzqmUpload tương đương + accept + nhãn gốc', () => {
    expect(previewSrc).toContain('data-testid="staff-picture-upload"');
    expect(previewSrc).toContain('type="file"');
    expect(previewSrc).toContain('accept={STAFF_PICTURE_ACCEPT}');
    expect(previewSrc).toContain('Chữ ký điện tử (jpg/png):');
    expect(previewSrc).toContain('validateStaffPictureFile');
  });

  it('preview local + lỗi aria + bỏ chọn + cảnh báo chưa lưu', () => {
    expect(previewSrc).toContain('data-testid="staff-picture-local-preview"');
    expect(previewSrc).toContain('data-testid="staff-picture-upload-error"');
    expect(previewSrc).toContain('aria-invalid');
    expect(previewSrc).toContain('data-testid="staff-picture-upload-clear"');
    expect(previewSrc).toContain('STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE');
    expect(previewSrc).toContain('URL.createObjectURL');
    expect(previewSrc).toContain('URL.revokeObjectURL');
  });

  it('tuyệt đối không POST upload / không action Staff_FileUpLoad', () => {
    expect(previewSrc).not.toContain("action: 'Staff_FileUpLoad'");
    expect(previewSrc).not.toContain('FormData');
    expect(previewSrc).not.toMatch(/method:\s*'POST'/);
  });
});
