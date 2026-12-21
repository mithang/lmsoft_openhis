import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, toCatalogPage, typedRows } from '@/lib/manage-api';

// dot-2249 (partial-fix201, residual dot-2242/verify241): dao loc
// lang dot-2119 o typedRows (manage-api web-sett, ChargeItem ngoai
// BaseAPI da dong dot-2242). Consumer duy nhat PageDataSchema ->
// getChargeItemPage -> POST /api/BaseData/GetChargeItemPage
// (route /api/danh-muc/phi). Spec .NET truc tiep WebAPI.Manage:
// - BaseDataController.cs:116 GetChargeItemPageAsync
//   BusResult<PageResponseRow<List<SysChargeItemVO>>>; service
//   null -> FAIL (cs:124-127), SUCCESS Data=itemData (cs:128),
//   khong nhanh SUCCESS+Data null.
// - ChargeItemService.cs:74/98/101/149: GetJoinPageList dung tung
//   phan tu `new SysChargeItemVO {...}` roi Adapt
//   PageResponseRow<List<SysChargeItemVO>> — phan tu luon object
//   VO, khong bao gio null/so/chuoi/mang/bool.
// - PageResponse.cs:15 rows la T? chi la khai bao generic;
//   dot-2293 chung minh runtime rows luon List khi SUCCESS nen
//   PageDataSchema bo nullable/optional (xem test dot2293).
// - SysChargeItemVO: sfxmCode/sfxmmc/sfdlCode/py/dw/zfxz/mzzybz/
//   sfbz [Required], dj/zfbl decimal, sfxmId int,
//   ybdm/gg/sccj/dllx string? nullable. Field-level [Required]
//   da siet o dot-2298 (probe 5854 dong zt='1', dw trang that
//   386) — dong {} nay fail-closed, xem test dot2298.
// Dong rac lan dong that la lech spec -> fail-closed (route BFF
// /api/danh-muc/phi tra 502 san co) thay trang thieu dong gia
// thanh cong (total giu nguyen nen rows/total con lech).
// KHONG cham schema tien/don/booking Sett (settapi).
describe('dot-2249 web-sett manage-api typedRows fail-closed (partial-fix201)', () => {
  const good = {
    sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01',
    py: 'P', dw: 'lan', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0',
    sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
  };

  it('ChargeItem page rows: dong rac fail-closed (nullable da dong dot-2293)', () => {
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse([good])).toEqual([
      expect.objectContaining({ sfxmCode: 'A1', dj: 1000, ybdm: null, dllx: null }),
    ]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(pageRows.safeParse([good, badRow]).success, String(badRow)).toBe(false);
      expect(pageRows.safeParse([badRow, good]).success, String(badRow)).toBe(false);
      expect(pageRows.safeParse([badRow]).success, String(badRow)).toBe(false);
    }
  });

  it('rows null/thieu fail-closed o typedRows (dot-2293) + rong that [] giu nguyen', () => {
    expect(typedRows(ChargeItemSchema).safeParse(null).success).toBe(false);
    expect(typedRows(ChargeItemSchema).safeParse(undefined).success).toBe(false);
    expect(typedRows(ChargeItemSchema).parse([])).toEqual([]);
    // Trang vuot cuoi: rows=[] nhung total that giu nguyen.
    expect(toCatalogPage([], 23949, 9999, 20)).toMatchObject({
      rows: [], total: 23949, page: 9999,
    });
    expect(toCatalogPage([], 0, 1, 20)).toMatchObject({ rows: [], total: 0, totalPages: 1 });
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(typedRows(ChargeItemSchema).safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('field-level da siet dot-2298: {} + sai kieu fail-closed, dw trang qua', () => {
    expect(typedRows(ChargeItemSchema).safeParse([
      { sfxmCode: { x: 1 }, dj: 'rac', ybdm: false },
    ]).success).toBe(false);
    expect(typedRows(ChargeItemSchema).safeParse([{}]).success).toBe(false);
    expect(typedRows(ChargeItemSchema).parse([{ ...good, dw: '  ' }])[0]?.dw).toBe('  ');
  });

  it('source-lock: typedRows strict, PageData bo nullable/optional (dot-2293), settapi khong cham', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    expect(manage).not.toContain('Không có dòng dữ liệu hợp lệ');
    expect(manage).not.toContain('typedRows<z.output<T>>(rowSchema).nullable()');
    const settapi = readFileSync(join(process.cwd(), 'src/lib/settapi.ts'), 'utf8');
    expect(settapi).toContain('z.array(z.object({}).passthrough())');
  });
});
