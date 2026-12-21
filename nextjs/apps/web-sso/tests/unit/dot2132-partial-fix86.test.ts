import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ssoAdminGridState } from '@/lib/sso-admin-shared';

// dot-2132 (partial-fix86) web-sso: SysLogClient setGrid tran — spec
// BFF POST /api/quan-tri/sso-admin GetSysLogGridJson tra
// {ok:true,data:normalizeSysLogGrid} rows object that,
// total/page/records int. data rac/count am-le tung vo render/hien
// tho, envelope ok truthy qua (mau drugDictPageState dot-2129).

describe('dot-2132 web-sso ssoAdminGridState (partial-fix86)', () => {
  it('sai shape -> null (component hien loi, khong rong gia)', () => {
    for (const bad of [null, undefined, 5, 'x', [], {}, { rows: null }, { rows: 'x' }, { total: 3 }]) {
      expect(ssoAdminGridState(bad, 1)).toBeNull();
    }
  });
  it('loc dong rac, giu dong that + id chuan hoa; count that giu nguyen', () => {
    const st = ssoAdminGridState(
      { rows: [null, 'x', 5, [1], { id: 'a', account: '000000' }, { id: 7 }, { id: {} }], total: 3, page: 2, records: 43 },
      1,
    );
    expect(st).toEqual({
      rows: [{ id: 'a', account: '000000' }, { id: '7' }, { id: '' }],
      total: 3, page: 2, records: 43,
    });
  });
  it('rong that: total/records 0 giu nguyen, page 1', () => {
    expect(ssoAdminGridState({ rows: [], total: 0, page: 1, records: 0 }, 1))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
  it('count am/le/chuoi/NaN/Infinity/1e21 -> lui an toan, records >= dong that', () => {
    for (const bad of [-3, 2.5, '43', Number.NaN, Number.POSITIVE_INFINITY, 1e21, null]) {
      const st = ssoAdminGridState({ rows: [{ id: 'a' }], total: bad, page: bad, records: bad }, 2);
      expect(st).toMatchObject({ total: 1, page: 2, records: 1 });
    }
    expect(ssoAdminGridState({ rows: [{}, {}], total: 0, page: 1, records: 0 }, 1))
      .toMatchObject({ total: 1, records: 2 });
    expect(ssoAdminGridState({ rows: [], total: 5, page: 0, records: 5 }, 0))
      .toMatchObject({ total: 5, page: 1, records: 5 });
  });
  it('SysLogClient guard gridState + ssoAdmin envelope ok===true', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/quan-tri/nhat-ky/SysLogClient.tsx'), 'utf8');
    expect(src).toContain('ssoAdminGridState<SysLogRow>(data, page)');
    expect(src).toContain('setGrid(gridState)');
    expect(src).not.toContain('setGrid(data)');
    expect(src).toContain("r.result === true ? 'Thành công' : r.result === false ? 'Thất bại' : '—'");
    const client = readFileSync(join(process.cwd(), 'src/lib/sso-admin-client.ts'), 'utf8');
    expect(client).toContain('json.ok !== true');
  });
});
