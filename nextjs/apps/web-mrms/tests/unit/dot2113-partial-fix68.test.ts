import { describe, expect, it } from 'vitest';
import { normalizeGrid, normalizeRole, normalizeSysLog } from '@/lib/sso-admin';

// dot-2113 (partial-fix68): sso-admin normalizeGrid floor finite còn
// cho 1e21/lẻ qua thành trang/tổng giả, records<dòng thật thành
// "Tổng số: 0 dòng" cạnh dòng thật, dòng rác thành dòng trắng giả —
// mẫu normalizeGrid mrms-api dot-2111, spec Pagination.cs int?.
// dot-2163: fallback/lọc dòng rác nâng thành fail-closed ném lỗi.
describe('dot-2113 web-mrms sso-admin grid guard (partial-fix68)', () => {
  it('hợp lệ giữ nguyên', () => {
    const g = normalizeGrid(
      { rows: [{ Id: '1', Account: 'a' }], total: 3, page: 2, records: 41 },
      normalizeSysLog,
    );
    expect(g).toMatchObject({ total: 3, page: 2, records: 41 });
    expect(g.rows[0]?.account).toBe('a');
  });

  it('1e21/lẻ/âm/Infinity/records<dòng thật -> lỗi (dot-2163)', () => {
    expect(() =>
      normalizeGrid({ rows: [{}, {}], total: 1e21, page: 2.5, records: 1 }, (r) => r),
    ).toThrow('không đúng định dạng');
    expect(() =>
      normalizeGrid({ rows: [{}], total: -5, page: 0, records: Number.POSITIVE_INFINITY }, (r) => r),
    ).toThrow('không đúng định dạng');
  });

  it('dòng null/số/chuỗi/mảng lồng -> lỗi, không lọc thiếu giả (dot-2163)', () => {
    expect(() => normalizeGrid(
      { rows: [{ Id: '1', Name: 'r' }, null, 'x', 5, [1]], total: 1, page: 1, records: 1 },
      normalizeRole,
    )).toThrow('không đúng định dạng');
    expect(() => normalizeGrid(null, normalizeRole)).toThrow('không đúng định dạng');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, normalizeRole))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
