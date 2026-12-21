import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  DepartSchema, DutyStaffSchema, NationSchema, NationalitySchema, StaffDutySchema,
  SysItemDetailSchema, SysItemGroupSchema,
} from '@/lib/catalog';
import { SupplierSchema } from '@/lib/hosp-api';
import {
  ChargeCategorySchema, ChargeItemSchema, HisDiagnoseSchema, HisDoctorSchema,
  MedicineSchema, SysOrgSchema, typedRows,
} from '@/lib/manage-api';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';
import { PatiAreaSchema, WardDeptRelationSchema } from '@/lib/ward-bed';

// dot-2120 (partial-fix75): spec .NET truc tiep:
// - BaseDataController List<SysChargeCategoryVO/SysMedicineVVO> +
//   PageResponseRow<List<SysMedicineVVO/SysChargeItemVO>> (rows, ke ca
//   GetMaterialItemPage), LISController List<HisDiagnose/HisDoctorEntity>,
//   SysOrgController List<SysOrgIndexVo>.
// - MsgQueueController List<MsgNoticeGroupVO/MsgNoticeQueueQueryRspoVO>.
// - HOSP.API MedicineSupplierController.Query: IQueryable().ToList()
//   roi FilterObjectProperty -> List<Dictionary<string,object>>.
// - HIS.BaseAPI List<SysDepartmentEntity/SysNationVEntity/
//   SysNationalityVEntity/SysStaffDutyComplexVEntity/SysDutyStaffVO/
//   SysItemExtendVO(+Items List<SysItemDetailVO>)/SysWardVEntity/
//   SysDepartmentWardRelationVO> (catalog + ward-bed).
// GIU strict: InHosPatientRowSchema (Sett InHosPatient ngoai scope).
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  MedicineSchema, ChargeCategorySchema, ChargeItemSchema, HisDiagnoseSchema,
  SysOrgSchema, HisDoctorSchema, SupplierSchema, NoticeGroupSchema,
  NoticeItemSchema, DepartSchema, NationSchema, NationalitySchema,
  StaffDutySchema, DutyStaffSchema, PatiAreaSchema, WardDeptRelationSchema,
];
describe('dot-2120 web-base-hosp typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('loc dong rac, giu dong that, nullable giu null', () => {
    expect(typedRows(SupplierSchema).parse([
      { gysCode: 'NCC1', gysmc: 'Nha cung cap' }, null, 5, 'x', [1],
    ])).toEqual([expect.objectContaining({ gysCode: 'NCC1' })]);
    const notice = typedRows(NoticeGroupSchema).nullable();
    expect(notice.parse(null)).toBeNull();
    expect(notice.parse([{ GroupTag: 'ZKNotice01' }, null]))
      .toEqual([expect.objectContaining({ GroupTag: 'ZKNotice01' })]);
    expect(typedRows(MedicineSchema).parse([{ ypCode: 'A1', ypmc: 'Thuoc' }, null]))
      .toEqual([expect.objectContaining({ ypCode: 'A1' })]);
    // Page rows generic (PageDataSchema) cung guard + nullable/optional.
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse(undefined)).toBeUndefined();
    expect(pageRows.parse([{ sfxmCode: 'A1', dj: 1000 }, 'x']))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000 })]);
  });
  // dot-2188 (verify181): baseApiTypedRows bo loc lang — group/items
  // rac fail-closed theo List<SysItemExtendVO>/List<SysItemDetailVO>;
  // typedRows manage-api (ngoai scope) van loc nhu cu o test tren.
  it('SysItem group/items: thieu type/items rac fail-closed, nullable giu null', () => {
    const groups = baseApiTypedRows(SysItemGroupSchema).nullable();
    expect(groups.parse(null)).toBeNull();
    expect(groups.parse([
      { type: 'DoctorTitle', items: [{ name: 'BS', code: '1' }] },
      { type: 'OrganizeType', items: null },
    ])).toEqual([
      expect.objectContaining({
        type: 'DoctorTitle',
        items: [expect.objectContaining({ name: 'BS', code: '1' })],
      }),
      expect.objectContaining({ type: 'OrganizeType', items: null }),
    ]);
    for (const bad of [
      [{ type: 'DoctorTitle', items: [{ name: 'BS' }, null] }],
      [{ type: 'DoctorTitle', items: ['x'] }],
      [{ items: [] }], [null], [5],
    ]) {
      expect(groups.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(baseApiTypedRows(SysItemDetailSchema).parse([{ name: 'x' }])).toHaveLength(1);
    expect(baseApiTypedRows(SysItemDetailSchema).safeParse([{ name: 'x' }, null]).success).toBe(false);
    expect(baseApiTypedRows(PatiAreaSchema).nullable().parse(null)).toBeNull();
    expect(baseApiTypedRows(PatiAreaSchema).safeParse([{}, null]).success).toBe(false);
  });
  it('moi schema: rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}, null])).toHaveLength(1);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('khong con z.array strict da guard; InHosPatient giu strict', () => {
    const files: Record<string, string[]> = {
      'src/lib/manage-api.ts': [
        'z.array(rowSchema)', 'z.array(ChargeCategorySchema)',
        'z.array(HisDiagnoseSchema)', 'z.array(SysOrgSchema)', 'z.array(HisDoctorSchema)',
      ],
      'src/lib/catalog.ts': [
        'z.array(rowSchema)', 'z.array(SysItemDetailSchema)', 'z.array(SysItemGroupSchema)',
      ],
      'src/lib/hosp-api.ts': ['z.array(SupplierSchema)'],
      'src/lib/notice.ts': ['z.array(NoticeGroupSchema)', 'z.array(NoticeItemSchema)'],
      'src/lib/ward-bed.ts': ['z.array(PatiAreaSchema)', 'z.array(WardDeptRelationSchema)'],
    };
    for (const [file, raws] of Object.entries(files)) {
      const src = readFileSync(join(process.cwd(), file), 'utf8');
      for (const raw of raws) expect(src, file).not.toContain(raw);
    }
    const ward = readFileSync(join(process.cwd(), 'src/lib/ward-bed.ts'), 'utf8');
    expect(ward).toContain('z.array(InHosPatientRowSchema)');
  });
});
