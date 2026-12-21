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
// ĐẢO riêng phần BaseAPI catalog (fetchCatalog + SysItem items)
// fail-closed; phần manage-api typedRows giữ nguyên mẫu cũ
// (residual ngoài phạm vi BaseAPI). Spec .NET trực tiếp:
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
describe('dot-2120/2239 web-base-web typed rows: manage loc (residual), catalog BaseAPI fail-closed', () => {
  it('manage typedRows loc dong rac (residual), giu dong that, page rows guard', () => {
    expect(typedRows(MedicineSchema).parse([
      { ypCode: 'A1', ypmc: 'Thuoc' }, null, 5, 'x', [1], true,
    ])).toEqual([expect.objectContaining({ ypCode: 'A1' })]);
    expect(MedicinePageSchema.parse({
      rows: [{ ypCode: 'A1' }, null, 'x'], total: 300,
    })).toMatchObject({ rows: [expect.objectContaining({ ypCode: 'A1' })], total: 300 });
    expect(ChargeItemPageSchema.parse({
      rows: [{ sfxmCode: 'B1', dj: 1000 }, null], total: 23949,
    }).rows).toEqual([expect.objectContaining({ sfxmCode: 'B1', dj: 1000 })]);
    // rows co dong ma 0 hop le / khong phai mang: fail-closed.
    expect(MedicinePageSchema.safeParse({ rows: [null, 5], total: 2 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: 'x', total: 1 }).success).toBe(false);
    expect(MedicinePageSchema.parse({ rows: [], total: 0 }).rows).toEqual([]);
  });
  it('SysItem: dong that + items nullable giu nguyen, thieu type/items rac fail-closed', () => {
    const groups = baseApiTypedRows(SysItemSchema).nullable();
    expect(groups.parse(null)).toBeNull();
    expect(groups.parse([])).toEqual([]);
    expect(groups.parse([
      { type: 'DoctorTitle', items: [{ name: 'BS', code: '1' }] },
      { type: 'OrganizeType', items: null },
      { type: 'Empty', items: [] },
    ])).toEqual([
      expect.objectContaining({
        type: 'DoctorTitle',
        items: [expect.objectContaining({ name: 'BS', code: '1' })],
      }),
      expect.objectContaining({ type: 'OrganizeType', items: null }),
      expect.objectContaining({ type: 'Empty', items: [] }),
    ]);
    for (const junk of [{ items: [] }, null, 5, 'x', { type: 'X', items: [{ name: 'BS' }, null] }]) {
      expect(groups.safeParse([{ type: 'DoctorTitle', items: [] }, junk]).success).toBe(false);
    }
    expect(SysItemSchema.safeParse({ type: 'X', items: { key: 'value' } }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'X', items: [null, 5] }).success).toBe(false);
  });
  it('manage schema: rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of MANAGE_ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}, null])).toHaveLength(1);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('catalog schema qua baseApiTypedRows: rong/object that giu, dong rac fail-closed', () => {
    for (const schema of CATALOG_ROW_SCHEMAS) {
      const rows = baseApiTypedRows(schema).nullable();
      expect(rows.parse(null)).toBeNull();
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}])).toHaveLength(1);
      for (const bad of [undefined, {}, 'x', 5, [null, 5, 'x'], [{}, null]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('khong con z.array strict da guard o manage, catalog giu wiring baseApiTypedRows', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    for (const raw of [
      'z.array(MedicineSchema)', 'z.array(ChargeItemSchema)',
      'z.array(ChargeCategorySchema)', 'z.array(HisDiagnoseSchema)',
      'z.array(SysOrgSchema)',
    ]) expect(manage).not.toContain(raw);
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('baseApiTypedRows(rowSchema).nullable()');
  });
});
