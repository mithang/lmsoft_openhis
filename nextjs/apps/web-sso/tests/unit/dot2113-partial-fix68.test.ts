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

  it('records/total nhỏ hơn dòng thật, lẻ/1e21 -> lỗi (dot-2164 fail-closed)', () => {
    expect(() => normalizeSysLogGrid({ rows: [{}, {}], total: 0, page: 1, records: 1 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeSysLogGrid({ rows: [{}], total: 1e21, page: 2.5, records: -5 }))
      .toThrow('không đúng định dạng');
  });

  it('dòng null/số/chuỗi/mảng lồng -> lỗi, không lọc thiếu giả (dot-2164)', () => {
    expect(() => normalizeSysLogGrid({
      rows: [{ id: '1' }, null, 'x', 5, [1]],
      total: 1,
      page: 1,
      records: 1,
    })).toThrow('không đúng định dạng');
    expect(() => normalizeSysLogGrid(null)).toThrow('không đúng định dạng');
    expect(normalizeSysLogGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
