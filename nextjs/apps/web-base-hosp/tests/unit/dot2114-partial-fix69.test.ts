import { describe, expect, it } from 'vitest';
import { BaseRowsSchema } from '@/lib/base-api';

// dot-2114 (partial-fix69): kind 'rows' z.array(BaseRowSchema) trần
// vỡ cả danh sách vì 1 dòng rác (pagedRows dot-2112 đã lọc object).
describe('dot-2114 web-base-hosp rows guard (partial-fix69)', () => {
  it('lọc dòng rác, giữ dòng object thật, không mảng fail-closed', () => {
    expect(BaseRowsSchema.parse([{ a: 1 }, null, 5, 'x', [1], true, { b: 2 }]))
      .toEqual([{ a: 1 }, { b: 2 }]);
    expect(BaseRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
});
