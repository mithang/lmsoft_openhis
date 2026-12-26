import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  staffPictureDataUriKind,
  validateStaffPictureFile,
} from '@/lib/staff-picture-upload';
import { pictureFromData } from '@/app/to-chuc/nhan-vien/staff-picture';
import {
  catalogFallbackMode,
  combinationRowIsZzfake,
  filterCombinationCatalogFakeRows,
} from '@/lib/combination-fake-catalog';

/**
 * dot-2786 (review142 slice5) A211 staff picture + A021 combination.
 * Rà lại fake-flow dot-2779/dot-2780 sau merge r141, tìm defect còn
 * sót thay vì lặp lock cũ:
 * - A211: PNG chỉ signature+IHDR+IEND (không IDAT) và JPEG chỉ
 *   SOI+EOI (không SOF/SOS) vẫn qua validate "ảnh thật" rồi vỡ ở
 *   preview; data URI máy chủ cắt cụt/magic-only qua pictureFromData;
 *   đổi nhân viên trong lúc đọc file -> preview gắn nhầm người sau.
 * - A021: selected catalog mẫu stale khi đổi type/keyword; lọc
 *   keyword không khớp gg/không dấu như py gốc; nhãn ZZFAKE phân
 *   biệt hoa/thường; total NaN/âm/thập phân bị coi rỗng/thật.
 * Upload thật + YiBao/vendor vẫn chờ production, không POST/DB ghi.
 */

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
const combinationSrc = readFileSync(
  join(process.cwd(), 'src/app/to-chuc/to-hop/CombinationClient.tsx'),
  'utf8',
);

function chunk(type: string, data: number[]): number[] {
  const len = data.length;
  return [
    (len >>> 24) & 0xff,
    (len >>> 16) & 0xff,
    (len >>> 8) & 0xff,
    len & 0xff,
    ...[...type].map((c) => c.charCodeAt(0)),
    ...data,
    0,
    0,
    0,
    0, // CRC rác: cấu trúc chunk vẫn phải bị kiểm độ dài/loại
  ];
}

describe('dot2786 A211 cấu trúc ảnh thật, không chỉ magic đầu/cuối', () => {
  it('PNG signature+IHDR+IEND không IDAT bị chặn', () => {
    const fake = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ...chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]),
      ...chunk('IEND', []),
    ]);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: fake.length,
        bytes: fake,
      }).ok,
    ).toBe(false);
  });

  it('PNG IHDR độ dài sai / chunk vượt file bị chặn, PNG thật vẫn qua', () => {
    const badIhdr = new Uint8Array(zzfakePng);
    badIhdr[11] = 12; // IHDR length 13 -> 12
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: badIhdr.length,
        bytes: badIhdr,
      }).ok,
    ).toBe(false);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.png',
        type: 'image/png',
        size: zzfakePng.length,
        bytes: zzfakePng,
      }).ok,
    ).toBe(true);
  });

  it('JPEG SOI+EOI không SOF/SOS bị chặn, JPEG thật vẫn qua', () => {
    const fake = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.jpg',
        type: 'image/jpeg',
        size: fake.length,
        bytes: fake,
      }).ok,
    ).toBe(false);
    // APP0 hợp lệ + EOI nhưng không khung hình/quét dữ liệu
    const noFrame = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46, 0xff, 0xd9,
    ]);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.jpg',
        type: 'image/jpeg',
        size: noFrame.length,
        bytes: noFrame,
      }).ok,
    ).toBe(false);
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE.jpg',
        type: 'image/jpeg',
        size: zzfakeJpg.length,
        bytes: zzfakeJpg,
      }).ok,
    ).toBe(true);
  });

  it('data URI máy chủ cắt cụt/magic-only bị chặn ở pictureFromData', () => {
    const pngSigOnly = Buffer.from(zzfakePng.slice(0, 8)).toString('base64');
    const jpgSoiOnly = Buffer.from([0xff, 0xd8, 0xff]).toString('base64');
    expect(staffPictureDataUriKind(`data:image/png;base64,${pngSigOnly}`)).toBeNull();
    expect(staffPictureDataUriKind(`data:image/jpeg;base64,${jpgSoiOnly}`)).toBeNull();
    expect(() =>
      pictureFromData({ image: `data:image/png;base64,${pngSigOnly}` }),
    ).toThrow();
    expect(staffPictureDataUriKind(`data:image/png;base64,${ZZFAKE_PNG_B64}`)).toBe('png');
    expect(staffPictureDataUriKind(`data:image/jpeg;base64,${ZZFAKE_JPG_B64}`)).toBe('jpg');
  });

  it('đổi nhân viên/cơ sở trong lúc đọc file không gắn preview nhầm người', () => {
    // Token lựa chọn tăng khi đổi staff/org; kết quả đọc file cũ
    // bị bỏ thay vì setSelected sau effect clear.
    expect(previewSrc).toContain('selectionTokenRef');
    expect(previewSrc).toMatch(/selectionTokenRef\.current \+= 1/);
    expect(previewSrc).toMatch(/selectionTokenRef\.current !== token/);
    expect(previewSrc).not.toContain('FormData');
    expect(previewSrc).not.toMatch(/method:\s*'POST'/);
  });
});

describe('dot2786 A021 catalog fake không stale, lọc/nhãn trung thực', () => {
  it('keyword khớp gg + không dấu như py gốc, vẫn đúng type', () => {
    // gg "ZZFAKE viên mẫu" của dòng 101 đầu tiên
    expect(filterCombinationCatalogFakeRows('101', 'vien mau').length).toBe(1);
    expect(filterCombinationCatalogFakeRows('101', 'thuoc mau').length).toBeGreaterThan(0);
    expect(filterCombinationCatalogFakeRows('201', 'thuoc mau')).toEqual([]);
    expect(filterCombinationCatalogFakeRows('101', '%')).toEqual([]);
  });

  it('nhãn ZZFAKE không phân biệt hoa/thường', () => {
    expect(combinationRowIsZzfake({ name: 'zzfake139 thuoc mau' })).toBe(true);
    expect(combinationRowIsZzfake({ code: 'ZzFake-1' })).toBe(true);
    expect(combinationRowIsZzfake({ name: 'Paracetamol 500mg' })).toBe(false);
  });

  it('total lạ (NaN/âm/thập phân) và error trắng không thành rỗng/thật/fake', () => {
    for (const total of [Number.NaN, -1, 1.5, Number.POSITIVE_INFINITY]) {
      expect(catalogFallbackMode({ loading: false, error: '', total })).toBe('loading');
    }
    expect(catalogFallbackMode({ loading: false, error: '   ', total: 0 })).toBe(
      'empty-honest',
    );
    expect(catalogFallbackMode({ loading: false, error: ' Lỗi 502 ', total: 0 })).toBe(
      'fake-fallback',
    );
  });

  it('selected mẫu bị bỏ khi đổi type/keyword (không stale detail)', () => {
    // Remount fallback theo type+keyword hoặc effect clear selected.
    expect(combinationSrc).toMatch(
      /key=\{`combination-catalog-fake-\$\{type\}-\$\{keyword\}`\}|setSelected\(null\)/,
    );
    expect(combinationSrc).toContain('không phải danh mục BHYT thật');
    expect(combinationSrc).not.toContain('33333');
  });

  it('dòng fake trả ra là bản sao, sửa không nhiễm catalog gốc', () => {
    const rows = filterCombinationCatalogFakeRows('101', '');
    rows[0].name = 'ZZFAKE đã sửa trong test';
    expect(filterCombinationCatalogFakeRows('101', '')[0].name).not.toContain('đã sửa');
  });
});
