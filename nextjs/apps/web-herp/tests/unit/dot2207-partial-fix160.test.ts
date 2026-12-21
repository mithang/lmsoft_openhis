import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HerpPagedSchema,
  HerpRowsSchema,
  parseHerpEnvelope,
  sanitizeHerpSysLogGrid,
} from '@/lib/herp-api';

/**
 * dot-2207 partial-fix160 (verify200): cụm herp-api paged/rows/
 * sanitize còn lọc lặng dòng rác + fallback/Math.max nâng
 * total/records/page + mảng thuần bịa total/page/records
 * (dot-2076/2108/2114). Spec đối chiếu trực tiếp: 34/34 action
 * 'paged' herp-actions đều resp.data = Paged/PagedList(rows,
 * pagination) trong HerpController*.cs; DefaultController
 * GetSysLogGridJson/GetSysRoleGridJson trả {rows: list ?? new
 * List<...>(), records, page, total}; Page() page>=1;
 * QueryWithPage/PagedList records = tổng dòng >= dòng trang;
 * Pagination.total = ceil(records/rows) nếu records>0, 0 nếu
 * records=0. Lệch spec -> fail-closed lỗi tường minh; rỗng thật,
 * trang vượt cuối, field nullable trong dòng giữ nguyên.
 */
describe('dot-2207 web-herp herp-api paged/rows fail-closed', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const readRepo = (rel: string) =>
    readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

  it('paged hợp lệ + rỗng thật + trang vượt cuối + nullable giữ nguyên', () => {
    expect(HerpPagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(HerpPagedSchema.parse({ rows: [], total: 3, page: 9, records: 41 }))
      .toMatchObject({ rows: [], total: 3, page: 9, records: 41 });
    const rows = [{ Id: '1', Note: null }, { Id: '2' }];
    expect(HerpPagedSchema.parse({ rows, total: 2, page: 1, records: 21 }).rows)
      .toEqual(rows);
  });

  it('paged lệch spec -> fail-closed, không lọc/nâng/bịa tổng', () => {
    for (const bad of [
      [{ a: 1 }], // mảng thuần: không action paged nào trả
      null, undefined, 'x', 5, true, {},
      { rows: null, total: 0, page: 1, records: 0 },
      { rows: [{ a: 1 }, null], total: 1, page: 1, records: 2 },
      { rows: [5], total: 1, page: 1, records: 1 },
      { rows: [['x']], total: 1, page: 1, records: 1 },
      { rows: [{ a: 1 }] }, // thiếu counts
      { rows: [{ a: 1 }], total: null, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: '1', page: 1, records: 1 },
      { rows: [{ a: 1 }], total: 1, page: 0, records: 1 },
      { rows: [{ a: 1 }], total: 1, page: 1.5, records: 1 },
      { rows: [{ a: 1 }], total: Infinity, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: 1e21, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: -1, page: 1, records: 1 },
      { rows: [{ a: 1 }, { a: 2 }], total: 1, page: 1, records: 1 }, // records < dòng
      { rows: [{ a: 1 }], total: 0, page: 1, records: 1 }, // total 0 cạnh records>0
      { rows: [], total: 1, page: 1, records: 0 }, // ngược lại
    ]) {
      expect(HerpPagedSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(() => parseHerpEnvelope(
      { code: 10000, data: { rows: [null], total: 1, page: 1, records: 1 } },
      HerpPagedSchema,
    )).toThrow('Dữ liệu trả về không đúng định dạng');
  });

  it('rows: [] thật + dòng object giữ, dòng rác fail-closed', () => {
    expect(HerpRowsSchema.parse([])).toEqual([]);
    expect(HerpRowsSchema.parse([{ a: null }])).toEqual([{ a: null }]);
    for (const bad of [[null], [5], ['x'], [[]], [true], [{ a: 1 }, null], null, {}]) {
      expect(HerpRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('sanitize syslog: hợp lệ giữ counts + che secret, lệch ném lỗi', () => {
    const g = sanitizeHerpSysLogGrid({
      rows: [{ Account: '000000', Description: 'token=abc', OrganizeId: 'org-1' }],
      total: 2, page: 1, records: 21,
    }) as { rows: Record<string, unknown>[]; total: number; page: number; records: number };
    expect(g).toMatchObject({ total: 2, page: 1, records: 21 });
    expect(g.rows[0].Description).toBe('token=***');
    expect(g.rows[0]).not.toHaveProperty('OrganizeId');
    expect(sanitizeHerpSysLogGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    for (const bad of [
      null, [], {}, { rows: [null], total: 1, page: 1, records: 1 },
      { rows: [{ Account: 'a' }], total: 0, page: 1, records: 0 },
      { rows: [], total: '0', page: 1, records: 0 },
    ]) {
      expect(() => sanitizeHerpSysLogGrid(bad)).toThrow('Dữ liệu trả về không đúng định dạng');
    }
  });

  it('spec .NET/BFF: Paged object + counts, route he-thong log qua sanitize', () => {
    const ctrl = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.cs');
    expect(ctrl).toContain('rows = rows ?? new List<object>(),');
    expect(ctrl).toContain('total = pagination.total,');
    expect(ctrl).toContain('records = pagination.records,');
    expect(ctrl).toContain('pagination.records = all.Count;');
    const def = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/DefaultController.cs');
    expect(def).toContain('rows = list ?? new List<SysLogRow>(),');
    expect(def).toContain('total = (int)Math.Ceiling(records / (double)rows),');
    const route = read('src/app/api/he-thong/route.ts');
    expect(route).toContain('sanitizeHerpSysLogGrid(await getHerpSysLogGrid(keyword, page, rows, ctx))');
    const api = read('src/lib/herp-api.ts');
    expect(api).not.toContain('Math.max(v.records');
    expect(api).not.toContain('rows.filter(');
  });
});
