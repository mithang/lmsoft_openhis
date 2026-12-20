import { describe, expect, it } from 'vitest';
import { mapHerpSelectOptions } from '@/lib/herp-actions';

/**
 * dot-2071: mapHerpSelectOptions String(rawValue)/String(rawLabel)
 * trên data unknown từ BFF — mảng ['42'] thành option value '42'
 * giả chọn/gửi được, bool true thành 'true', object thành
 * '[object Object]', Infinity/NaN thành value gửi backend; nhãn
 * rác hiện thô thay vì lùi value. Nay value chỉ chuỗi nguyên văn
 * (kể cả '' Hiện tại dot-1431) + số hữu hạn (pdId long), nhãn chỉ
 * chuỗi nguyên văn + số hữu hạn, còn lại bỏ dòng/lùi value.
 */
describe('dot-2071 Herp select options rác không thành option giả', () => {
  it('value mảng/object/bool/Infinity/NaN bị bỏ, value thật giữ nguyên văn', () => {
    expect(
      mapHerpSelectOptions(
        [
          { pdId: ['42'], pdsj: 'mang' },
          { pdId: { x: 1 }, pdsj: 'object' },
          { pdId: true, pdsj: 'bool' },
          { pdId: Infinity, pdsj: 'vo han' },
          { pdId: NaN, pdsj: 'nan' },
          { pdId: 42, pdsj: '2026-12-19 08:00:00=> ' },
          { value: '', text: 'Hiện tại' },
          { pdId: ' 001 ', pdsj: 'dem trang giu nguyen van' },
        ],
        'pdId',
        'pdsj',
      ),
    ).toEqual([
      { value: '42', label: '2026-12-19 08:00:00=> ' },
      { value: ' 001 ', label: 'dem trang giu nguyen van' },
    ]);
    // '' vẫn giữ khi đúng khóa value (Hiện tại dot-1431).
    expect(
      mapHerpSelectOptions([{ value: '', text: 'Hiện tại' }], 'value', 'text'),
    ).toEqual([{ value: '', label: 'Hiện tại' }]);
  });

  it('nhãn rác lùi value, nhãn chuỗi/số hữu hạn giữ nguyên', () => {
    expect(
      mapHerpSelectOptions(
        [
          { id: 'A', text: ['Loai A'] },
          { id: 'B', text: { x: 1 } },
          { id: 'C', text: true },
          { id: 'D', text: Infinity },
          { id: 'E', text: 5 },
          { id: 'F', text: 'Loai F' },
        ],
        'id',
        'text',
      ),
    ).toEqual([
      { value: 'A', label: 'A' },
      { value: 'B', label: 'B' },
      { value: 'C', label: 'C' },
      { value: 'D', label: 'D' },
      { value: 'E', label: '5' },
      { value: 'F', label: 'Loai F' },
    ]);
  });
});
