import { describe, expect, it } from 'vitest';
import {
  hljlSubmitPayload, rowKeyValue, ruleFormFromItem, templateDutyListJson,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1328 (idfield-scan §EMR/§4.3-4.5): Rules sửa mất khóa do list+case,
 * TemplateDuty list mảng/Id vs JSON string/gxId, SubmitHljl data object vs
 * List, fallback zyh/mzh trong rowKeyValue. DTO gốc: EmrRequests.cs
 * SubmitRule/AssignTemplateDuty(list string)/SubmitHljl(data List+blId+zyh),
 * TemplateCtrlRequestDto{gxId,dutyCode,dutyName,ctrlLevel int,zt string},
 * GetRuleItem trả ToList() entity PascalCase, GetblmbDuty khóa Id.
 */
describe('dot-1328 — EMR Rules/TemplateDuty/Hljl payload', () => {
  it('Rules: data[0] PascalCase map sang form lowercase, id thật + czlx update', () => {
    const form = ruleFormFromItem([{
      Id: 'rule-1', Bllx: 'BL01', RulesType: '1', RulesDay: 3,
      Remark: 'ghi chú', Px: 2, OrganizeId: 'org-1', zt: '1',
    }]);
    expect(form).toEqual({
      bllx: 'BL01', rulesType: '1', rulesDay: '3', remark: 'ghi chú',
      px: '2', id: 'rule-1', czlx: 'update',
    });
    // Object đơn lowercase (fallback row list) vẫn map đúng; rỗng -> null.
    expect(ruleFormFromItem({ id: 'r2', bllx: 'BL02' })?.czlx).toBe('update');
    expect(ruleFormFromItem([])).toBeNull();
    expect(ruleFormFromItem(null)).toBeNull();
    expect(ruleFormFromItem([{ Bllx: 'BL03' }])?.czlx).toBe('insert');
  });

  it('TemplateDuty: JSON string, Id->gxId, ctrlLevel int, zt string, bỏ trường thừa', () => {
    const json = templateDutyListJson([
      { Id: 'gx-1', mbId: 'mb-1', dutyCode: 'Doctor', dutyName: 'Bác sĩ', ctrlLevel: '2', zt: 1, OrganizeId: 'org-1' },
      { gxId: 'gx-2', dutyCode: 'Nurse', dutyName: 'Điều dưỡng', ctrlLevel: 0, zt: '0' },
      { dutyCode: 'New', dutyName: 'Mới' },
    ]);
    expect(typeof json).toBe('string');
    expect(JSON.parse(json)).toEqual([
      { gxId: 'gx-1', dutyCode: 'Doctor', dutyName: 'Bác sĩ', ctrlLevel: 2, zt: '1' },
      { gxId: 'gx-2', dutyCode: 'Nurse', dutyName: 'Điều dưỡng', ctrlLevel: 0, zt: '0' },
      { gxId: '', dutyCode: 'New', dutyName: 'Mới', ctrlLevel: 0, zt: '1' },
    ]);
  });

  it('Hljl: data bọc [data] kèm blId/zyh (DTO List<HljldataVO>)', () => {
    expect(hljlSubmitPayload({ Id: 'h1', tw: '37' }, 'bl-1', '01000')).toEqual({
      data: [{ Id: 'h1', tw: '37' }], blId: 'bl-1', zyh: '01000',
    });
  });

  it('rowKeyValue: không fallback zyh/mzh, Id thật vẫn thắng', () => {
    expect(rowKeyValue({ zyh: '01000' })).toBe('');
    expect(rowKeyValue({ mzh: 'MZ01' })).toBe('');
    expect(rowKeyValue({ zyh: '01000', Id: 'x' })).toBe('x');
    expect(rowKeyValue({ ID: 'ct-1' })).toBe('ct-1');
    expect(rowKeyValue({ blid: 'b1' })).toBe('b1');
  });
});
