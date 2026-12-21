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
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  CenterPatientSchema, CenterDiagSchema, CenterBlwsNodeSchema, DoctorAdviceSchema,
  BllxTreeRecordSchema, BllxRecordSchema, BlmbRecordSchema, MsgNoticeQueueSchema,
  NoticeGroupSchema, InspectionExamSchema, SentNoticeSchema, HisDoctorSchema,
  QcItemSchema, ScoreItemSchema, DutyStaffSchema, SysConfigSchema,
];
describe('dot-2120 web-mrqc typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('loc dong rac, giu dong that, nullable giu null', () => {
    expect(typedRows(CenterPatientSchema).parse([
      { Zyh: '01000', Xm: 'Benh nhan' }, null, 5, 'x', [1], true,
    ])).toEqual([expect.objectContaining({ Zyh: '01000' })]);
    const queue = typedRows(MsgNoticeQueueSchema).nullable();
    expect(queue.parse(null)).toBeNull();
    expect(queue.parse([{ Id: '1', Title: 'Tin' }, null]))
      .toEqual([expect.objectContaining({ Id: '1', Title: 'Tin' })]);
    expect(typedRows(QcItemSchema).parse([{ Id: 1, Code: 'QC1', Name: 'Hang muc' }, null]))
      .toEqual([expect.objectContaining({ Code: 'QC1' })]);
    expect(typedRows(SysConfigSchema).parse([{ Code: 'CFG', Value: '1' }, 'x']))
      .toEqual([expect.objectContaining({ Code: 'CFG' })]);
  });
  it('nested bllx/blmb: loc dong rac trong list long, 0 hop le fail-closed', () => {
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: [{ Id: '1' }, null] }).bllxmbRecord).toHaveLength(1);
    expect(BllxDataSchema.parse({ bllxRecord: [{ Id: '1', Bllxmc: 'Loai' }, 5] }).bllxRecord)
      .toEqual([expect.objectContaining({ Bllxmc: 'Loai' })]);
    expect(BlmbDataSchema.parse({ blmbRecord: [{ Id: '1' }, 'x'] }).blmbRecord).toHaveLength(1);
    expect(BllxDataSchema.safeParse({ bllxRecord: [null, 5] }).success).toBe(false);
    expect(BlmbDataSchema.safeParse({ blmbRecord: 'x' }).success).toBe(false);
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: [] }).bllxmbRecord).toEqual([]);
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
  it('khong con z.array strict da guard; DRG/NewNotice giu strict', () => {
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
