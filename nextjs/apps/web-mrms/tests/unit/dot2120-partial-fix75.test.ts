import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DepartmentSchema } from '@/lib/catalog';
import { ChargeItemSchema, typedRows } from '@/lib/manage-api';

// dot-2120 (partial-fix75) loc dong rac — dot-2238 (partial-fix190)
// DAO rieng phan BaseAPI catalog Department fail-closed (spec
// GetsysDepartList List<SysDepartmentEntity>); dot-2246
// (partial-fix198) DAO tiep phan manage-api typedRows ChargeItem
// fail-closed (spec GetChargeItemPage o test dot2246).
// Spec .NET truc tiep:
// - BaseDataController.GetChargeItemPage
//   BusResult<PageResponseRow<List<SysChargeItemVO>>> (rows long,
//   PageDataSchema generic trong manage-api).
// - HIS.BaseAPI OrgServiceController.GetsysDepartList
//   BusResult<List<SysDepartmentEntity>> (catalog-api getDepartList).
describe('dot-2120 web-mrms typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('ChargeItem page rows fail-closed (dot-2246), Department fail-closed strict (dot-2290)', () => {
    // dot-2292: PageDataSchema bo .nullable().optional() — rows
    // null/thieu lech spec (rows luon List khi SUCCESS) nen fail.
    const pageRows = typedRows(ChargeItemSchema);
    expect(pageRows.safeParse(null).success).toBe(false);
    expect(pageRows.safeParse(undefined).success).toBe(false);
    // dot-2297: dong phai du field [Required] moi qua (fixture du).
    const goodRow = {
      sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01',
      py: 'P', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0', sfbz: '1',
    };
    expect(pageRows.parse([goodRow]))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000 })]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(pageRows.safeParse([goodRow, junk]).success).toBe(false);
    }
    // dot-2290: catalog Department bỏ .nullable() — Data=null+SUCCESS
    // lệch spec GetsysDepartList (List luôn, rỗng thật []) nên fail.
    const depts = baseApiTypedRows(DepartmentSchema);
    expect(depts.safeParse(null).success).toBe(false);
    expect(depts.parse([])).toEqual([]);
    // dot-2299: dong khoa phai du field NOT NULL; {} fail-closed.
    const goodDept = {
      id: 'dept-1', code: 'KS01', name: 'Khoa', organizeId: 'org-1',
      topOrganizeId: 'top-1', zt: '1', mzzybz: 0, yjbz: false,
      // dot-2326: creatorCode/createTime NOT NULL theo spec entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    };
    expect(depts.parse([goodDept]))
      .toEqual([expect.objectContaining({ code: 'KS01' })]);
    expect(depts.safeParse([goodDept, {}]).success).toBe(false);
    for (const junk of [null, true, 5, 'x', [1]]) {
      expect(depts.safeParse([goodDept, junk]).success).toBe(false);
    }
  });
  it('rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    // dot-2299: tach hai schema (field bat buoc lam union khong
    // con suy luan chung duoc o typedRows generic).
    for (const rows of [typedRows(ChargeItemSchema), typedRows(DepartmentSchema)]) {
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse([{}, null]).success).toBe(false);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
    // dot-2297: ChargeItem {} fail-closed (field [Required]);
    // dot-2299: Department {} cung fail-closed (field NOT NULL).
    expect(typedRows(ChargeItemSchema).safeParse([{}]).success).toBe(false);
    expect(typedRows(DepartmentSchema).safeParse([{}]).success).toBe(false);
  });
  it('typedRows strict z.array(rowSchema) (dot-2246), catalog giu baseApiTypedRows', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    // dot-2292: strict, khong con .nullable().optional()/rows ?? [].
    expect(manage).toContain('rows: typedRows<z.output<T>>(rowSchema),');
    expect(manage).not.toContain('typedRows<z.output<T>>(rowSchema).nullable()');
    expect(manage).not.toContain('data.rows ?? []');
    const catalogApi = readFileSync(join(process.cwd(), 'src/lib/catalog-api.ts'), 'utf8');
    expect(catalogApi).not.toContain('z.array(DepartmentSchema)');
    // dot-2290: strict, không còn .nullable()/rows ?? [].
    expect(catalogApi).toContain('baseApiTypedRows(DepartmentSchema)');
    expect(catalogApi).not.toContain('baseApiTypedRows(DepartmentSchema).nullable()');
    expect(catalogApi).not.toContain('rows ?? []');
  });
});
