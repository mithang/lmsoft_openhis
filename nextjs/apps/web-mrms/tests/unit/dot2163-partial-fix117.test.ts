import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeGrid, normalizeRole, normalizeSysLog } from '@/lib/sso-admin';

/**
 * dot-2163 partial-fix117 (verify157): sso-admin normalizeGrid
 * web-mrms nuốt payload lạ thành lưới rỗng/tổng giả (rowsRaw
 * Array.isArray ? rows : [] + lọc dòng rác + count lùi fallback +
 * Math.max records). Spec gốc SsoAdminController.GetRoleGridJson /
 * GetSysLogGridJson: BusResult<RoleGridResult|SysLogGridResult>,
 * rows luôn List entity (rỗng thật khi không có dữ liệu),
 * records = tổng sau lọc >= rows.length, total =
 * ceil(records / cỡ trang) (0 khi records 0), page >= 1 do BFF
 * luôn gửi page/rows hợp lệ; api-client chỉ trả data khi code
 * 10000. Lệch spec -> ném lỗi để route 502 tường minh, [] thật
 * giữ nguyên.
 */
describe('dot-2163 web-mrms sso-admin normalizeGrid fail-closed (partial-fix117)', () => {
  it('payload đúng spec giữ nguyên, [] thật total/records 0 không lỗi', () => {
    const g = normalizeGrid(
      { rows: [{ Id: '1', Account: 'a' }], total: 3, page: 2, records: 41 },
      normalizeSysLog,
    );
    expect(g).toMatchObject({ total: 3, page: 2, records: 41 });
    expect(g.rows[0]?.account).toBe('a');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, normalizeRole))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    // Trang vượt cuối: rows rỗng nhưng records/total thật, page > total.
    expect(normalizeGrid({ rows: [], total: 2, page: 5, records: 41 }, normalizeRole))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
  });

  it('raw/rows lạ -> ném lỗi, không lưới rỗng giả', () => {
    for (const bad of [null, undefined, 'x', 1, true, []]) {
      expect(() => normalizeGrid(bad, normalizeRole)).toThrow('không đúng định dạng');
    }
    for (const badRows of [undefined, null, 'x', 1, {}, true]) {
      expect(() => normalizeGrid(
        { rows: badRows, total: 0, page: 1, records: 0 }, normalizeRole,
      )).toThrow('không đúng định dạng');
    }
  });

  it('dòng rác -> ném lỗi, không lọc thành thiếu/rỗng giả', () => {
    for (const badRow of [null, 'x', 1, true, [1]]) {
      expect(() => normalizeGrid(
        { rows: [{ Id: '1', Name: 'r' }, badRow], total: 1, page: 1, records: 2 },
        normalizeRole,
      )).toThrow('không đúng định dạng');
    }
  });

  it('total/page/records hỏng hoặc mâu thuẫn -> ném lỗi, không fallback/tổng giả', () => {
    const base = { rows: [{ Id: '1' }], total: 1, page: 1, records: 1 };
    for (const patch of [
      { total: undefined }, { total: null }, { total: '1' }, { total: -1 },
      { total: 1.5 }, { total: Number.POSITIVE_INFINITY }, { total: 1e21 },
      { total: 0 }, // records 1 mà total 0
      { page: undefined }, { page: null }, { page: 0 }, { page: 2.5 },
      { page: '1' }, { page: Number.NaN },
      { records: undefined }, { records: null }, { records: -1 },
      { records: 0.5 }, { records: '1' }, { records: Number.POSITIVE_INFINITY },
      { records: 0 }, // records < rows.length và total 1
    ]) {
      expect(() => normalizeGrid({ ...base, ...patch }, normalizeRole))
        .toThrow('không đúng định dạng');
    }
    // records nhỏ hơn số dòng thật, total > 0 cạnh records 0.
    expect(() => normalizeGrid(
      { rows: [{}, {}], total: 1, page: 1, records: 1 }, (r) => r,
    )).toThrow('không đúng định dạng');
    expect(() => normalizeGrid(
      { rows: [], total: 1, page: 1, records: 0 }, normalizeRole,
    )).toThrow('không đúng định dạng');
  });

  it('source-lock: normalizeGrid ném lỗi, route catch thành 502 (không ok:true rỗng giả)', () => {
    const lib = readFileSync(join(process.cwd(), 'src/lib/sso-admin.ts'), 'utf8');
    expect(lib).toContain("new Error('Dữ liệu lưới trả về không đúng định dạng')");
    expect(lib).not.toContain('Array.isArray(r.rows) ? r.rows : []');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/sso-admin/route.ts'), 'utf8');
    expect(route).toContain('normalizeGrid(raw, normalizeSysLog)');
    expect(route).toContain('normalizeGrid(raw, normalizeRole)');
    expect(route).toContain('{ status: 502 }');
  });
});
