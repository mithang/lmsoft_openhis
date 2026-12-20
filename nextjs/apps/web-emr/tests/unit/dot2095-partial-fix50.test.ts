import { describe, expect, it } from 'vitest';
import { applyEntityEdits, isPlainDecimalText } from '@/lib/emr-ui-helpers';

// dot-2095: trường gốc số không khai kinds — hex/scientific chặn.
describe('dot-2095 emr form number guard', () => {
  it('chỉ thập phân thường', () => {
    for (const ok of ['5', '+5', '.5', '5.', '-5', ' 2.5 ']) expect(isPlainDecimalText(ok)).toBe(true);
    for (const bad of ['0x10', '1e2', 'Infinity', 'abc', '', '1e999']) expect(isPlainDecimalText(bad)).toBe(false);
  });
  it('applyEntityEdits: hex giữ chuỗi (form chặn trước), thập phân convert', () => {
    expect(applyEntityEdits({ NL: 3 }, { NL: '0x10' })).toEqual({ NL: '0x10' });
    expect(applyEntityEdits({ NL: 3 }, { NL: '2.5' })).toEqual({ NL: 2.5 });
  });
});
