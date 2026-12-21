import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CenterDiagSchema, CenterPatientSchema, DoctorAdviceSchema, HisDeptSchema,
  HisDiagnoseSchema, HisDoctorSchema, HisOperationSchema, HisPatientInfoSchema,
  HisUserDeptSchema, LisDeptSchema, LisDoctorSchema, LisFeeItemSchema,
  PacsDeptSchema, PacsDocSchema, typedRows,
} from '@/lib/manage-api';
import { TreatmentInfoSchema } from '@/lib/cis-api';

// dot-2119 (partial-fix74) loc dong rac — dot-2247 (partial-fix199)
// DAO typedRows manage/cis-api fail-closed (spec o test dot2247).
// Spec .NET: LISController BusResult<List<HisDept/HisDoctor/HisDiagnose/
// HisOperation/HisPatientInfo/HisUserDept/LisDept/LisDoctor/LisFeeItem
// Entity>>, PACSController List<HisDeptVO/HisStaffVO>,
// MedicalDoctorsAdviceController List<MedicalDoctorsAdviceVo>,
// MedicalBlController List<MedicalPatientVo/MedDiagListVo>,
// CIS.API List<TreatmentVo> (ITreatmentDmnService).
// OutpRegQuery GIU strict (ResponseBase untyped passthrough Sett + phi).
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  HisDeptSchema, HisDoctorSchema, HisDiagnoseSchema, HisOperationSchema,
  HisPatientInfoSchema, HisUserDeptSchema, LisDeptSchema, LisDoctorSchema,
  LisFeeItemSchema, PacsDeptSchema, PacsDocSchema, DoctorAdviceSchema,
  CenterPatientSchema, CenterDiagSchema, TreatmentInfoSchema,
];
describe('dot-2119 web-cis typed rows guard ngoai BaseAPI (partial-fix74, dao dot-2247)', () => {
  it('dong rac fail-closed (dot-2247), giu dong that + guard field cu', () => {
    expect(typedRows(HisDoctorSchema).parse([
      { RYDM: '000000', RYXM: 'Quan tri', RYLXDH: {} },
      { RYDM: 2, RYXM: 'Bac si' },
    ])).toEqual([
      expect.objectContaining({ RYDM: '000000', RYXM: 'Quan tri', RYLXDH: null }),
      expect.objectContaining({ RYDM: '2', RYXM: 'Bac si' }),
    ]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(typedRows(HisDoctorSchema).safeParse([{ RYDM: '1' }, junk]).success).toBe(false);
      expect(typedRows(TreatmentInfoSchema).safeParse([{ mzh: '01000' }, junk]).success).toBe(false);
    }
    expect(typedRows(TreatmentInfoSchema).parse([
      { mzh: '01000', xm: 'Benh nhan' },
    ])).toEqual([expect.objectContaining({ mzh: '01000', xm: 'Benh nhan' })]);
  });
  it('moi schema: rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      // dot-2247: {} van qua (khong siet field), [{}, null] fail-closed.
      expect(rows.parse([{}])).toHaveLength(1);
      expect(rows.safeParse([{}, null]).success).toBe(false);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('typedRows strict z.array(rowSchema) (dot-2247), khong z.array(<Schema>) truc tiep', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    for (const raw of [
      'z.array(HisDeptSchema)', 'z.array(HisDoctorSchema)', 'z.array(HisDiagnoseSchema)',
      'z.array(HisOperationSchema)', 'z.array(HisPatientInfoSchema)',
      'z.array(HisUserDeptSchema)', 'z.array(LisDeptSchema)', 'z.array(LisDoctorSchema)',
      'z.array(LisFeeItemSchema)', 'z.array(PacsDeptSchema)', 'z.array(PacsDocSchema)',
      'z.array(DoctorAdviceSchema)', 'z.array(CenterPatientSchema)',
      'z.array(CenterDiagSchema)',
    ]) expect(manage).not.toContain(raw);
    // Giu nguyen co chu dich: OutpReg untyped + DRG input zdList/ssList.
    expect(manage).toContain('z.array(OutpRegSchema)');
    const cis = readFileSync(join(process.cwd(), 'src/lib/cis-api.ts'), 'utf8');
    expect(cis).not.toContain('z.array(TreatmentInfoSchema)');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).not.toContain('z.array(rowSchema)');
    // dot-2289: fetchCatalog bỏ .nullable() (6 endpoint List SUCCESS, không nhánh null).
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
  });
});
