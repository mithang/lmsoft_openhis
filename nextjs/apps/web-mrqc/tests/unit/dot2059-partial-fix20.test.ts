import { describe, expect, it } from 'vitest';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';

// dot-2059 (verify55): dropdown MRQC value unknown — object/mảng/bool/
// Infinity không thành option '[object Object]'/'true' chọn rồi gửi ghi.
describe('dot-2059 partial fix20 mrqc dropdown', () => {
  it('chỉ chuỗi/số hữu hạn thành option, nhãn giữ nguyên văn, nhãn rác lùi value', () => {
    expect(
      dedupeDropdownOptions([
        { value: ' MB1 ', label: ' Mẫu 1 (MB1) ' },
        { value: { x: 1 }, label: 'Object' },
        { value: ['MB2'], label: 'Mảng' },
        { value: true, label: 'Bool' },
        { value: Infinity, label: 'Vô hạn' },
        { value: 'MB3', label: { y: 2 } },
        { value: 7, label: 8 },
        { value: 'MB1', label: 'Trùng' },
      ]),
    ).toEqual([
      { value: 'MB1', label: ' Mẫu 1 (MB1) ' },
      { value: 'MB3', label: 'MB3' },
      { value: '7', label: '8' },
    ]);
  });
});
