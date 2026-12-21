import { describe, expect, it } from 'vitest';
import { EmrRowsSchema } from '@/lib/emr-api';

// dot-2114 (partial-fix69) đã đảo ở dot-2220 (partial-fix172):
// rows() là List/IList<entity|VO> EMR.API (ToList/FindList) —
// dòng null/số/chuỗi/mảng/bool là payload lệch spec, fail-closed
// thay lọc lặng thành danh sách thiếu dòng. Rỗng thật [] giữ.
describe('dot-2114 emr rows guard (partial-fix69, đảo dot-2220)', () => {
  it('dòng object thật/rỗng giữ, dòng rác + không mảng fail-closed', () => {
    expect(EmrRowsSchema.parse([{ a: 1 }, { b: 2, c: null }]))
      .toEqual([{ a: 1 }, { b: 2, c: null }]);
    expect(EmrRowsSchema.parse([])).toEqual([]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(
        EmrRowsSchema.safeParse([{ a: 1 }, badRow]).success,
        String(badRow),
      ).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(EmrRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
});
