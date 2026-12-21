import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  normalizeRole, normalizeRoleGrid, normalizeSysLogGrid,
} from '@/lib/sso-admin-shared';

/**
 * dot-2164 partial-fix118 (residual verify157; mẫu web-mrms
 * dot-2163): normalizeSysLogGrid web-sso nuốt payload lạ thành lưới
 * rỗng/tổng giả, GetRoleGridJson chuyển nguyên raw cho RoleClient
 * tự nuốt (raw?.rows ?? []). Spec gốc SsoAdminController:
 * GetSysLogGridJson rows = list ?? new List, records = count(1),
 * page >= 1, total = ceil(records / rows-trang); GetRoleGridJson
 * rows = List Skip/Take, records = list.Count, page = q.page,
 * total = ceil(records / q.rows) — route chốt page/rows hợp lệ
 * (thiếu mặc định 1/ROLE_PAGE_SIZE, sai 400) nên page echo >= 1.
 * records >= rows.length, records = 0 <=> total = 0. Lệch spec ->
 * ném lỗi để route 502; [] thật + trang vượt cuối giữ nguyên.
 */
describe('dot-2164 web-sso sso-admin grid fail-closed (partial-fix118)', () => {
  it('payload đúng spec giữ nguyên, [] thật + trang vượt cuối không lỗi', () => {
    const g = normalizeSysLogGrid(
      { rows: [{ Id: '1', Account: 'a' }], total: 3, page: 2, records: 41 },
    );
    expect(g).toMatchObject({ total: 3, page: 2, records: 41 });
    expect(g.rows[0]?.account).toBe('a');
    expect(normalizeSysLogGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeRoleGrid({ rows: [], total: 2, page: 5, records: 41 }))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
    const role = normalizeRoleGrid({
      rows: [{ Id: 'r1', Name: 'Quản trị', Code: 'ADMIN', px: 1, zt: '1', OrganizeId: 'org1' }],
      total: 1, page: 1, records: 1,
    });
    expect(role.rows[0]).toMatchObject({ id: 'r1', name: 'Quản trị', organizeId: 'org1' });
    // RoleClient normalizeRole lại trên dòng đã normalize: idempotent.
    expect(normalizeRole(role.rows[0])).toEqual(role.rows[0]);
  });

  it('raw/rows/dòng rác -> ném lỗi cả SysLog lẫn Role, không rỗng giả', () => {
    for (const fn of [normalizeSysLogGrid, normalizeRoleGrid]) {
      for (const bad of [null, undefined, 'x', 1, true, []]) {
        expect(() => fn(bad)).toThrow('không đúng định dạng');
      }
      for (const badRows of [undefined, null, 'x', 1, {}, true]) {
        expect(() => fn({ rows: badRows, total: 0, page: 1, records: 0 }))
          .toThrow('không đúng định dạng');
      }
      for (const badRow of [null, 'x', 1, true, [1]]) {
        expect(() => fn({ rows: [{ Id: '1' }, badRow], total: 1, page: 1, records: 2 }))
          .toThrow('không đúng định dạng');
      }
    }
  });

  it('total/page/records hỏng hoặc mâu thuẫn -> ném lỗi, không fallback/tổng giả', () => {
    const base = { rows: [{ Id: '1' }], total: 1, page: 1, records: 1 };
    for (const patch of [
      { total: undefined }, { total: null }, { total: '1' }, { total: -1 },
      { total: 1.5 }, { total: Number.POSITIVE_INFINITY }, { total: 1e21 },
      { total: 0 },
      { page: undefined }, { page: null }, { page: 0 }, { page: 2.5 },
      { page: '1' }, { page: Number.NaN },
      { records: undefined }, { records: null }, { records: -1 },
      { records: 0.5 }, { records: '1' }, { records: Number.POSITIVE_INFINITY },
      { records: 0 },
    ]) {
      expect(() => normalizeSysLogGrid({ ...base, ...patch })).toThrow('không đúng định dạng');
      expect(() => normalizeRoleGrid({ ...base, ...patch })).toThrow('không đúng định dạng');
    }
    expect(() => normalizeRoleGrid({ rows: [{}, {}], total: 1, page: 1, records: 1 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeSysLogGrid({ rows: [], total: 1, page: 1, records: 0 }))
      .toThrow('không đúng định dạng');
  });

  it('source-lock: route normalize cả 2 grid + chốt page/rows Role, catch 502', () => {
    const lib = readFileSync(join(process.cwd(), 'src/lib/sso-admin-shared.ts'), 'utf8');
    expect(lib).toContain("new Error('Dữ liệu lưới trả về không đúng định dạng')");
    expect(lib).not.toContain('Array.isArray(r.rows) ? r.rows : []');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/quan-tri/sso-admin/route.ts'), 'utf8');
    expect(route).toContain('normalizeSysLogGrid(raw)');
    expect(route).toContain('normalizeRoleGrid(raw)');
    expect(route).toContain('params.page ?? 1');
    expect(route).toContain('params.rows ?? ROLE_PAGE_SIZE');
    expect(route).toContain('{ status: 502 }');
  });
});
