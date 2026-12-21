import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, toCatalogPage, typedRows } from '@/lib/manage-api';

// dot-2246 (partial-fix198, residual verify238): dao loc lang
// dot-2120 o typedRows (manage-api web-mrms, ngoai BaseAPI da
// dong dot-2238). Spec .NET truc tiep WebAPI.Manage:
// - BaseDataController.cs:116 GetChargeItemPageAsync
//   BusResult<PageResponseRow<List<SysChargeItemVO>>>; service
//   null -> FAIL (cs:124-127), SUCCESS Data=itemData (cs:128).
// - ChargeItemService.cs:74/101/149: GetJoinPageList dung tung
//   phan tu `new SysChargeItemVO {...}` roi Adapt
//   PageResponseRow<List<SysChargeItemVO>> — phan tu luon object
//   VO, khong bao gio null/so/chuoi/mang/bool.
// - PageResponse.cs:15 rows la T? (khai bao generic) — dot-2292
//   chung minh runtime rows luon List khi SUCCESS, PageDataSchema
//   bo .nullable().optional() + invariant rows/total (test
//   dot2292); typedRows tu no van strict z.array.
// - SysChargeItemVO: sfxmCode/sfxmmc/sfdlCode/py/dw/zfxz/mzzybz/
//   sfbz [Required], dj/zfbl decimal, sfxmId int,
//   ybdm/gg/sccj/dllx string? nullable. Field-level siet o
//   dot-2297 (test dot2297): dong {} / sai kieu nay fail-closed.
// Dong rac lan dong that la lech spec -> fail-closed (route BFF
// /api/danh-muc/phi tra 502 san co) thay trang thieu dong gia
// thanh cong (total giu nguyen nen rows/total con lech).
describe('dot-2246 web-mrms manage-api typedRows fail-closed (partial-fix198)', () => {
  const good = {
    sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01',
    py: 'P', dw: 'lan', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0',
    sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
  };

  it('ChargeItem page rows: dong rac fail-closed, field nullable giu null', () => {
    const pageRows = typedRows(ChargeItemSchema);
    expect(pageRows.parse([good])).toEqual([
      expect.objectContaining({ sfxmCode: 'A1', dj: 1000, ybdm: null, dllx: null }),
    ]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(pageRows.safeParse([good, badRow]).success, String(badRow)).toBe(false);
      expect(pageRows.safeParse([badRow, good]).success, String(badRow)).toBe(false);
      expect(pageRows.safeParse([badRow]).success, String(badRow)).toBe(false);
    }
  });

  it('rows null/thieu fail-closed o typedRows (dot-2292) + rong that [] giu nguyen', () => {
    const pageRows = typedRows(ChargeItemSchema);
    expect(pageRows.safeParse(null).success).toBe(false);
    expect(pageRows.safeParse(undefined).success).toBe(false);
    expect(pageRows.parse([])).toEqual([]);
    // Trang vuot cuoi: rows=[] nhung total that giu nguyen.
    expect(toCatalogPage([], 23949, 9999, 20)).toMatchObject({
      rows: [], total: 23949, page: 9999,
    });
    expect(toCatalogPage([], 0, 1, 20)).toMatchObject({ rows: [], total: 0, totalPages: 1 });
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(typedRows(ChargeItemSchema).safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('dot-2297 siet field: {} + sai kieu fail-closed (truoc nuot null)', () => {
    expect(typedRows(ChargeItemSchema)
      .safeParse([{ sfxmCode: { x: 1 }, dj: 'rac', ybdm: false }]).success).toBe(false);
    expect(typedRows(ChargeItemSchema).safeParse([{}]).success).toBe(false);
    // Nullable that (ybdm/dllx null, dw trang) van qua o dong du field.
    expect(typedRows(ChargeItemSchema).parse([{ ...good, dw: '  ' }]))
      .toEqual([expect.objectContaining({ dw: '  ', ybdm: null, dllx: null })]);
  });

  it('source-lock: typedRows strict z.array(rowSchema), PageData strict (dot-2292)', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    expect(manage).not.toContain('Không có dòng dữ liệu hợp lệ');
    expect(manage).toContain('rows: typedRows<z.output<T>>(rowSchema),');
    expect(manage).not.toContain('typedRows<z.output<T>>(rowSchema).nullable()');
  });
});
