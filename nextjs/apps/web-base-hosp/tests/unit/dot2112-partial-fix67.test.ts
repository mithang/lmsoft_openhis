import { describe, expect, it } from 'vitest';
import { BasePagedSchema } from '@/lib/base-api';

// dot-2112 (partial-fix67): BasePaged isInteger trần nhận 1e21,
// records < dòng thật và total 0 cạnh dòng thật thành tổng/trang
// giả (Pagination.cs int).
// dot-2182 (partial-fix135): lọc lặng/fallback/Math.max đổi
// fail-closed theo Paged()/EmptyPaged + mảng trần IList<entity>.
// Chi tiết ở dot2182-partial-fix135.test.ts.
describe('dot-2112 web-base-hosp BasePaged guard (partial-fix67)', () => {
  it('hợp lệ giữ nguyên', () => {
    expect(BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }))
      .toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 });
    expect(BasePagedSchema.parse([{ a: 1 }]))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });
  it('1e21/lẻ/âm/dòng rác fail-closed (dot-2182), không lọc/fallback', () => {
    expect(() =>
      BasePagedSchema.parse({ rows: [{ a: 1 }, null, 'x', [1]], total: 1e21, page: 2.5, records: -3 }),
    ).toThrow();
    expect(() => BasePagedSchema.parse([null, { a: 1 }])).toThrow();
  });
  it('records < dòng thật / total 0 cạnh dòng thật fail-closed (dot-2182)', () => {
    expect(() =>
      BasePagedSchema.parse({ rows: [{}, {}, {}], total: 0, page: 1, records: 2 }),
    ).toThrow();
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
