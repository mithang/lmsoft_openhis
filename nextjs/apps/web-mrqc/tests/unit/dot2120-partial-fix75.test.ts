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
  DutyStaffSchema, QcItemSchema, ScoreItemSchema, SysConfigSchema,
} from '@/lib/mrqc-api';

// dot-2120 (partial-fix75): spec .NET truc tiep:
// - MedicalBlController List<MedicalPatientVo/MedDiagListVo/MedRecordTree>
//   + bllxRecord/blmbRecord/bllxmbRecord List<...> long (MedicalBllxItemVo/
//   MedicalBlMbItemVo/MedicalBllxMbTreeVo),
//   MedicalDoctorsAdviceController List<MedicalDoctorsAdviceVo/
//   MedicalInspectionExaminationVo>, LISController List<HisDoctorEntity>.
// - MsgQueueController List<MsgNoticeGroupVO/MsgNoticeQueueQueryRspoVO>,
//   NoticeJobController List<MsgNoticeQueueVO> (Wait/UnReadProc).
// - MRQC.API QcController: IQueryable().ToList() (QcItemDataEntity x3),
//   IQcBlzkDmnService.Getybbxbldata IList<ScoreItemVo>,
//   ICommonDmnService.GetStaffByDutyCode List<SysDutyStaffVO>,
//   DefaultController.SysConfigList IQueryable().ToList().
// GIU strict: DRG (DrgGroupListSchema/zdList/ssList/messages) +
// NewNotice z.array(z.string()) ack ghi + input cham-diem entity.
// dot-2248 (partial-fix200): dao loc lang dot-2120 sang fail-closed
// z.array(rowSchema) (spec doi chieu lai truc tiep, xem test
// dot2248); test nay cap nhat assert loc lang -> fail-closed,
// nested null/thieu la rong that, nullable chi con WaitProc.
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  CenterPatientSchema, CenterDiagSchema, CenterBlwsNodeSchema, DoctorAdviceSchema,
  BllxTreeRecordSchema, BllxRecordSchema, BlmbRecordSchema, MsgNoticeQueueSchema,
  NoticeGroupSchema, InspectionExamSchema, SentNoticeSchema, HisDoctorSchema,
  QcItemSchema, ScoreItemSchema, DutyStaffSchema, SysConfigSchema,
];
describe('dot-2120 web-mrqc typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('dong rac fail-closed (dot-2248), dong that giu, WaitProc nullable giu null', () => {
    expect(typedRows(CenterPatientSchema).parse([
      { Zyh: '01000', Xm: 'Benh nhan' },
    ])).toEqual([expect.objectContaining({ Zyh: '01000' })]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(typedRows(CenterPatientSchema).safeParse([{ Zyh: '01000' }, junk]).success).toBe(false);
    }
    const queue = typedRows(MsgNoticeQueueSchema).nullable();
    expect(queue.parse(null)).toBeNull();
    expect(queue.safeParse([{ Id: '1', Title: 'Tin' }, null]).success).toBe(false);
    expect(typedRows(QcItemSchema).safeParse([{ Id: 1, Code: 'QC1' }, null]).success).toBe(false);
    expect(typedRows(SysConfigSchema).safeParse([{ Code: 'CFG', Value: '1' }, 'x']).success).toBe(false);
  });
  it('nested bllx/blmb: dong rac fail-closed, null/thieu/rong la rong that (dot-2248)', () => {
    expect(BllxTreeDataSchema.safeParse({ bllxmbRecord: [{ Id: '1' }, null] }).success).toBe(false);
    expect(BllxDataSchema.parse({ bllxRecord: [{ Id: '1', Bllxmc: 'Loai' }] }).bllxRecord)
      .toEqual([expect.objectContaining({ Bllxmc: 'Loai' })]);
    expect(BlmbDataSchema.safeParse({ blmbRecord: [{ Id: '1' }, 'x'] }).success).toBe(false);
    expect(BllxDataSchema.safeParse({ bllxRecord: [null, 5] }).success).toBe(false);
    expect(BlmbDataSchema.safeParse({ blmbRecord: 'x' }).success).toBe(false);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: [] }).bllxmbRecord).toEqual([]);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null }).bllxmbRecord).toEqual([]);
    expect(BllxDataSchema.parse({}).bllxRecord).toEqual([]);
  });
  it('moi schema: rong giu rong, khong phai mang / dong rac fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}])).toHaveLength(1);
      for (const bad of [null, undefined, {}, 'x', 5, [{}, null], [null, 5, 'x']]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('consumer qua typedRows strict (dot-2248); DRG/NewNotice giu strict', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    for (const raw of [
      'z.array(BllxTreeRecordSchema)', 'z.array(BllxRecordSchema)',
      'z.array(BlmbRecordSchema)', 'z.array(CenterPatientSchema)',
      'z.array(CenterDiagSchema)', 'z.array(CenterBlwsNodeSchema)',
      'z.array(DoctorAdviceSchema)', 'z.array(MsgNoticeQueueSchema)',
      'z.array(NoticeGroupSchema)', 'z.array(InspectionExamSchema)',
      'z.array(SentNoticeSchema)', 'z.array(HisDoctorSchema)',
    ]) expect(manage).not.toContain(raw);
    expect(manage).toContain('const DrgGroupListSchema = z.array(DrgGroupResultSchema)');
    expect(manage).toContain('zdList: z.array(z.string())');
    const qc = readFileSync(join(process.cwd(), 'src/lib/mrqc-api.ts'), 'utf8');
    for (const raw of [
      'z.array(QcItemSchema)', 'z.array(ScoreItemSchema)',
      'z.array(DutyStaffSchema)', 'z.array(SysConfigSchema)',
    ]) expect(qc).not.toContain(raw);
  });
});
