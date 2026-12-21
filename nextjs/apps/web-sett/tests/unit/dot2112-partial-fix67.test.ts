import { describe, expect, it } from 'vitest';
import { pageOf } from '@/components/DrugUsageDictionary';

// dot-2112 (partial-fix67): pageOf finite trần nhận lẻ/1e21/page 0.
// BFF paginate(): total = records = list.length, page nguyên >=1.
describe('dot-2112 web-sett pageOf guard (partial-fix67)', () => {
  it('hợp lệ giữ nguyên', () => {
    expect(pageOf({ rows: [{ a: 1 }], total: 36, page: 2, records: 36 }, 1))
      .toEqual({ rows: [{ a: 1 }], total: 36, page: 2, records: 36 });
  });
  it('lẻ/1e21/page 0/nhỏ hơn dòng thật lùi fallback', () => {
    expect(pageOf({ rows: [{}, {}], total: 2.5, page: 0, records: 1e21 }, 3))
      .toEqual({ rows: [{}, {}], total: 2, page: 3, records: 2 });
    expect(pageOf({ rows: [{}, {}, {}], total: 1, page: -1, records: 2 }, 0))
      .toEqual({ rows: [{}, {}, {}], total: 3, page: 1, records: 3 });
    expect(pageOf({ rows: [null, { a: 1 }], total: Number.POSITIVE_INFINITY, page: '2', records: -1 }, 1))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });
});
