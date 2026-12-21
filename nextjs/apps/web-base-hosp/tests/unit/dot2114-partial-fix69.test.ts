import { describe, expect, it } from 'vitest';
import { BaseRowsSchema } from '@/lib/base-api';

// dot-2114 (partial-fix69): kind 'rows' dùng chung pagedRows.
// dot-2182 (partial-fix135): dòng rác fail-closed thay lọc lặng
// (List<VO> object). Chi tiết ở dot2182-partial-fix135.test.ts.
describe('dot-2114 web-base-hosp rows guard (partial-fix69)', () => {
  it('dòng rác fail-closed (dot-2182), dòng object thật/[] giữ, không mảng fail', () => {
    expect(BaseRowsSchema.parse([{ a: 1 }, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(() =>
      BaseRowsSchema.parse([{ a: 1 }, null, 5, 'x', [1], true, { b: 2 }]),
    ).toThrow();
    expect(BaseRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
});
