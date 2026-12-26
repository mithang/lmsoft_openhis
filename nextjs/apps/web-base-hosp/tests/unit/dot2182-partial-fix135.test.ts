import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BasePagedSchema, BaseRowsSchema } from '@/lib/base-api';

/**
 * dot-2182 partial-fix135 (web-base-hosp, verify175): BFF
 * base-api pagedRows/BasePagedSchema bỏ lọc lặng dòng rác
 * (dot-2112/2114), fallback total/page/records (dot-2076) và
 * Math.max tổng/trang giả, fail-closed theo spec trực tiếp
 * HOSP.API BaseController (caller base-bff dispatch catch -> 502,
 * parseBaseEnvelope ném BAD_SCHEMA khi schema fail):
 * - 58 action 'paged' (base-actions): nhánh object chỉ từ
 *   Paged()/EmptyPaged() luôn đủ {rows,total,page,records},
 *   pagination từ Page() (page nguyên >= 1, rows/trang 1..500),
 *   records = tổng bản ghi query phân trang gán
 *   (RepositoryBase/DmnServiceBase QueryWithPage + FindList),
 *   total = Pagination.total (records = 0 <=> total = 0),
 *   records >= rows.length.
 * - Action 'paged' còn lại trả mảng trần IList<entity>/
 *   List<TreeRow object> (GetList/GetTreeGridJson/ItemsData/
 *   SysMedicineAuthority) -> records = rows.length, total = 1 trang (dot-2843),
 *   page = 1 suy ra thật, giữ nguyên.
 * - kind 'rows' dùng chung pagedRows: List<VO/entity/Node>
 *   object (dot-2125).
 * Lệch spec -> lỗi tường minh, không thiếu/rỗng/tổng/trang giả;
 * [] thật, rỗng 0/0, trang vượt cuối giữ nguyên.
 */
describe('dot-2182 web-base-hosp BasePaged/BaseRows fail-closed', () => {
  it('đúng spec giữ nguyên: Paged, EmptyPaged, mảng trần, [] thật, trang vượt cuối', () => {
    expect(
      BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }),
    ).toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 });
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    // Trang vượt cuối: rows rỗng nhưng records/total thật, page > total.
    expect(BasePagedSchema.parse({ rows: [], total: 2, page: 5, records: 41 })).toEqual({
      rows: [],
      total: 2,
      page: 5,
      records: 41,
    });
    // dot-2843: mảng trần nguyên danh sách là 1 trang (total =
    // số trang như Paged()), records = số bản ghi.
    expect(BasePagedSchema.parse([{ a: 1 }, { b: 2 }])).toEqual({
      rows: [{ a: 1 }, { b: 2 }],
      total: 1,
      page: 1,
      records: 2,
    });
    expect(BasePagedSchema.parse([])).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    expect(BaseRowsSchema.parse([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(BaseRowsSchema.parse([])).toEqual([]);
  });

  it('dòng rác -> lỗi cả paged lẫn rows, toàn rác không rỗng giả', () => {
    for (const bad of [null, 'x', 5, true, [1], undefined]) {
      expect(() => BasePagedSchema.parse([{ a: 1 }, bad])).toThrow();
      expect(() =>
        BasePagedSchema.parse({ rows: [bad], total: 1, page: 1, records: 1 }),
      ).toThrow();
      expect(() => BaseRowsSchema.parse([{ a: 1 }, bad])).toThrow();
    }
    expect(() => BasePagedSchema.parse([null, 'x'])).toThrow();
    expect(() => BaseRowsSchema.parse([null, 'x'])).toThrow();
  });

  it('data/rows không đúng shape -> lỗi, không rỗng giả', () => {
    for (const bad of [null, undefined, 'x', 5, true, { a: 1 }]) {
      expect(() => BasePagedSchema.parse(bad)).toThrow();
      expect(() => BaseRowsSchema.parse(bad)).toThrow();
    }
    for (const badRows of [undefined, null, 'x', 5, {}, true]) {
      expect(() =>
        BasePagedSchema.parse({ rows: badRows, total: 0, page: 1, records: 0 }),
      ).toThrow();
    }
  });

  it('total/page/records thiếu/hỏng -> lỗi, không fallback', () => {
    const rows = [{ a: 1 }, { a: 2 }];
    // Thiếu từng trường (Paged luôn đủ 4 trường).
    expect(() => BasePagedSchema.parse({ rows, page: 1, records: 2 })).toThrow();
    expect(() => BasePagedSchema.parse({ rows, total: 1, records: 2 })).toThrow();
    expect(() => BasePagedSchema.parse({ rows, total: 1, page: 1 })).toThrow();
    for (const bad of [null, '2', {}, [], true, -1, 2.5, 1e21, Infinity, NaN]) {
      expect(() =>
        BasePagedSchema.parse({ rows, total: bad, page: 1, records: 2 }),
      ).toThrow();
      expect(() =>
        BasePagedSchema.parse({ rows, total: 1, page: 1, records: bad }),
      ).toThrow();
    }
    for (const badPage of [null, '1', {}, [], true, 0, -1, 1.5, 1e21, Infinity, NaN]) {
      expect(() =>
        BasePagedSchema.parse({ rows, total: 1, page: badPage, records: 2 }),
      ).toThrow();
    }
  });

  it('records < rows.length hoặc records/total mâu thuẫn 0 -> lỗi, không Math.max', () => {
    const rows = [{ a: 1 }, { a: 2 }];
    expect(() =>
      BasePagedSchema.parse({ rows, total: 1, page: 1, records: 1 }),
    ).toThrow();
    expect(() =>
      BasePagedSchema.parse({ rows, total: 0, page: 1, records: 2 }),
    ).toThrow();
    expect(() =>
      BasePagedSchema.parse({ rows: [], total: 1, page: 1, records: 0 }),
    ).toThrow();
    expect(() =>
      BasePagedSchema.parse({ rows, total: 1, page: 1, records: 0 }),
    ).toThrow();
  });

  it('không còn lọc lặng/Math.max trong pagedRows/BasePagedSchema (needle)', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    const seg = src.slice(src.indexOf('const pagedRows'), src.indexOf('export type BasePaged'));
    expect(seg).not.toContain('.filter(');
    expect(seg).not.toContain('Math.max');
    expect(seg).toContain('z.NEVER');
  });
});
