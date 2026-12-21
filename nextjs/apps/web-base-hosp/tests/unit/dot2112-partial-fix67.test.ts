import { describe, expect, it } from 'vitest';
import { BasePagedSchema } from '@/lib/base-api';

// dot-2112 (partial-fix67): BasePaged isInteger trần nhận 1e21,
// z.record ném vỡ cả danh sách vì 1 dòng null, records < dòng thật
// và total 0 cạnh dòng thật thành tổng/trang giả (mẫu herp/emr
// dot-2108; Pagination.cs int).
describe('dot-2112 web-base-hosp BasePaged guard (partial-fix67)', () => {
  it('hợp lệ giữ nguyên', () => {
    expect(BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }))
      .toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 });
    expect(BasePagedSchema.parse([{ a: 1 }]))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });
  it('1e21/lẻ/âm lùi fallback, dòng rác bị lọc không vỡ cả lưới', () => {
    expect(BasePagedSchema.parse({ rows: [{ a: 1 }, null, 'x', [1]], total: 1e21, page: 2.5, records: -3 }))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
    expect(BasePagedSchema.parse([null, { a: 1 }]))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });
  it('records nhỏ hơn dòng thật kẹp lên, total 0 cạnh dòng thật thành 1 trang', () => {
    expect(BasePagedSchema.parse({ rows: [{}, {}, {}], total: 0, page: 1, records: 2 }))
      .toEqual({ rows: [{}, {}, {}], total: 1, page: 1, records: 3 });
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
