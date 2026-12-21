import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BllxDataSchema, BllxRecordSchema, BllxTreeDataSchema, BllxTreeRecordSchema,
  BlmbDataSchema, BlmbRecordSchema, CenterBlwsNodeSchema, CenterDiagSchema,
  CenterPatientSchema, DoctorAdviceSchema, HisDoctorSchema, InspectionExamSchema,
  MsgNoticeQueueSchema, NoticeGroupSchema, SentNoticeSchema, typedRows,
} from '@/lib/manage-api';
import {
  ApplyListSchema, DutyStaffSchema, MedicalApplySchema, QcItemSchema,
  ScoreItemSchema, SysConfigSchema,
} from '@/lib/mrqc-api';

// dot-2248 (partial-fix200, residual verify240): dao loc lang
// dot-2120 o typedRows (manage-api, dung chung mrqc-api) + loc
// lang applyRows dot-2113 (ApplyListSchema). Spec .NET truc tiep:
// - MedicalBlController.cs:36-43/52-59/68-75 + :84/102-103,
//   :113/127-128, :137/151-152; MedicalDoctorsAdviceController
//   .cs:39/53-54, :63/89-90: SUCCESS Data=data, service
//   GetListBySqlQuery<VO> (MedicalBlDmnService.cs:31/50/69/121/
//   146/229; MedicalDoctorsAdviceService.cs:88-93/159-166) ->
//   SugarRepository.cs:571-578 SqlQueryAsync tra List (rong []).
//   Rieng 3 list long bllx/blmb/bllxmb chi gan khi Count>0
//   (MedicalBlDmnService.cs:34-39/53-58/79-84) nen SUCCESS+
//   null/thieu la rong that -> nullish ?? [] (mau web-emr dot-2222).
// - NoticeJobController.cs:55/80 WaitProc SUCCESS Data=
//   Count==0?null:msg (giu .nullable()); :90/116 UnReadProc
//   SUCCESS Data=msg list (bo .nullable() cu).
// - MsgQueueController.cs:52/59-64 GetNoticeGroup + :120/127-132
//   NoticeQuery: rong -> FAIL, SUCCESS chi khi co dong (bo
//   .nullable() cu; FAIL 40004 caller bat nhu cu).
// - LISController.cs:80/84-88 HisDoctorQuery: null -> FAIL (bo
//   .nullable() cu).
// - QcController.cs:148-151/163-164/177-178 QcItem ToList(),
//   :218 ScoreItem (QcBlzkDmnService.cs:97/109 ToList()), :245
//   DutyStaff (ApplyAndCommon.cs:135/163 ToList()),
//   DefaultController.cs:55-59 SysConfig ToList(); ApplyList
//   QcController.cs:53-72 rows tu ApplyAndCommon.cs:26/68-73
//   ToPageList<MedicalApplyVo>.
// Phan tu luon object entity/VO. Khong siet field-level: guard
// nullableStr/nullableNum cu giu, dong {} van qua (residual rieng).
// Dong rac lan dong that la lech spec -> fail-closed (BFF 502)
// thay danh sach thieu dong gia thanh cong.
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  CenterPatientSchema, CenterDiagSchema, CenterBlwsNodeSchema, DoctorAdviceSchema,
  BllxTreeRecordSchema, BllxRecordSchema, BlmbRecordSchema, MsgNoticeQueueSchema,
  NoticeGroupSchema, InspectionExamSchema, SentNoticeSchema, HisDoctorSchema,
  QcItemSchema, ScoreItemSchema, DutyStaffSchema, SysConfigSchema,
  MedicalApplySchema,
];

