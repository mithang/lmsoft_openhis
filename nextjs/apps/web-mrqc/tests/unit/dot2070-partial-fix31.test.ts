import { describe, expect, it } from 'vitest';
import { distinctFilterOptions, filterRows, normalizeSearchText } from '@/lib/browse-filter';

/** dot-2070: browse-filter asText String(v) — mảng/object/bool/Infinity khớp giả. */
describe('dot-2070 browse-filter rác không khớp giả', () => {
  const rows = [
    { Mbbm: '001', Mbmc: 'Nhap vien', Bllx: '1', Bllxmc: 'Loai mot' },
    { Mbbm: ['002'], Mbmc: ['Ra vien'], Bllx: ['1'], Bllxmc: ['Loai mot'] },
    { Mbbm: { toString: () => '003' }, Mbmc: { x: 1 }, Bllx: true, Bllxmc: 'Loai bool' },
    { Mbbm: '004', Mbmc: Infinity, Bllx: Infinity, Bllxmc: 'Loai vo han' },
    { Mbbm: 5, Mbmc: 'Kham benh', Bllx: 2, Bllxmc: 'Loai hai' },
  ] as never[];

  it('tìm kiếm chỉ chuỗi thật + số hữu hạn', () => {
    expect(filterRows(rows, { query: 'ra vien', searchFields: ['Mbmc'] })).toEqual([]);
    expect(filterRows(rows, { query: 'object', searchFields: ['Mbmc'] })).toEqual([]);
    expect(filterRows(rows, { query: 'infinity', searchFields: ['Mbmc'] })).toEqual([]);
    expect(filterRows(rows, { query: 'nhap vien', searchFields: ['Mbmc'] })).toHaveLength(1);
    expect(filterRows(rows, { query: '5', searchFields: ['Mbbm'] })).toHaveLength(1);
    expect(normalizeSearchText(['abc'])).toBe('');
    expect(normalizeSearchText(true)).toBe('');
    expect(normalizeSearchText('Infinity')).toBe('infinity');
  });

  it('lọc đúng bằng + options không sinh từ rác', () => {
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: '1' })).toHaveLength(1);
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: 'true' })).toEqual([]);
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: '2' })).toHaveLength(1);
    expect(distinctFilterOptions(rows, 'Bllx', 'Bllxmc')).toEqual([
      { value: '1', label: 'Loai mot' },
      { value: '2', label: 'Loai hai' },
    ]);
  });
});
