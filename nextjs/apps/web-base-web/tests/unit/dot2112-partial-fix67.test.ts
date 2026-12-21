import { describe, expect, it } from 'vitest';
import { BasePagedSchema } from '@/lib/base-api';

// dot-2112 (partial-fix67): BasePaged isInteger trần nhận 1e21,
// z.record ném vỡ cả danh sách vì 1 dòng null, records < dòng thật
// và total 0 cạnh dòng thật thành tổng/trang giả (mẫu herp/emr
// dot-2108; Pagination.cs int).
describe('dot-2112 web-base-web BasePaged guard (partial-fix67)', () => {
  it('hợp lệ giữ nguyên', () => {
    expect(BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }))
      .toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 });
    expect(BasePagedSchema.parse([{ a: 1 }]))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });
  // dot-2375: lọc lặng/fallback/Math.max bị bỏ theo spec Paged()/
  // Pagination.cs (port hosp dot-2182) — lệch spec fail-closed.
  it('1e21/lẻ/âm/dòng rác fail-closed thay lọc lặng/fallback', () => {
    expect(BasePagedSchema.safeParse({ rows: [{ a: 1 }, null, 'x', [1]], total: 1e21, page: 2.5, records: -3 }).success)
      .toBe(false);
    expect(BasePagedSchema.safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('records nhỏ hơn dòng thật / total 0 cạnh records>0 fail-closed', () => {
    expect(BasePagedSchema.safeParse({ rows: [{}, {}, {}], total: 0, page: 1, records: 2 }).success)
      .toBe(false);
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
