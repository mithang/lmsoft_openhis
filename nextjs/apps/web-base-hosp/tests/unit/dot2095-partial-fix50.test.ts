import { describe, expect, it } from 'vitest';
import { baseNumberFieldErrorKind } from '@/lib/decimal-precision';
import { antibioticKssEntity } from '@/components/BaseCrudClient';

// dot-2095: Base HOSP form number theo spec backend (mẫu dot-2094).
describe('dot-2095 base-hosp form number guard', () => {
  it('step 1 (px int?): lẻ/vượt int32 chặn, 1e2/5.0/rỗng qua', () => {
    expect(baseNumberFieldErrorKind('1', '1.5')).toBe('integer');
    expect(baseNumberFieldErrorKind('1', '2147483648')).toBe('int32');
    expect(baseNumberFieldErrorKind('1', '1e30')).toBe('int32');
    expect(baseNumberFieldErrorKind('1', '1e2')).toBeNull();
    expect(baseNumberFieldErrorKind('1', '5.0')).toBeNull();
    expect(baseNumberFieldErrorKind('1', '')).toBeNull();
    expect(baseNumberFieldErrorKind('1', '-1')).toBe('nonnegative');
  });
  it('decimal (dj/lsj): vượt trần/mất chính xác chặn, giá thật qua', () => {
    expect(baseNumberFieldErrorKind('any', '1e29')).toBe('decimal-max');
    expect(baseNumberFieldErrorKind('any', '123456789.123456789')).toBe('precision');
    expect(baseNumberFieldErrorKind('any', '9007199254740993')).toBe('precision');
    expect(baseNumberFieldErrorKind('any', '1500.50')).toBeNull();
    expect(baseNumberFieldErrorKind(undefined, '0.5')).toBeNull();
    expect(baseNumberFieldErrorKind('any', '-5')).toBe('nonnegative');
  });
  it('antibiotic num: hex không thành liều giả', () => {
    const e = antibioticKssEntity({ jlfwks: '0x10', jlfwjs: '2.5', DDDnum: '1e2' });
    expect(e.jlfwBegin).toBeUndefined();
    expect(e.jlfwEnd).toBe(2.5);
    expect(e.DDDnum).toBe(100); // 1e2 ô number = 100 thật như field decimal khác
  });
});
