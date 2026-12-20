import { describe, expect, it } from 'vitest';
import {
  filterMedicinesByJx,
  jxCodeOf,
  jxCounts,
  matchesMedicineKeyword,
  type MedicineRowLike,
} from '@/lib/medicine-jx-filter';

/**
 * dot-2072 (verify68 partial-fix33): residual verify67 — `jxCodeOf` dùng
 * String(raw) nên jx rác (mảng ['3']/bool/Infinity/object) thành mã giả
 * vào dropdown đếm/lọc. BFF zod chặn trước, đây là defense-in-depth ở
 * helper thuần (dữ liệu client nhận qua JSON không qua zod phía browser).
 * Chỉ chuỗi thật (trim) + số hữu hạn mới là mã; chuỗi thật 'Infinity'
 * giữ nguyên văn như dot-2069/2070.
 */
const garbage = (jx: unknown): MedicineRowLike => ({ jx }) as MedicineRowLike;

describe('dot2072 jxCodeOf guard (web-pds)', () => {
  it('mã thật giữ nguyên: chuỗi trim, số hữu hạn, chuỗi Infinity nguyên văn', () => {
    expect(jxCodeOf({ jx: ' 3 ' })).toBe('3');
    expect(jxCodeOf(garbage(3))).toBe('3');
    expect(jxCodeOf({ jx: 'Infinity' })).toBe('Infinity');
    expect(jxCodeOf({ jx: null })).toBeNull();
    expect(jxCodeOf({ jx: '  ' })).toBeNull();
  });

  it('jx rác không thành mã giả', () => {
    expect(jxCodeOf(garbage(['3']))).toBeNull();
    expect(jxCodeOf(garbage(true))).toBeNull();
    expect(jxCodeOf(garbage(Infinity))).toBeNull();
    expect(jxCodeOf(garbage(NaN))).toBeNull();
    expect(jxCodeOf(garbage({ toString: () => '3' }))).toBeNull();
  });

  it('jxCounts/filter không đếm/không khớp dòng jx rác', () => {
    const rows = [{ jx: '3' }, garbage(['3']), garbage(true), garbage(Infinity)];
    expect(jxCounts(rows)).toEqual([{ jx: '3', count: 1 }]);
    expect(filterMedicinesByJx(rows, '3')).toHaveLength(1);
    expect(filterMedicinesByJx(rows, 'true')).toEqual([]);
    expect(filterMedicinesByJx(rows, 'Infinity')).toEqual([]);
  });

  it('matchesMedicineKeyword: ypCode/ypmc rác không crash, không khớp giả', () => {
    const row = { ypCode: ['00001904-1'], ypmc: 123 } as unknown as MedicineRowLike;
    expect(matchesMedicineKeyword(row, '00001904-1')).toBe(false);
    expect(matchesMedicineKeyword(row, '123')).toBe(false);
    expect(matchesMedicineKeyword({ ypCode: '00001904-1', ypmc: 'Aspirin' }, 'aspirin')).toBe(true);
  });
});
