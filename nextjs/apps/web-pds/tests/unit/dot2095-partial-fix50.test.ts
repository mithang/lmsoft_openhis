import { describe, expect, it } from 'vitest';
import { pdsNumberFieldErrorKind } from '@/lib/form-number';

// dot-2095: PDS ParityPanel form number theo spec backend.
describe('dot-2095 pds form number guard', () => {
  it('step 1 (djlx/type/px int): lẻ/vượt int32 chặn, nguyên qua', () => {
    expect(pdsNumberFieldErrorKind('1', '1.5')).toBe('integer');
    expect(pdsNumberFieldErrorKind('1', '2147483648')).toBe('int32');
    expect(pdsNumberFieldErrorKind('1', '6')).toBeNull();
    expect(pdsNumberFieldErrorKind('1', '')).toBeNull();
  });
  it('giá decimal: vượt trần/mất chính xác chặn, giá thật qua', () => {
    expect(pdsNumberFieldErrorKind('any', '1e29')).toBe('decimal-max');
    expect(pdsNumberFieldErrorKind('any', '123456789.123456789')).toBe('precision');
    expect(pdsNumberFieldErrorKind('any', '1500.50')).toBeNull();
    expect(pdsNumberFieldErrorKind(undefined, '-1')).toBe('nonnegative');
  });
});
