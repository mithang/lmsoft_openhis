import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DepartmentSchema } from '@/lib/catalog';
import { ChargeItemSchema, typedRows } from '@/lib/manage-api';

// dot-2120 (partial-fix75) loc dong rac — dot-2238 (partial-fix190)
// DAO rieng phan BaseAPI catalog Department fail-closed (spec
// GetsysDepartList List<SysDepartmentEntity>); phan manage-api
// typedRows giu nguyen mau cu (residual ngoai pham vi BaseAPI).
// Spec .NET truc tiep:
// - BaseDataController.GetChargeItemPage
//   BusResult<PageResponseRow<List<SysChargeItemVO>>> (rows long,
//   PageDataSchema generic trong manage-api).
// - HIS.BaseAPI OrgServiceController.GetsysDepartList
//   BusResult<List<SysDepartmentEntity>> (catalog-api getDepartList).
describe('dot-2120 web-mrms typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('ChargeItem page rows loc dong rac (manage residual), Department fail-closed, nullable giu null', () => {
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse(undefined)).toBeUndefined();
    expect(pageRows.parse([{ sfxmCode: 'A1', dj: 1000 }, null, 5, 'x', [1]]))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000 })]);
    const depts = baseApiTypedRows(DepartmentSchema).nullable();
    expect(depts.parse(null)).toBeNull();
    expect(depts.parse([])).toEqual([]);
    expect(depts.parse([{ code: 'KS01', name: 'Khoa' }, {}]))
      .toEqual([expect.objectContaining({ code: 'KS01' }), expect.anything()]);
    for (const junk of [null, true, 5, 'x', [1]]) {
      expect(depts.safeParse([{ code: 'KS01' }, junk]).success).toBe(false);
    }
  });
  it('rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of [ChargeItemSchema, DepartmentSchema]) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}, null])).toHaveLength(1);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('khong con z.array strict da guard', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).not.toContain('z.array(rowSchema)');
    expect(manage).toContain('typedRows<z.output<T>>(rowSchema).nullable().optional()');
    const catalogApi = readFileSync(join(process.cwd(), 'src/lib/catalog-api.ts'), 'utf8');
    expect(catalogApi).not.toContain('z.array(DepartmentSchema)');
    expect(catalogApi).toContain('baseApiTypedRows(DepartmentSchema).nullable()');
  });
});
