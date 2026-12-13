import { describe, expect, it } from 'vitest';
import { distinctFilterOptions, filterRows } from '@/lib/browse-filter';

/** Unit dot-83 — lọc client-side cho ManageBrowse. Không gọi mạng, không login. */
const ROWS = [
  { Mbbm: '00338', Mbmc: 'Nhap vien Ghi chep', Bllx: '1', Bllxmc: 'Vao/ra vien Ghi chep' },
  { Mbbm: '00337', Mbmc: 'Ra vien Ghi chep', Bllx: '1', Bllxmc: 'Van thu Noi tru' },
  { Mbbm: '00365', Mbmc: 'Ghi chep benh trinh hang ngay', Bllx: '2', Bllxmc: 'Ho so dien bien benh' },
  { Mbbm: '00364', Mbmc: 'Dai han Y lenh', Bllx: 'yzd', Bllxmc: 'Y lenh don' },
];

describe('filterRows — lọc client-side (dot-83)', () => {
  it('không điều kiện trả đủ dòng, giữ nguyên thứ tự', () => {
    expect(filterRows(ROWS, {})).toEqual(ROWS);
  });

  it('tìm chuỗi con không phân biệt hoa/thường trên nhiều field (tên + mã)', () => {
    expect(filterRows(ROWS, { query: 'ghi chep', searchFields: ['Mbmc', 'Mbbm'] }).map((r) => r.Mbbm)).toEqual([
      '00338',
      '00337',
      '00365',
    ]);
    expect(filterRows(ROWS, { query: '00338', searchFields: ['Mbmc', 'Mbbm'] }).map((r) => r.Mbbm)).toEqual([
      '00338',
    ]);
    expect(filterRows(ROWS, { query: 'NHAP VIEN', searchFields: ['Mbmc', 'Mbbm'] }).map((r) => r.Mbbm)).toEqual([
      '00338',
    ]);
  });

  it('lọc đúng bằng theo Bllx (loại 1 → 2 mẫu)', () => {
    expect(filterRows(ROWS, { filterField: 'Bllx', filterValue: '1' }).map((r) => r.Mbbm)).toEqual([
      '00338',
      '00337',
    ]);
    expect(filterRows(ROWS, { filterField: 'Bllx', filterValue: '' })).toEqual(ROWS);
  });

  it('kết hợp tìm kiếm + lọc loại (Bllx=1 và "ra vien" → 1 mẫu)', () => {
    const out = filterRows(ROWS, {
      query: 'ra vien',
      searchFields: ['Mbmc'],
      filterField: 'Bllx',
      filterValue: '1',
    });
    expect(out.map((r) => r.Mbbm)).toEqual(['00337']);
  });

  it('không khớp trả rỗng (không bịa dòng)', () => {
    expect(filterRows(ROWS, { query: 'zzz', searchFields: ['Mbmc'] })).toEqual([]);
  });
});

describe('distinctFilterOptions — options lọc từ dữ liệu đã tải (dot-83)', () => {
  it('mỗi giá trị Bllx 1 option, nhãn từ Bllxmc dòng đầu tiên, giữ thứ tự xuất hiện', () => {
    expect(distinctFilterOptions(ROWS, 'Bllx', 'Bllxmc')).toEqual([
      { value: '1', label: 'Vao/ra vien Ghi chep' },
      { value: '2', label: 'Ho so dien bien benh' },
      { value: 'yzd', label: 'Y lenh don' },
    ]);
  });

  it('không labelField thì nhãn = giá trị', () => {
    expect(distinctFilterOptions(ROWS, 'Bllx')).toEqual([
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: 'yzd', label: 'yzd' },
    ]);
  });
});
