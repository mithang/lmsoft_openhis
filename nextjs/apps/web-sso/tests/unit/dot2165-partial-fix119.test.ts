import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ssoAdminGridState } from '@/lib/sso-admin-shared';

/**
 * dot-2165 partial-fix119 (residual verify158): validator client
 * ssoAdminGridState web-sso van loc dong rac/id rac + fallback
 * total/page/records khi BFF la, du BFF normalizeSsoAdminGrid da
 * fail-closed (dot-2164). Spec BFF ok:true: object
 * {rows: mang dong object id string, total/page/records safe-int,
 * records >= rows.length, records = 0 <=> total = 0}; []+total:0+
 * records:0 rong that, trang vuot cuoi hop le. Lech spec -> null
 * de component hien loi tuong minh, khong rong/thieu/tong gia.
 */
describe('dot-2165 web-sso ssoAdminGridState fail-closed (partial-fix119)', () => {
  it('payload dung spec giu nguyen, rong that + trang vuot cuoi khong loi', () => {
    expect(ssoAdminGridState(
      { rows: [{ id: 'a', account: '000000' }], total: 3, page: 2, records: 41 }, 2,
    )).toEqual({ rows: [{ id: 'a', account: '000000' }], total: 3, page: 2, records: 41 });
    expect(ssoAdminGridState({ rows: [], total: 0, page: 1, records: 0 }, 1))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(ssoAdminGridState({ rows: [], total: 2, page: 5, records: 41 }, 5))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
    // id '' la spec BFF khi upstream thieu id (normalize ?? '').
    expect(ssoAdminGridState({ rows: [{ id: '' }], total: 1, page: 1, records: 1 }, 1))
      .toEqual({ rows: [{ id: '' }], total: 1, page: 1, records: 1 });
  });

  it('raw/rows la -> null, khong rong gia', () => {
    for (const bad of [null, undefined, 'x', 1, true, []]) {
      expect(ssoAdminGridState(bad, 1)).toBeNull();
    }
    for (const badRows of [undefined, null, 'x', 1, {}, true]) {
      expect(ssoAdminGridState({ rows: badRows, total: 0, page: 1, records: 0 }, 1)).toBeNull();
    }
  });

  it('dong rac/id rac -> null, khong loc thanh thieu/rong gia', () => {
    for (const badRow of [null, 'x', 1, true, [1], { id: 7 }, { id: {} }, { id: null }, {}]) {
      expect(ssoAdminGridState(
        { rows: [{ id: 'a' }, badRow], total: 1, page: 1, records: 2 }, 1,
      )).toBeNull();
    }
  });

  it('total/page/records hong hoac mau thuan -> null, khong fallback/tong gia', () => {
    const base = { rows: [{ id: 'a' }], total: 1, page: 1, records: 1 };
    for (const patch of [
      { total: undefined }, { total: null }, { total: '1' }, { total: -1 },
      { total: 1.5 }, { total: Number.POSITIVE_INFINITY }, { total: 1e21 },
      { total: 0 },
      { page: undefined }, { page: null }, { page: 0 }, { page: -1 },
      { page: 2.5 }, { page: '1' }, { page: Number.NaN },
      { records: undefined }, { records: null }, { records: -1 },
      { records: 0.5 }, { records: '1' },
      { records: Number.POSITIVE_INFINITY }, { records: 0 },
    ]) {
      expect(ssoAdminGridState({ ...base, ...patch }, 1)).toBeNull();
    }
    expect(ssoAdminGridState({ rows: [{ id: 'a' }, { id: 'b' }], total: 1, page: 1, records: 1 }, 1))
      .toBeNull();
    expect(ssoAdminGridState({ rows: [], total: 1, page: 1, records: 0 }, 1)).toBeNull();
    expect(ssoAdminGridState({ rows: [], total: 0, page: 1, records: 5 }, 1)).toBeNull();
  });

  it('source-lock: SysLog/Role client qua validator, khong fallback rong/tong', () => {
    const lib = readFileSync(join(process.cwd(), 'src/lib/sso-admin-shared.ts'), 'utf8');
    expect(lib).not.toContain('export function roleTotal');
    expect(lib).toContain('if (records < rows.length) return null;');
    expect(lib).toContain('if ((records === 0) !== (total === 0)) return null;');
    const sysLog = readFileSync(
      join(process.cwd(), 'src/app/quan-tri/nhat-ky/SysLogClient.tsx'), 'utf8');
    expect(sysLog).toContain('ssoAdminGridState<SysLogRow>(data, page)');
    expect(sysLog).toContain('if (!gridState) throw');
    const role = readFileSync(
      join(process.cwd(), 'src/app/quan-tri/vai-tro/RoleClient.tsx'), 'utf8');
    expect(role).toContain('ssoAdminGridState<RoleRow>(raw, wanted)');
    expect(role).toContain("throw new Error('Dữ liệu vai trò trả về không đúng định dạng')");
    expect(role).not.toContain('raw?.rows ?? []');
    expect(role).not.toContain('roleTotal(raw');
  });
});
