import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emrEntityList, emrHljlEntity, emrReqStr } from '@/lib/emr-bff';
import { hljlSubmitPayload, templateDutyListJson } from '@/lib/emr-ui-helpers';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/**
 * dot-1463 — assign/Hljl empty behavior so backend + web gốc EMR:
 * 1. Assign: FormQX.AcceptClick chỉ push lev!="0" (EnummbqxFp non=0/
 *    read=1/edit=2), không chọn dòng nào list="[]" vẫn POST và
 *    TempCtrlAssigned foreach rỗng = no-op (không xóa phân công cũ);
 *    backend AssignTemplateDuty Require mbId+list (chuỗi "[]" qua).
 *    Next trước đây gửi mọi dutyRows kể cả ctrlLevel=0/dòng {} ->
 *    backend insert dòng "Chưa phân bổ" zt='1', dutyCode rỗng nếu trống.
 * 2. Hljl: HljlGraph.BtnSubmit chặn dòng thiếu jlwzsj/jlrq và không POST
 *    khi arrayData rỗng; backend SubmitHljl chỉ Require zyh+data.Count>0,
 *    blId rỗng bỏ RequireRelation -> data={}/blId='' insert dòng mồ côi
 *    jlwzsj null mà HljlLoadData (cần cả zyh+blId, between ngày) không
 *    đọc lại được. Form thêm mới khi lưới rỗng chỉ có {zyh,blId}.
 */
describe('dot-1463 assign/Hljl empty', () => {
  it('assign: list rỗng/toàn ctrlLevel=0/dòng trống -> "[]" (no-op như gốc, không bịa dòng)', () => {
    expect(templateDutyListJson([])).toBe('[]');
    expect(templateDutyListJson([{}])).toBe('[]');
    expect(templateDutyListJson([
      { Id: 'gx-0', dutyCode: 'Ward', dutyName: 'Khoa', ctrlLevel: 0, zt: '1' },
      { dutyCode: '', dutyName: '', ctrlLevel: '', zt: '' },
      { dutyCode: 'X', ctrlLevel: 'abc' },
    ])).toBe('[]');
    // BFF vẫn nhận list rỗng (gốc gửi "[]", backend Require list qua).
    expect(emrEntityList.parse([])).toEqual([]);
    expect(emrReqStr.safeParse('').success).toBe(false); // mbId rỗng bị chặn
  });

  it('assign: read/edit giữ nguyên, tắt bằng zt=0 vẫn gửi, dòng 0 lẫn trong list bị lọc', () => {
    const json = templateDutyListJson([
      { Id: 'gx-1', dutyCode: 'Doctor', dutyName: 'Bác sĩ', ctrlLevel: 2, zt: '1' },
      { Id: 'gx-2', dutyCode: 'Nurse', dutyName: 'Điều dưỡng', ctrlLevel: '1', zt: 0 },
      { Id: 'gx-3', dutyCode: 'Ward', dutyName: 'Khoa', ctrlLevel: 0, zt: '1' },
    ]);
    expect(JSON.parse(json)).toEqual([
      { gxId: 'gx-1', dutyCode: 'Doctor', dutyName: 'Bác sĩ', ctrlLevel: 2, zt: '1' },
      { gxId: 'gx-2', dutyCode: 'Nurse', dutyName: 'Điều dưỡng', ctrlLevel: 1, zt: '0' },
    ]);
  });

  it('hljl BFF: data rỗng/thiếu hoặc trắng jlwzsj/jlrq bị chặn, đủ hai trường qua', () => {
    expect(emrHljlEntity.safeParse({}).success).toBe(false);
    expect(emrHljlEntity.safeParse({ zyh: '01000', blId: 'bl-1' }).success).toBe(false);
    expect(emrHljlEntity.safeParse({ jlwzsj: '2026-12-20' }).success).toBe(false);
    expect(emrHljlEntity.safeParse({ jlrq: '08:30' }).success).toBe(false);
    expect(emrHljlEntity.safeParse({ jlwzsj: '  ', jlrq: '08:30' }).success).toBe(false);
    expect(emrHljlEntity.safeParse({ jlwzsj: null, jlrq: '08:30' }).success).toBe(false);
    const ok = { jlwzsj: '2026-12-20', jlrq: '08:30', bqhlcontent: 'Chăm sóc' };
    expect(emrHljlEntity.parse(ok)).toEqual(ok);
    // Khóa hoa/thường như helper UI (VO thật là jlwzsj/jlrq thường).
    expect(emrHljlEntity.safeParse({ JLWZSJ: '2026-12-20', Jlrq: '08:30' }).success).toBe(true);
  });

  it('hljl payload/route: blId+zyh bắt buộc ở BFF, payload bọc [data] giữ nguyên', () => {
    expect(hljlSubmitPayload({ jlwzsj: '2026-12-20', jlrq: '08:30' }, 'bl-1', '01000')).toEqual({
      data: [{ jlwzsj: '2026-12-20', jlrq: '08:30' }], blId: 'bl-1', zyh: '01000',
    });
    const route = read('src/app/api/emr/nursing/route.ts');
    expect(route).toContain('data: emrHljlEntity, blId: emrReqStr, zyh: emrReqStr');
    // Load rỗng giữ nguyên: zyh/blId không bắt buộc ở GET (backend trả []
    // khi thiếu một trong hai, UI emptyText giải thích) — không đổi scope.
    expect(route).toContain('zyh: emrStr, blId: emrStr, kssj: emrDate, jssj: emrDate');
  });

  it('hljl UI: form required blId/jlwzsj/jlrq + ensure trường lâm sàng khi lưới rỗng', () => {
    const nursing = read('src/components/EmrNursingViews145.tsx');
    expect(nursing).toContain("requiredFields={['blId', 'jlwzsj', 'jlrq']}");
    expect(nursing).toContain("'bqhlcontent', 'hsqm'");
    expect(nursing).toContain('Chưa có ghi chép — cần nhập đúng Số nhập viện + Mã bệnh án (blId)');
  });
});
