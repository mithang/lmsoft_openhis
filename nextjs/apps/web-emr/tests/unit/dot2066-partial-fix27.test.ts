import { describe, expect, it } from 'vitest';
import { formatFee, hasFeeData } from '@/lib/patient-fee';

/** dot-2066 (verify61 residual): formatFee/hasFeeData guard rác. */
describe('dot-2066 EMR formatFee/hasFeeData guard', () => {
  it('số thật/chuỗi số giữ định dạng vi-VN, gồm 0 và âm', () => {
    expect(formatFee(0)).toBe('0');
    expect(formatFee('0')).toBe('0');
    expect(formatFee(1234567)).toBe('1.234.567');
    expect(formatFee(' 2500.5 ')).toBe('2.500,5');
    expect(formatFee(-1500)).toBe('-1.500');
  });

  it('object/mảng/bool/Infinity/NaN/chuỗi rác thành —, không tiền giả', () => {
    for (const v of [
      { amount: 5 }, ['5'], [5], true, false, Infinity, -Infinity, NaN,
      'Infinity', '-Infinity', 'NaN', ' ', 'abc', '0x10', '1.234.567',
      null, undefined, '',
    ]) {
      expect(formatFee(v)).toBe('—');
    }
  });

  it('hasFeeData: chỉ số thật mới tính có dữ liệu', () => {
    expect(hasFeeData({ ZFY: 0 })).toBe(true);
    expect(hasFeeData({ ZFY: '0' })).toBe(true);
    expect(hasFeeData({ ZFY: null, XYF: '2500.5' })).toBe(true);
    for (const fee of [
      null, undefined, {},
      { ZFY: { amount: 5 } }, { ZFY: ['5'] }, { ZFY: true },
      { ZFY: Infinity }, { ZFY: NaN }, { ZFY: 'Infinity' },
      { ZFY: ' ' }, { ZFY: 'abc' }, { ZFY: null, XYF: '' },
    ]) {
      expect(hasFeeData(fee as Record<string, unknown> | null | undefined)).toBe(false);
    }
    expect(hasFeeData([] as unknown as Record<string, unknown>)).toBe(false);
  });
});
