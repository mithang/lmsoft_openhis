import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pagedGridState } from '@/components/HerpSystemViews';
import { HerpPagedSchema, sanitizeHerpSysLogGrid } from '@/lib/herp-api';

// dot-2108 (partial-fix63): PagedGrid/syslog/paged schema total/page/rows.
describe('dot-2108 herp paged guard (partial-fix63)', () => {
  it('pagedGridState: lọc dòng rác, total/page/records chốt', () => {
    // dot-2155: dòng rác không còn bị lọc bỏ đếm thiếu — lệch
    // shape trả null để caller hiện lỗi (spec rows mảng object).
    expect(pagedGridState(
      { rows: [{ a: 1 }, null, 5], total: Number.POSITIVE_INFINITY, page: {}, records: 1 }, 3),
    ).toBeNull();
    const st = pagedGridState(
      { rows: [{ a: 1 }], total: Number.POSITIVE_INFINITY, page: {}, records: 1 }, 3);
    expect(st?.rows).toHaveLength(1);
    expect(st?.total).toBe(1);
    expect(st?.page).toBe(3);
    expect(st?.records).toBe(1);
    expect(pagedGridState({ rows: [{ a: 1 }, { a: 2 }], total: 0, page: '2', records: '9' }, 1))
      .toMatchObject({ total: 1, page: 2, records: 9 });
    for (const bad of [1e21, 2.5, -1, 'x', {}]) {
      expect(pagedGridState({ rows: [{ a: 1 }], total: bad, page: bad, records: bad }, 1))
        .toMatchObject({ total: 1, page: 1, records: 1 });
    }
  });
  it('sanitize syslog: dòng rác/counts rác fail-closed (dot-2207)', () => {
    expect(() => sanitizeHerpSysLogGrid({
      rows: [{ Account: '000000', Description: 'x' }, null, 'y'],
      total: 1e21, page: Number.POSITIVE_INFINITY, records: 0,
    })).toThrow('Dữ liệu trả về không đúng định dạng');
    const g = sanitizeHerpSysLogGrid({
      rows: [{ Account: '000000', Description: 'x' }], total: 1, page: 1, records: 1,
    }) as { rows: unknown[]; total: number; page: number; records: number };
    expect(g.rows).toHaveLength(1);
    expect(g).toMatchObject({ total: 1, page: 1, records: 1 });
  });
  it('paged schema: dòng rác/counts lệch fail-closed (dot-2207)', () => {
    expect(HerpPagedSchema.safeParse({
      rows: [{ a: 1 }, null, { a: 2 }], total: 0, page: 1e21, records: 1,
    }).success).toBe(false);
    expect(HerpPagedSchema.parse({ rows: [{ a: 1 }, { a: 2 }], total: 1, page: 1, records: 2 }))
      .toMatchObject({ total: 1, page: 1, records: 2 });
  });
  it('UserDetail + HerpSystemViews error guard, không còn ??/|| trần', () => {
    const detail = readFileSync(
      join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(detail).not.toContain('body?.error ??');
    const sys = readFileSync(join(process.cwd(), 'src/components/HerpSystemViews.tsx'), 'utf8');
    expect(sys).not.toContain('json?.error ||');
    // dot-2155: caller chốt null fail-closed trước setData.
    expect(sys).toContain('const st = pagedGridState(d, page);');
    expect(sys).not.toContain('setData(pagedGridState(d, page))');
  });
});
