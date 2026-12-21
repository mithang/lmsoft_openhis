import { describe, expect, it } from 'vitest';
import { normalizeSysLogGrid } from '@/lib/sso-admin-shared';

// dot-2113 (partial-fix68): normalizeSysLogGrid records<dòng thật /
// total 0 cạnh dòng thật thành tổng giả, dòng rác thành dòng SysLog
// trắng giả — mẫu dot-2112, spec Pagination.cs int?.
describe('dot-2113 web-sso SysLog grid guard (partial-fix68)', () => {
  it('hợp lệ giữ nguyên', () => {
    const g = normalizeSysLogGrid({
      rows: [{ id: '1', account: 'a' }],
      total: 3,
      page: 2,
      records: 41,
    });
    expect(g).toMatchObject({ total: 3, page: 2, records: 41 });
    expect(g.rows[0]?.account).toBe('a');
  });

  it('records/total nhỏ hơn dòng thật được chốt lên, lẻ/1e21 lùi fallback', () => {
    const g = normalizeSysLogGrid({ rows: [{}, {}], total: 0, page: 1, records: 1 });
    expect(g).toMatchObject({ total: 1, page: 1, records: 2 });
    expect(normalizeSysLogGrid({ rows: [{}], total: 1e21, page: 2.5, records: -5 })).toMatchObject({
      total: 1,
      page: 1,
      records: 1,
    });
  });

  it('dòng null/số/chuỗi/mảng lồng bị lọc', () => {
    const g = normalizeSysLogGrid({
      rows: [{ id: '1' }, null, 'x', 5, [1]],
      total: 1,
      page: 1,
      records: 1,
    });
    expect(g.rows).toHaveLength(1);
    expect(g.rows[0]?.id).toBe('1');
    expect(normalizeSysLogGrid(null)).toEqual({ rows: [], total: 1, page: 1, records: 0 });
  });
});
