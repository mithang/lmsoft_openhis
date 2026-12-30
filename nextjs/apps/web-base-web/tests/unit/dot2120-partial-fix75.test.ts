import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  CashPaySchema, DepartSchema, DutyStaffSchema, FailedCodeMessageSchema,
  MajorClassSchema, NationSchema, NationalitySchema, PatiAreaSchema,
  PatientNatureSchema, StaffDutySchema, SysItemSchema, WardDeptRelationSchema,
} from '@/lib/catalog';
import {
  ChargeCategorySchema, ChargeItemPageSchema, ChargeItemSchema, HisDiagnoseSchema,
  MedicinePageSchema, MedicineSchema, SysOrgSchema, typedRows,
} from '@/lib/manage-api';

// dot-2120 (partial-fix75) lọc dòng rác — dot-2239 (partial-fix191)
// đảo BaseAPI catalog, dot-2245 (partial-fix197) đảo nốt manage-api
// typedRows sang fail-closed. Spec .NET trực tiếp:
// - BaseDataController List<SysChargeCategoryVO/SysMedicineVVO> +
//   PageResponseRow<List<SysMedicineVVO/SysChargeItemVO>> (rows),
//   LISController List<HisDiagnoseEntity>, SysOrgController
//   List<SysOrgIndexVo>.
// - HIS.BaseAPI OrgService/SystemController List<SysDepartmentEntity/
//   SysNationVEntity/SysNationalityVEntity/SysStaffDutyComplexVEntity/
//   SysDutyStaffVO/SysWardVEntity/SysDepartmentWardRelationVO/
//   SysChargeCategoryVEntity/SysPatientNatureEntity/
//   SysCashPaymentModelEntity/SysFailedCodeMessageMappEntity/
//   SysItemExtendVO(+Items List<SysItemDetailVO>)/AuthAppVO>
//   (catalog fetchCatalog + SysItem items long).
const MANAGE_ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  MedicineSchema, ChargeCategorySchema, ChargeItemSchema, HisDiagnoseSchema,
  SysOrgSchema,
];
const CATALOG_ROW_SCHEMAS: Array<Parameters<typeof baseApiTypedRows>[0]> = [
  DepartSchema, NationSchema, NationalitySchema,
  PatientNatureSchema, StaffDutySchema, DutyStaffSchema, PatiAreaSchema,
  WardDeptRelationSchema, MajorClassSchema, CashPaySchema, FailedCodeMessageSchema,
];
describe('dot-2120/2239/2245 web-base-web typed rows: manage + catalog BaseAPI fail-closed', () => {
  it('manage typedRows dong that giu nguyen, dong rac fail-closed (dot-2245)', () => {
    expect(typedRows(MedicineSchema).parse([
      { ypCode: 'A1', ypmc: 'Thuoc' },
    ])).toEqual([expect.objectContaining({ ypCode: 'A1' })]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(typedRows(MedicineSchema).safeParse([{ ypCode: 'A1' }, junk]).success).toBe(false);
    }
    expect(MedicinePageSchema.parse({
      rows: [{ ypCode: 'A1' }], total: 300,
    })).toMatchObject({ rows: [expect.objectContaining({ ypCode: 'A1' })], total: 300 });
    expect(ChargeItemPageSchema.parse({
      rows: [{ sfxmCode: 'B1', dj: 1000 }], total: 23949,
    }).rows).toEqual([expect.objectContaining({ sfxmCode: 'B1', dj: 1000 })]);
    expect(MedicinePageSchema.safeParse({ rows: [{ ypCode: 'A1' }, null], total: 300 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: [{ sfxmCode: 'B1' }, 'x'], total: 23949 }).success).toBe(false);
    expect(MedicinePageSchema.safeParse({ rows: [null, 5], total: 2 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: 'x', total: 1 }).success).toBe(false);
    expect(MedicinePageSchema.parse({ rows: [], total: 0 }).rows).toEqual([]);
  });
  it('SysItem: dong that giu nguyen, thieu type/items null/rac fail-closed (vong 28 S5)', () => {
    // dot-2282: top-level null lech spec (GetItemDetailsList List
    // SUCCESS vo dieu kien) -> fail. Vong 28 S5: items luon mang
    // ToList, muc con zt='1' do service loc.
    const groups = baseApiTypedRows(SysItemSchema);
    expect(groups.safeParse(null).success).toBe(false);
    expect(groups.parse([])).toEqual([]);
    expect(groups.parse([
      { type: 'DoctorTitle', items: [{ name: 'BS', code: '1', zt: '1' }] },
      { type: 'OrganizeType', items: [{ name: 'Benh vien', code: '1', zt: '1' }] },
      { type: 'Empty', items: [] },
    ])).toEqual([
      expect.objectContaining({
        type: 'DoctorTitle',
        items: [expect.objectContaining({ name: 'BS', code: '1' })],
      }),
      expect.objectContaining({ type: 'OrganizeType', items: [expect.objectContaining({ code: '1', zt: '1' })] }),
      expect.objectContaining({ type: 'Empty', items: [] }),
    ]);
    for (const junk of [{ items: [] }, null, 5, 'x', { type: 'X', items: [{ name: 'BS' }, null] }]) {
      expect(groups.safeParse([{ type: 'DoctorTitle', items: [] }, junk]).success).toBe(false);
    }
    expect(SysItemSchema.safeParse({ type: 'X', items: { key: 'value' } }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'X', items: [null, 5] }).success).toBe(false);
  });
  it('manage schema: rong/object that giu, dong rac fail-closed (dot-2245)', () => {
    for (const schema of MANAGE_ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}])).toHaveLength(1);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x'], [{}, null]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('catalog schema qua baseApiTypedRows: rong/object that giu, dong rac fail-closed', () => {
    for (const schema of CATALOG_ROW_SCHEMAS) {
      // dot-2282: fetchCatalog bo .nullable() — Data=null+SUCCESS
      // lech spec 13 endpoint List, khong con rong gia.
      const rows = baseApiTypedRows(schema);
      expect(rows.safeParse(null).success).toBe(false);
      expect(rows.parse([])).toEqual([]);
      // dot-2315/vòng 21 S5/vòng 23 S4/vòng 24 S4/vòng 25 S5/
      // vòng 26 S5b/vòng 27 S4/vòng 28 S5: mọi schema catalog
      // (kể cả FailedCodeMessage cuối cùng) đã siết field-level
      // — dòng {} lệch spec entity fail-closed.
      if (
        schema === DepartSchema || schema === NationSchema ||
        schema === NationalitySchema || schema === PatiAreaSchema ||
        schema === WardDeptRelationSchema || schema === MajorClassSchema ||
        schema === PatientNatureSchema || schema === CashPaySchema ||
        schema === StaffDutySchema || schema === DutyStaffSchema ||
        schema === FailedCodeMessageSchema
      ) {
        expect(rows.safeParse([{}]).success).toBe(false);
      } else {
        expect(rows.parse([{}])).toHaveLength(1);
      }
      for (const bad of [undefined, {}, 'x', 5, [null, 5, 'x'], [{}, null]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('manage typedRows strict z.array(rowSchema), catalog giu wiring baseApiTypedRows', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('flatMap');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    expect(catalog).not.toContain('rows ?? []');
  });
});
