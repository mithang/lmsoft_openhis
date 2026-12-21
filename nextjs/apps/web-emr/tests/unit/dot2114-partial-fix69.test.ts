import { describe, expect, it } from 'vitest';
import { EmrRowsSchema } from '@/lib/emr-api';

// dot-2114 (partial-fix69): rows() z.array(EmrRowSchema) trần vỡ cả
// danh sách vì 1 dòng rác (pagedRows dot-2108 đã lọc dòng object).
describe('dot-2114 emr rows guard (partial-fix69)', () => {
  it('lọc dòng rác, giữ dòng object thật, không mảng fail-closed', () => {
    expect(EmrRowsSchema.parse([{ a: 1 }, null, 5, 'x', [1], true, { b: 2 }]))
      .toEqual([{ a: 1 }, { b: 2 }]);
    expect(EmrRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(EmrRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
});
