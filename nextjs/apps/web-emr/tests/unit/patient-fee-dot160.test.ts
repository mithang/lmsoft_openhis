import { describe, expect, it } from 'vitest';
import { FEE_ITEMS, SETTLEMENT_COLUMNS, formatFee, hasFeeData } from '@/lib/patient-fee';
import { findBlocked } from '@/lib/blocked';

describe('patient-fee dot-160', () => {
  it('khoản mục đủ 30 trường MainFeeInfo gốc, không trùng khóa', () => {
    expect(FEE_ITEMS).toHaveLength(30);
    expect(new Set(FEE_ITEMS.map((i) => i.key)).size).toBe(30);
    expect(FEE_ITEMS[0]).toEqual({ key: 'ZFY', label: 'Tổng chi phí nội trú' });
    expect(FEE_ITEMS.map((i) => i.key)).toContain('KJYWF');
  });

  it('cột quyết toán có BHYT trả jzfy + tự trả zffy', () => {
    const keys = SETTLEMENT_COLUMNS.map((c) => c.key);
    expect(keys).toContain('jzfy');
    expect(keys).toContain('zffy');
    expect(SETTLEMENT_COLUMNS.find((c) => c.key === 'jzfy')?.label).toBe('BHYT trả');
  });

  it('formatFee: null/rỗng hiện — không bịa 0, số định dạng vi-VN', () => {
    expect(formatFee(null)).toBe('—');
    expect(formatFee(undefined)).toBe('—');
    expect(formatFee('')).toBe('—');
    expect(formatFee(0)).toBe('0');
    expect(formatFee(1234567)).toBe('1.234.567');
    expect(formatFee('2500.5')).toBe('2.500,5');
  });

  it('hasFeeData phân biệt trống thật với có số', () => {
    expect(hasFeeData(null)).toBe(false);
    expect(hasFeeData({})).toBe(false);
    expect(hasFeeData({ ZFY: null, XYF: null })).toBe(false);
    expect(hasFeeData({ ZFY: 0 })).toBe(true);
  });

  it('emr-fee không còn blocked sau dot-160', () => {
    expect(findBlocked('emr-fee')).toBeUndefined();
  });
});
