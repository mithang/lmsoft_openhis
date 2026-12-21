import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  DepartSchema, NationSchema, NationalitySchema, PatiAreaSchema, StaffDutySchema,
} from '@/lib/catalog';
import {
  BlmbDataSchema, BlmbRecordSchema, MedDiagSchema, MedRecordTreeSchema,
  MedicalPatientSchema,
} from '@/lib/emr-record';
import {
  BllxDataSchema, BllxRecordSchema, BllxTreeDataSchema, BllxTreeRecordSchema,
  DoctorAdviceSchema, HisDiagnoseSchema, HisDoctorSchema, HisOperationSchema,
  MrqcScoreSchema, typedRows,
} from '@/lib/manage-api';

// dot-2120 (partial-fix75) đã đảo ở dot-2222 (partial-fix174) +
// dot-2224 (partial-fix176): typedRows (Manage) và catalog BaseAPI
// (baseApiTypedRows) đều fail-closed thay lọc lặng dòng rác. Spec .NET:
// - LISController BusResult<List<HisDoctor/HisDiagnose/HisOperationEntity>>,
//   MedicalDoctorsAdviceController List<MedicalDoctorsAdviceVo>,
//   MedicalBlController List<MedicalPatientVo/MedDiagListVo/MedRecordTree>
//   + MedicalBllxItemVo.bllxRecord List<MedicalBllxRecord> /
//   MedicalBlMbItemVo.blmbRecord List<MedicalBlmbRecord> /
//   MedicalBllxMbTreeVo.bllxmbRecord List<MedicalBllxmbTreeRecord>,
//   MRQCScoreController List<MRQCScoreVO>.
// - HIS.BaseAPI OrgService/SystemController List<SysDepartmentEntity/
//   SysWardVEntity/SysNationVEntity/SysNationalityVEntity/
//   SysStaffDutyComplexVEntity> (catalog fetchCatalog).
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  HisDoctorSchema, HisDiagnoseSchema, HisOperationSchema, DoctorAdviceSchema,
  MedicalPatientSchema, MedDiagSchema, MedRecordTreeSchema, BlmbRecordSchema,
  BllxTreeRecordSchema, BllxRecordSchema, MrqcScoreSchema,
  DepartSchema, NationSchema, NationalitySchema, StaffDutySchema, PatiAreaSchema,
];
describe('dot-2120 web-emr typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('dong rac fail-closed, dong that + guard field cu + nullable giu nguyen', () => {
    expect(typedRows(HisDoctorSchema).parse([
      { RYDM: '000000', RYXM: 'Quan tri', RYLXDH: {} },
      { RYDM: 2, RYXM: 'Bac si' },
    ])).toEqual([
      expect.objectContaining({ RYDM: '000000', RYXM: 'Quan tri', RYLXDH: null }),
      expect.objectContaining({ RYDM: '2', RYXM: 'Bac si' }),
    ]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(typedRows(HisDoctorSchema).safeParse([{ RYDM: '000000' }, badRow]).success).toBe(false);
    }
    const patients = typedRows(MedicalPatientSchema).nullable();
    expect(patients.parse(null)).toBeNull();
    expect(patients.parse([{ Zyh: '01000', Xm: 'Benh nhan' }]))
      .toEqual([expect.objectContaining({ Zyh: '01000', Xm: 'Benh nhan' })]);
    expect(patients.safeParse([{ Zyh: '01000' }, null]).success).toBe(false);
    expect(baseApiTypedRows(DepartSchema).nullable().parse(null)).toBeNull();
    // dot-2317: fixture khoa du field NOT NULL theo spec.
    expect(baseApiTypedRows(DepartSchema).parse([{
      id: 'd1', code: 'KS01', name: 'Khoa', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    }])).toEqual([expect.objectContaining({ code: 'KS01' })]);
    expect(baseApiTypedRows(DepartSchema).safeParse([{ code: 'KS01' }, null]).success).toBe(false);
  });
  it('nested bllx/blmb: dong rac fail-closed, wrapper null la rong that (thieu khoa fail tu dot-2271)', () => {
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: [{ Id: '1', bllxmc: 'Loai' }] }).bllxmbRecord)
      .toEqual([expect.objectContaining({ Id: '1' })]);
    expect(BllxTreeDataSchema.safeParse({ bllxmbRecord: [{ Id: '1' }, null] }).success).toBe(false);
    expect(BllxDataSchema.safeParse({ bllxRecord: [{ Id: '1' }, 'x'] }).success).toBe(false);
    expect(BlmbDataSchema.safeParse({ blmbRecord: [{ Id: '1', Mbmc: 'Mau' }, null] }).success).toBe(false);
    // Service chi gan list khi Count>0: null = 0 dong that.
    // dot-2271: thieu khoa khong the xay ra (NullValueHandling
    // mac dinh Include) -> fail-closed, khong rong gia.
    expect(BllxDataSchema.parse({ bllxRecord: null }).bllxRecord).toEqual([]);
    expect(BllxDataSchema.safeParse({}).success).toBe(false);
    expect(BlmbDataSchema.parse({ blmbRecord: null }).blmbRecord).toEqual([]);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null }).bllxmbRecord).toEqual([]);
    // Khong phai mang (ngoai null) van fail-closed, khong rong gia.
    expect(BllxDataSchema.safeParse({ bllxRecord: [null, 5] }).success).toBe(false);
    expect(BlmbDataSchema.safeParse({ blmbRecord: 'x' }).success).toBe(false);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: [] }).bllxmbRecord).toEqual([]);
  });
  it('moi schema: rong giu rong, khong phai mang / dong rac fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      // dot-2317: rieng DepartSchema strict field-level nen [{}]
      // fail-closed; schema con lai giu guard long cu.
      if (schema === DepartSchema) {
        expect(rows.safeParse([{}]).success).toBe(false);
      } else {
        expect(rows.parse([{}])).toHaveLength(1);
      }
      expect(rows.safeParse([{}, null]).success).toBe(false);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('khong con loc lang o typedRows; input client giu strict', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    for (const raw of [
      'z.array(BllxTreeRecordSchema)', 'z.array(BllxRecordSchema)',
      'z.array(DoctorAdviceSchema)', 'z.array(HisDoctorSchema)',
      'z.array(HisDiagnoseSchema)', 'z.array(HisOperationSchema)',
      'z.array(MedicalPatientSchema)', 'z.array(MedDiagSchema)',
      'z.array(MedRecordTreeSchema)', 'z.array(MrqcScoreSchema)',
    ]) expect(manage).not.toContain(raw);
    const record = readFileSync(join(process.cwd(), 'src/lib/emr-record.ts'), 'utf8');
    expect(record).not.toContain('z.array(BlmbRecordSchema)');
    expect(record).toContain('return z.array(rowSchema);');
    expect(record).not.toContain('rows.flatMap(');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).not.toContain('z.array(rowSchema)');
    // dot-2264: catalog .nullable() đã đóng (Data=null lệch spec
    // 5 endpoint List, xem dot2264-partial-fix216.test.ts).
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    // Input client (ghi) khong loc lang le: giu strict co chu dich.
    const bff = readFileSync(join(process.cwd(), 'src/lib/emr-bff.ts'), 'utf8');
    expect(bff).toContain('z.array(emrEntity).max(500)');
  });
});
