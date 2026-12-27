import { describe, expect, it } from 'vitest';
import {
  antibioticFormFromData,
  antibioticRowsFromData,
} from '../../src/lib/antibiotic-type';

/**
 * dot-2900 review160 slice1 X-36: r159 live Antibiotic level1 FAIL
 * "Dữ liệu loại kháng sinh không hợp lệ" dù BFF 200. DB demo thật
 * (SELECT-only): 3 dòng cấp 1 zt='1' parentId IS NULL đều
 * qxjb='0', qxjbmc='Thuoc su dung khong han che' (nhãn legacy
 * không dấu, "su dung" thay "dùng") — dot-2585 so khớp tuyệt đối
 * với nhãn option hiện tại nên ném lỗi cả lưới. qxjb là enum gốc
 * có thẩm quyền (form select 0/1/2, API suy qxjbmc từ qxjb khi
 * ghi); qxjbmc chỉ là text denormalized. Parser chấp nhận nhãn
 * tương đương ngữ nghĩa (gấp dấu + "sử dụng"/"dùng") của đúng
 * qxjb và chuẩn hóa hiển thị về nhãn canonical; nhãn của mã khác
 * hoặc text lạ vẫn fail-closed như dot-2585.
 */

const paged = (rows: unknown[]) => ({
  rows,
  total: rows.length ? 1 : 0,
  page: 1,
  records: rows.length,
});

const level1 = [
  {
    Id: 'ac42f975-6897-411a-9505-eff6ec9cfa77',
    typeName: 'Nhom aminoglycosid',
    typelevel: '1',
    qxjb: '0',
    qxjbmc: 'Thuoc su dung khong han che',
    parentId: null,
  },
  {
    Id: '967f64f8-6fec-4b00-9d8e-4b38e579b864',
    typeName: 'Nhom Cephalosporin va Carbapenem',
    typelevel: '1',
    qxjb: '0',
    qxjbmc: 'Thuoc su dung khong han che',
    parentId: null,
  },
  {
    Id: 'b40968a1-1846-49e9-a77c-1a38bfed1bb7',
    typeName: 'Nhom Macrolide',
    typelevel: '1',
    qxjb: '0',
    qxjbmc: 'Thuoc su dung khong han che',
    parentId: null,
  },
];

describe('dot-2900 X-36 Antibiotic qxjbmc legacy', () => {
  it('3 dòng cấp 1 thật r159 tải được, nhãn chuẩn hóa canonical', () => {
    const rows = antibioticRowsFromData(paged(level1), '1');
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.qxjbmc)).toEqual([
      'Thuốc dùng không hạn chế',
      'Thuốc dùng không hạn chế',
      'Thuốc dùng không hạn chế',
    ]);
  });

  it('nhãn legacy của qxjb 1/2 + biến thể không dấu canonical qua, GetById qua', () => {
    const rows = antibioticRowsFromData(
      paged([
        { ...level1[0], Id: 'a', qxjb: '1', qxjbmc: 'Thuoc su dung han che' },
        { ...level1[0], Id: 'b', qxjb: '2', qxjbmc: 'Thuoc su dung dac biet' },
        { ...level1[0], Id: 'c', qxjb: '0', qxjbmc: 'Thuoc dung khong han che' },
      ]),
      '1',
    );
    expect(rows.map((r) => r.qxjbmc)).toEqual([
      'Thuốc dùng hạn chế',
      'Thuốc sử dụng đặc biệt',
      'Thuốc dùng không hạn chế',
    ]);
    expect(antibioticFormFromData(level1[0], '1')).toEqual({
      Id: level1[0].Id,
      typeName: level1[0].typeName,
      qxjb: '0',
    });
  });

  it('nhãn legacy/canonical của mã khác + text lạ vẫn fail-closed', () => {
    for (const bad of [
      { ...level1[0], qxjbmc: 'Thuoc su dung han che' },
      { ...level1[0], qxjbmc: 'Thuốc dùng hạn chế' },
      { ...level1[0], qxjb: '2', qxjbmc: 'Thuoc su dung khong han che' },
      { ...level1[0], qxjbmc: 'DOT224V-test' },
      { ...level1[0], qxjbmc: 'Thuoc su dung khong han che them' },
    ]) {
      expect(() => antibioticRowsFromData(paged([bad]), '1')).toThrow(
        'Dữ liệu loại kháng sinh không hợp lệ',
      );
      expect(() => antibioticFormFromData(bad, '1')).toThrow();
    }
  });
});