describe('dot-2248 web-mrqc typedRows/applyRows fail-closed (partial-fix200)', () => {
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

  it('rong that [] giu, data null/khong phai mang fail-closed; WaitProc nullable giu null', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
    const wait = typedRows(MsgNoticeQueueSchema).nullable();
    expect(wait.parse(null)).toBeNull();
    expect(wait.parse([])).toEqual([]);
    expect(wait.safeParse([{ Id: '1' }, null]).success).toBe(false);
  });

  it('nested bllx/blmb/bllxmb: null/thieu/rong la rong that, dong rac fail-closed', () => {
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null }).bllxmbRecord).toEqual([]);
    expect(BllxTreeDataSchema.parse({}).bllxmbRecord).toEqual([]);
    expect(BllxDataSchema.parse({ bllxRecord: null }).bllxRecord).toEqual([]);
    expect(BlmbDataSchema.parse({ blmbRecord: [] }).blmbRecord).toEqual([]);
    expect(BllxDataSchema.parse({ bllxRecord: [{ Id: '1', Bllxmc: 'Loai' }] }).bllxRecord)
      .toEqual([expect.objectContaining({ Bllxmc: 'Loai' })]);
    expect(BllxDataSchema.safeParse({ bllxRecord: [{ Id: '1' }, 5] }).success).toBe(false);
    expect(BlmbDataSchema.safeParse({ blmbRecord: 'x' }).success).toBe(false);
    expect(BllxTreeDataSchema.safeParse({ bllxmbRecord: [null] }).success).toBe(false);
  });

  it('ApplyList rows: dong rac fail-closed, rong/dong that + phan trang giu nguyen', () => {
    expect(ApplyListSchema.parse({ rows: [], total: 0, page: 1, records: 0 }))
      .toMatchObject({ rows: [], total: 0, page: 1, records: 0 });
    const v = ApplyListSchema.parse({
      rows: [{ Id: '1', PatName: 'A' }, { Id: '2' }],
      total: 5, page: 2, records: 41,
    });
    expect(v.rows.map((r) => r.Id)).toEqual(['1', '2']);
    expect(v).toMatchObject({ total: 5, page: 2, records: 41 });
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(
        ApplyListSchema.safeParse({ rows: [{ Id: '1' }, junk], total: 1, page: 1, records: 2 }).success,
        String(junk),
      ).toBe(false);
    }
    expect(ApplyListSchema.safeParse({ rows: null, total: 0, page: 1, records: 0 }).success)
      .toBe(false);
  });

  it('dong that giu output + guard field cu (sai kieu -> null, khong siet field)', () => {
    expect(typedRows(CenterPatientSchema).parse([
      { Zyh: '01000', Xm: 'Benh nhan', Sfzh: {} },
    ])).toEqual([expect.objectContaining({ Zyh: '01000', Sfzh: null })]);
    expect(typedRows(QcItemSchema).parse([{ Id: 1, Code: 'QC1', Score: 'rac' }]))
      .toEqual([expect.objectContaining({ Code: 'QC1', Score: null })]);
    expect(typedRows(SysConfigSchema).parse([{ Code: 'CFG', Value: '1' }]))
      .toEqual([expect.objectContaining({ Code: 'CFG', Value: '1' })]);
  });

  it('source-lock: strict z.array, khong loc lang, nullable chi con WaitProc', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    expect(manage).not.toContain('Không có dòng dữ liệu hợp lệ');
    expect(manage).not.toContain('rows.flatMap(');
    expect(manage.match(/typedRows\(/g)).toHaveLength(14);
    expect(manage.match(/typedRows\([A-Za-z]+Schema\)\.nullable\(\)/g)).toHaveLength(1);
    expect(manage).toContain('typedRows(MsgNoticeQueueSchema).nullable()');
    const mrqc = readFileSync(join(process.cwd(), 'src/lib/mrqc-api.ts'), 'utf8');
    expect(mrqc).toContain('const applyRows = z.array(MedicalApplySchema);');
    expect(mrqc).not.toContain('z.array(z.unknown())');
    expect(mrqc.match(/typedRows\(/g)).toHaveLength(6);
  });
});
