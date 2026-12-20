import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gridTotalOf } from '@/lib/int-param';

// dot-2100 (partial-fix55): tổng lưới herp từng Number(records ?? total)
// trần — true/[1]/"0x10"/"1e2"/2.5/-5/"abc" thành tổng giả/NaN.
// Backend Pagination.records/total là int (Lib.Base Pagination.cs).
describe('dot-2100 gridTotalOf (herp)', () => {
  it('records int thật giữ nguyên, kể cả 0 và chuỗi nguyên thập phân', () => {
    expect(gridTotalOf(25, 3, 10)).toBe(25);
    expect(gridTotalOf(0, 3, 0)).toBe(0);
    expect(gridTotalOf('25', undefined, 10)).toBe(25);
    expect(gridTotalOf(' 007 ', undefined, 10)).toBe(7);
  });

  it('records rác lùi total thật, không thành tổng giả', () => {
    for (const bad of [true, [25], {}, '0x10', '1e2', '+25', '2.5', 2.5, -5, '-5', 'abc', '', null, undefined, NaN, Infinity]) {
      expect(gridTotalOf(bad, 40, 10)).toBe(40);
    }
  });

  it('cả records/total rác lùi số dòng thật, không NaN/âm', () => {
    expect(gridTotalOf('abc', true, 10)).toBe(10);
    expect(gridTotalOf(-1, 2.5, 0)).toBe(0);
    expect(gridTotalOf(undefined, undefined, 15)).toBe(15);
  });

  it('hai client lưới dùng gridTotalOf, hết Number() trần trên records/total', () => {
    for (const f of ['KiemKeClient.tsx', 'HerpViews.tsx']) {
      const src = readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
      expect(src).toContain('gridTotalOf(');
      expect(src).not.toMatch(/setTotal\(Number\(/);
    }
  });
});
