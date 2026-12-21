import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ssoAdminGridState } from '@/lib/sso-admin-grid';

// dot-2132 (partial-fix86) web-mrqc: SsoAdminGrids setGrid tran — spec
// BFF POST /api/sso-admin {ok:true,data:normalizeGrid} rows object
// that, total/page/records int (Pagination.cs). rows khong phai
// mang/dong rac/count am-le-chuoi tung vo render/hien tho, ok
// truthy 'false' qua envelope (mau drugDictPageState dot-2129).

describe('dot-2132 web-mrqc ssoAdminGridState (partial-fix86)', () => {
  it('sai shape -> null (component hien loi, khong rong gia)', () => {
    for (const bad of [null, undefined, 5, 'x', [], {}, { rows: null }, { rows: 'x' }, { total: 3 }]) {
      expect(ssoAdminGridState(bad, 1)).toBeNull();
    }
  });
  it('dong that + count that giu nguyen; dong rac/id rac -> null (dot-2165)', () => {
    // dot-2165 supersede loc/ep id dot-2132: BFF da fail-closed,
    // client lech spec -> null (loi tuong minh), khong thieu gia.
    const st = ssoAdminGridState(
      { rows: [{ id: 'a', account: '000000' }, { id: '' }], total: 3, page: 2, records: 43 },
      1,
    );
    expect(st).toEqual({
      rows: [{ id: 'a', account: '000000' }, { id: '' }],
      total: 3, page: 2, records: 43,
    });
    for (const badRow of [null, 'x', 5, [1], { id: 7 }, { id: {} }, { account: 'x' }]) {
      expect(ssoAdminGridState(
        { rows: [{ id: 'a' }, badRow], total: 1, page: 1, records: 2 }, 1,
      )).toBeNull();
    }
  });
  it('rong that: total/records 0 giu nguyen, page 1', () => {
    expect(ssoAdminGridState({ rows: [], total: 0, page: 1, records: 0 }, 1))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
  it('count am/le/chuoi/NaN/Infinity/1e21/mau thuan -> null (dot-2165)', () => {
    // dot-2165 supersede fallback dot-2132 (Math.max/trang yeu cau/
    // rows.length): count hong khong thanh tong/trang gia.
    for (const bad of [-3, 2.5, '43', Number.NaN, Number.POSITIVE_INFINITY, 1e21, null, undefined]) {
      expect(ssoAdminGridState({ rows: [{ id: 'a' }], total: bad, page: 1, records: 1 }, 2)).toBeNull();
      expect(ssoAdminGridState({ rows: [{ id: 'a' }], total: 1, page: bad, records: 1 }, 2)).toBeNull();
      expect(ssoAdminGridState({ rows: [{ id: 'a' }], total: 1, page: 1, records: bad }, 2)).toBeNull();
    }
    expect(ssoAdminGridState({ rows: [{ id: 'a' }, { id: 'b' }], total: 0, page: 1, records: 0 }, 1))
      .toBeNull();
    expect(ssoAdminGridState({ rows: [], total: 5, page: 0, records: 5 }, 1)).toBeNull();
    // Trang vuot cuoi hop le giu nguyen.
    expect(ssoAdminGridState({ rows: [], total: 2, page: 5, records: 41 }, 5))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
  });
  it('component guard ok===true/gridState, khong setGrid tran, result bool chat', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/SsoAdminGrids.tsx'), 'utf8');
    expect(src).toContain('r.ok && json?.ok === true ? ssoAdminGridState<T>(json.data, page) : null');
    expect(src).toContain('setGrid(gridState)');
    expect(src).not.toContain('setGrid(json.data)');
    expect(src).toContain("r.result === true ? 'Thành công' : r.result === false ? 'Thất bại' : '—'");
  });
  it('zt so rac khong crash trim', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/SsoAdminGrids.tsx'), 'utf8');
    expect(src).toContain("typeof r.zt === 'string' && r.zt.trim() === '1'");
    expect(src).not.toContain('r.zt?.trim()');
  });
});
