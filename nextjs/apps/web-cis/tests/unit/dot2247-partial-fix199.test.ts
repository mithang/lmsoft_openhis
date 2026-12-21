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

// dot-2247 (partial-fix199, residual verify239): dao loc lang
// dot-2119 o typedRows (manage-api web-cis, dung chung cis-api).
// Spec .NET truc tiep cho ca 15 consumer:
// - LISController.cs:63/80/97/131/148/182/199/217/234 (9 action
//   dung o day) BusResult<List<...Entity>>; PACSController.cs:39
//   List<HisDeptVO> / :59 List<HisStaffVO>: service null -> FAIL,
//   SUCCESS chi khi Data=result; OrgBaseDmnService.cs:19-27/33-40
//   dung `new HisDeptVO/HisStaffVO` tung phan tu.
// - MedicalDoctorsAdviceController.cs:39/53-54
//   List<MedicalDoctorsAdviceVo>, MedicalBlController.cs:84/102-103
//   List<MedicalPatientVo> + :113/127-128 List<MedDiagListVo>:
//   controller SUCCESS Data=data khong kiem null, nhung service
//   GetListBySqlQuery<VO> (MedicalDoctorsAdviceService.cs:88-93;
//   MedicalBlDmnService.cs:121-127/146-150) ->
//   SugarRepository.cs:571-578 SqlQueryAsync<T> tra List (rong
//   that [], khong null) nen khong SUCCESS+Data null that.
// - PatientTreatmentInfoController.cs:33-36 SUCCESS
//   resp.data=SelectTreatmentEntities; TreatmentDmnService.cs:33/48
//   FindList<TreatmentVo> -> EFDbTransaction.cs:156-158
//   SqlQuery.ToList(), khong null.
// Phan tu luon object entity/VO; khong consumer nao dung
// .nullable()/.optional() tang mang. Khong siet field-level:
// guard nullableStr/nullableNum/looseScalar cu giu nguyen, dong
// {} van qua nhu cu (residual field-level rieng).
// Dong rac lan dong that la lech spec -> fail-closed (route BFF
// tra 502 san co) thay danh sach thieu dong gia thanh cong.
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  HisDeptSchema, HisDoctorSchema, HisDiagnoseSchema, HisOperationSchema,
  HisPatientInfoSchema, HisUserDeptSchema, LisDeptSchema, LisDoctorSchema,
  LisFeeItemSchema, PacsDeptSchema, PacsDocSchema, DoctorAdviceSchema,
  CenterPatientSchema, CenterDiagSchema, TreatmentInfoSchema,
];

describe('dot-2247 web-cis manage-api typedRows fail-closed (partial-fix199)', () => {
  it('moi schema: dong rac fail-closed du o dau/cuoi/chi dong rac', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([{}])).toHaveLength(1);
      for (const junk of [null, 5, 'x', [1], true]) {
        expect(rows.safeParse([{}, junk]).success, String(junk)).toBe(false);
        expect(rows.safeParse([junk, {}]).success, String(junk)).toBe(false);
        expect(rows.safeParse([junk]).success, String(junk)).toBe(false);
      }
    }
  });

  it('rong that [] giu nguyen, data null/khong phai mang fail-closed (khong nullable tang mang)', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
    // Helper van tuong thich .nullable()/.optional() neu consumer
    // tuong lai co spec SUCCESS+null that (hien khong consumer nao).
    const nullableRows = typedRows(HisDoctorSchema).nullable().optional();
    expect(nullableRows.parse(null)).toBeNull();
    expect(nullableRows.parse(undefined)).toBeUndefined();
    expect(nullableRows.parse([])).toEqual([]);
    expect(nullableRows.safeParse([{ RYDM: '1' }, null]).success).toBe(false);
  });

  it('dong that giu nguyen output + guard field cu (sai kieu -> null, khong siet field)', () => {
    expect(typedRows(HisDoctorSchema).parse([
      { RYDM: '000000', RYXM: 'Quan tri', RYLXDH: {} },
      { RYDM: 2, RYXM: 'Bac si' },
    ])).toEqual([
      expect.objectContaining({ RYDM: '000000', RYXM: 'Quan tri', RYLXDH: null }),
      expect.objectContaining({ RYDM: '2', RYXM: 'Bac si' }),
    ]);
    expect(typedRows(DoctorAdviceSchema).parse([
      { Yzlb: 'Dài hạn', Yzlx: 2, Yzzt: 'rac' },
    ])).toEqual([
      expect.objectContaining({ Yzlb: 'Dài hạn', Yzlx: 2, Yzzt: null }),
    ]);
    expect(typedRows(TreatmentInfoSchema).parse([
      { mzh: '01000', xm: 'Benh nhan' },
    ])).toEqual([expect.objectContaining({ mzh: '01000', xm: 'Benh nhan' })]);
    expect(typedRows(CenterPatientSchema).parse([{}])).toHaveLength(1);
  });

  it('source-lock: typedRows strict z.array(rowSchema), khong loc lang', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    expect(manage).not.toContain('Không có dòng dữ liệu hợp lệ');
    expect(manage).not.toContain('rows.flatMap(');
    // 15 consumer giu nguyen qua typedRows (14 manage + 1 cis-api).
    expect(manage.match(/typedRows\(/g)).toHaveLength(14);
    const cis = readFileSync(join(process.cwd(), 'src/lib/cis-api.ts'), 'utf8');
    expect(cis).toContain('typedRows(TreatmentInfoSchema)');
  });
});
