import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeRows } from '@/components/BaseCrudClient';
import { browsePageState } from '@/components/ServerPagedBrowse';

const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');

/**
 * dot-2173 partial-fix126 (residual verify165): browsePageState +
 * normalizeRows web-base-web van theo mau loc-dong/fallback-total/
 * Math.max cu, chua theo fail-closed dot-2163..2172 (usersPageState
 * base-web dot-2169).
 *
 * Spec browse: BFF GET /api/danh-muc/thuoc + /hang-muc-thu-phi
 * ok:true luon data=page.rows (manage-api Medicine/ChargeItemPageSchema
 * rows typedRows dong object, total zod int().nonnegative()); .NET
 * SysMedicineService.GetMedicinePage/ChargeItemService.GetChargeItemPage
 * PageResponseRow<List<VO>> {rows lat trang, total int dem toan bo}
 * nen total >= rows.length, []+0 rong that, []+total>0 trang vuot cuoi.
 *
 * Spec normalizeRows: moi listAction BaseCrud kind 'paged'
 * (lib/base-actions.ts) nen BFF /api/base BasePagedSchema ok:true chi
 * data null (upstream null = rong that) hoac {rows dong object[],
 * total int>=0 tong trang, page int>=1, records int>=rows.length
 * tong ban ghi}; .NET BaseController.Paged {rows,total=Pagination.total
 * tong trang,page,records=Pagination.records tong ban ghi}, tree-grid/
 * Rehab mang phang duoc BFF goi cung dang paged. Lech spec -> null de
 * caller hien loi tuong minh, khong loc/fallback/Math.max thanh
 * rong/thieu/tong gia; dung spec (ke ca rong that) giu nguyen.
 */
describe('dot-2173 web-base-web browsePageState fail-closed (partial-fix126)', () => {
  it('payload dung spec giu nguyen, rong that + trang vuot cuoi khong loi', () => {
    expect(browsePageState([{ ypCode: 'a' }, { ypCode: 'b' }], 300)).toEqual({
      rows: [{ ypCode: 'a' }, { ypCode: 'b' }],
      total: 300,
    });
    expect(browsePageState([{ sfxmCode: 'a' }], 1)).toEqual({
      rows: [{ sfxmCode: 'a' }],
      total: 1,
    });
    expect(browsePageState([], 0)).toEqual({ rows: [], total: 0 });
    expect(browsePageState([], 23949)).toEqual({ rows: [], total: 23949 });
  });

  it('data la -> null, khong rong gia', () => {
    for (const bad of [null, undefined, 'x', 1, true, {}]) {
      expect(browsePageState(bad, 0)).toBeNull();
    }
  });

  it('dong rac -> null, khong loc thanh thieu/rong gia', () => {
    for (const badRow of [null, 'x', 1, true, [{ ypCode: 'b' }]]) {
      expect(browsePageState([{ ypCode: 'a' }, badRow], 300)).toBeNull();
      expect(browsePageState([badRow], 1)).toBeNull();
    }
  });

  it('total hong hoac < dong that -> null, khong fallback/Math.max tong gia', () => {
    for (const bad of [undefined, null, '300', 2.5, -1, Number.NaN, Number.POSITIVE_INFINITY, 1e21, true, {}]) {
      expect(browsePageState([{ ypCode: 'a' }], bad)).toBeNull();
    }
    expect(browsePageState([{ ypCode: 'a' }, { ypCode: 'b' }], 1)).toBeNull();
    expect(browsePageState([{ ypCode: 'a' }], 0)).toBeNull();
  });
});

describe('dot-2173 web-base-web normalizeRows fail-closed (partial-fix126)', () => {
  it('payload dung spec giu nguyen, rong that + trang vuot cuoi khong loi', () => {
    expect(normalizeRows({ rows: [{ Id: '1' }, { Id: '2' }], total: 13, page: 1, records: 250 }))
      .toEqual({ rows: [{ Id: '1' }, { Id: '2' }], total: 250 });
    expect(normalizeRows({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0 });
    expect(normalizeRows({ rows: [], total: 13, page: 99, records: 250 }))
      .toEqual({ rows: [], total: 250 });
    expect(normalizeRows(null)).toEqual({ rows: [], total: 0 });
    expect(normalizeRows([])).toEqual({ rows: [], total: 0 });
    expect(normalizeRows([{ Id: '1' }, { Id: '2' }]))
      .toEqual({ rows: [{ Id: '1' }, { Id: '2' }], total: 2 });
  });

  it('data la/object cay/object loi -> null, khong rong/dong gia', () => {
    for (const bad of [undefined, 'x', 1, true, {}, { error: 'x' }, { message: 'x' },
      { children: [{ Id: '1' }] }, { Id: '1', entityJson: '{"Id":"1"}' },
      { rows: 'x', records: 1 }, { rows: null, records: 0 }]) {
      expect(normalizeRows(bad)).toBeNull();
    }
  });

  it('dong rac -> null, khong loc thanh thieu/rong gia', () => {
    for (const badRow of [null, 'x', 1, true, [{ Id: '2' }]]) {
      expect(normalizeRows([{ Id: '1' }, badRow])).toBeNull();
      expect(normalizeRows({ rows: [{ Id: '1' }, badRow], records: 25 })).toBeNull();
    }
  });

  it('records thieu/hong/< dong that -> null, khong muon total trang/fallback/Math.max', () => {
    const rows = [{ Id: '1' }, { Id: '2' }];
    expect(normalizeRows({ rows })).toBeNull();
    expect(normalizeRows({ rows, total: 13, page: 1 })).toBeNull();
    for (const bad of [undefined, null, '25', 2.5, -1, Number.NaN, Number.POSITIVE_INFINITY, 1e21, true, {}]) {
      expect(normalizeRows({ rows, records: bad })).toBeNull();
    }
    expect(normalizeRows({ rows, records: 1 })).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }], records: 0 })).toBeNull();
  });

  it('total trang/page co mat ma hong -> null', () => {
    const rows = [{ Id: '1' }];
    for (const bad of ['13', 1.5, -1, Number.NaN, null, true]) {
      expect(normalizeRows({ rows, records: 250, total: bad })).toBeNull();
    }
    for (const bad of ['1', 0, 1.5, -1, Number.NaN, null, true]) {
      expect(normalizeRows({ rows, records: 250, page: bad })).toBeNull();
    }
  });
});

describe('dot-2173 wire caller loi tuong minh', () => {
  it('ServerPagedBrowse/BaseCrudClient throw khi validator null, het loc/fallback', () => {
    const browse = read('src/components/ServerPagedBrowse.tsx');
    expect(browse).toContain(
      "if (!pageState) throw new Error('Dữ liệu danh mục trả về không đúng định dạng');");
    expect(browse).not.toContain('Math.max(total, rows.length)');
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain(
      "if (!norm) throw new Error('Dữ liệu danh mục trả về không đúng định dạng');");
    expect(crud).not.toContain('Math.max(total, rows.length)');
    expect(crud).not.toContain('const walk =');
  });
});
