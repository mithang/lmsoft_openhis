import { describe, expect, it } from 'vitest';
import {
  BlmbDataSchema, BlmbRecordSchema, MedDiagSchema, MedRecordTreeSchema,
  MedicalPatientSchema,
} from '@/lib/emr-record';
import {
  BllxDataSchema, BllxRecordSchema, BllxTreeDataSchema, BllxTreeRecordSchema,
  DoctorAdviceSchema, HisDiagnoseSchema, HisDoctorSchema, HisOperationSchema,
  MrqcScoreSchema, typedRows,
} from '@/lib/manage-api';

// dot-2222 (partial-fix174, residual verify214): đảo lọc lặng
// dot-2120 ở typedRows (họ WebAPI.Manage). Spec .NET trực tiếp:
// - LISController.HisDoctor/HisDiagnose/HisOperationQuery:
//   BusResult<List<HisDoctor/HisDiagnose/HisOperationEntity>>
//   (result null -> FAIL; entity field string, RYLXDH null thật).
// - MedicalDoctorsAdviceController.GetDoctorAdviceRecore:
//   BusResult<List<MedicalDoctorsAdviceVo>>.
// - MedicalBlController.MedicalCenterPatInfo/Diaglist/BlwsTree:
//   BusResult<List<MedicalPatientVo/MedDiagListVo/MedRecordTree>>;
//   MedicalbllxRecord/MedicalblmbRecord/MedicalbllxTreeRecord:
//   wrapper MedicalBllxItemVo.bllxRecord List<MedicalBllxRecord>,
//   MedicalBlMbItemVo.blmbRecord List<MedicalBlmbRecord>,
//   MedicalBllxMbTreeVo.bllxmbRecord List<MedicalBllxmbTreeRecord>
//   — MedicalBlDmnService chỉ gán list khi Count>0 nên 0 dòng thật
//   serialize null, là rỗng hợp lệ (thiếu khóa fail từ dot-2271:
//   NullValueHandling mặc định Include, khóa luôn hiện diện).
// - MRQCScoreController.GetMrqcScore: BusResult<List<MRQCScoreVO>>.
// Service dựng list từ GetListBySqlQuery/FindAll: phần tử luôn là
// object entity/VO, không bao giờ null/số/chuỗi/mảng/bool; VO không
// [Required], field nullable qua guard nullable* cũ. Dòng rác lẫn
// dòng thật là lệch spec — fail-closed (BFF 502 sẵn có) thay danh
// sách thiếu dòng giả thành công. Không siết tầng field vòng này.
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  HisDoctorSchema, HisDiagnoseSchema, HisOperationSchema, DoctorAdviceSchema,
  MedicalPatientSchema, MedDiagSchema, MedRecordTreeSchema, BlmbRecordSchema,
  BllxTreeRecordSchema, BllxRecordSchema, MrqcScoreSchema,
];

describe('dot-2222 web-emr typedRows fail-closed (partial-fix174)', () => {
  it('moi schema Manage: dong rac lan dong that fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([{}])).toHaveLength(1);
      for (const badRow of [null, 5, 'x', [1], true]) {
        expect(rows.safeParse([{}, badRow]).success, String(badRow)).toBe(false);
        expect(rows.safeParse([badRow, {}]).success, String(badRow)).toBe(false);
      }
    }
  });

  it('rong that [] giu rong, data thieu/khong mang fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
    // Caller .nullable()/.optional() giu nguyen nhu cu.
    const patients = typedRows(MedicalPatientSchema).nullable();
    expect(patients.parse(null)).toBeNull();
    expect(patients.parse([])).toEqual([]);
  });

  it('field nullable/thieu hop le giu nguyen, khong siet tang field', () => {
    expect(typedRows(HisDoctorSchema).parse([
      { RYDM: '000000', RYXM: 'Quan tri', RYLXDH: null },
    ])).toEqual([expect.objectContaining({ RYDM: '000000', RYLXDH: null })]);
    expect(typedRows(MedicalPatientSchema).parse([
      { Zyh: '01000', Xm: 'Benh nhan', Cyrq: null, TotalFee: null },
    ])).toEqual([
      expect.objectContaining({ Zyh: '01000', Cyrq: null, TotalFee: null }),
    ]);
    expect(typedRows(MrqcScoreSchema).parse([{ Id: '1', Px: null, Score: null }]))
      .toEqual([expect.objectContaining({ Id: '1', Px: null, Score: null })]);
  });

  it('wrapper bllx/blmb: null la rong that, thieu khoa/rac/khong mang fail-closed', () => {
    expect(BllxDataSchema.parse({ bllxRecord: null }).bllxRecord).toEqual([]);
    expect(BllxDataSchema.safeParse({}).success).toBe(false);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null }).bllxmbRecord).toEqual([]);
    expect(BllxTreeDataSchema.safeParse({}).success).toBe(false);
    expect(BlmbDataSchema.parse({ blmbRecord: null }).blmbRecord).toEqual([]);
    expect(BlmbDataSchema.safeParse({}).success).toBe(false);
    expect(BllxDataSchema.parse({ bllxRecord: [{ Id: '1', ParentId: null }] }).bllxRecord)
      .toEqual([expect.objectContaining({ Id: '1', ParentId: null })]);
    for (const bad of ['x', 5, {}, [null], [{ Id: '1' }, 'x']]) {
      expect(BllxDataSchema.safeParse({ bllxRecord: bad }).success, String(bad)).toBe(false);
      expect(BllxTreeDataSchema.safeParse({ bllxmbRecord: bad }).success, String(bad)).toBe(false);
      expect(BlmbDataSchema.safeParse({ blmbRecord: bad }).success, String(bad)).toBe(false);
    }
  });
});
