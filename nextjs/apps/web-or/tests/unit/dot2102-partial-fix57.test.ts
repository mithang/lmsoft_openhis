import { describe, expect, it } from 'vitest';
import { clampListPage, gridPageRows } from '@/lib/or-lookup';

// dot-2102 (partial-fix57, residual verify96): Math.floor(Number())
// trần biến true/[2]/'0x10'/'1e2'/2.9 thành trang/cỡ trang giả;
// caller thật đều nguyên (intParamOf, state, prop, records number).
describe('dot-2102 clampListPage nguyên chặt (or)', () => {
  it('nguyên hợp lệ giữ nguyên, vượt cuối kẹp cuối', () => {
    expect(clampListPage(3, 5)).toBe(3);
    expect(clampListPage(999, 5)).toBe(5);
    expect(clampListPage(0, 5)).toBe(1);
    expect(clampListPage(-2, 5)).toBe(1);
  });

  it('lẻ/hex/scientific/bool/mảng/object/chuỗi -> trang 1, total rác -> 1', () => {
    expect(clampListPage(2.9, 5)).toBe(1);
    expect(clampListPage('0x10', 20)).toBe(1);
    expect(clampListPage('1e2', 200)).toBe(1);
    expect(clampListPage(true, 5)).toBe(1);
    expect(clampListPage([2], 5)).toBe(1);
    expect(clampListPage({ valueOf: () => 2 }, 5)).toBe(1);
    expect(clampListPage('2', 5)).toBe(1);
    expect(clampListPage(3, 2.9)).toBe(1);
    expect(clampListPage(3, Infinity)).toBe(1);
    expect(clampListPage(Number.NaN, 5)).toBe(1);
  });
});

describe('dot-2102 gridPageRows nguyên chặt (or)', () => {
  const rows43 = Array.from({ length: 43 }, (_, i) => i + 1);

  it('payload toàn bộ nguyên thật slice như dot-1682', () => {
    expect(gridPageRows(rows43, 2, 20, 43)).toEqual(rows43.slice(20, 40));
    expect(gridPageRows(rows43, 999, 20, 43)).toEqual([41, 42, 43]);
  });

  it('pageSize/records rác không slice giả, page rác về trang 1', () => {
    expect(gridPageRows(rows43, 1, '0x10', 43)).toEqual(rows43);
    expect(gridPageRows(rows43, 1, 20.5, 43)).toEqual(rows43);
    expect(gridPageRows(rows43, 1, true, 43)).toEqual(rows43);
    expect(gridPageRows(rows43, 1, 20, '43')).toEqual(rows43);
    expect(gridPageRows(rows43, 1, 20, [43])).toEqual(rows43);
    expect(gridPageRows(rows43, '2', 20, 43)).toEqual(rows43.slice(0, 20));
    expect(gridPageRows(rows43, 2.9, 20, 43)).toEqual(rows43.slice(0, 20));
  });
});
