import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { BaseRowsSchema, baseRowSchemaForAction } from '@/lib/base-api';

// dot-2125 (partial-fix79, mau herp dot-2124): action list con khai
// 'any' (z.unknown passthrough) du spec BaseController .NET tra
// List<Node>/IList<entity> — dong null/rac lot thang crash render
// cay/luoi, data khong phai mang cung lot. Doi 'rows'
// (BaseRowsSchema dot-2114, dot-2182 fail-closed dong object/non-array
// fail-closed); object don {image}/{valid}/{orgId,...} -> 'row'.
// BHYT Yb*/Gzyb*, Report tree, gia, xls giu 'any' (khong dung).
describe('dot-2125 base-hosp any-list -> rows/row (partial-fix79)', () => {
  it('action list spec List<Node>/IList khai rows', () => {
    for (const a of [
      'ItemsType_GetTreeJson', // Select Node ToList (BaseController.Sys2)
      'SysMedicineFormulation_GetDosageTree', // Select Node ToList (Catalog)
      'RoleAuthorize_GetPermissionTree', // Select Node ToList (Sys)
      'Project_TreeViewdata', // List<object> Node (Sys2)
      'SysMedicine_GetUsageFloat', // IList<SysMedicineUsageEntity>
    ]) {
      expect(BASE_READ_ACTIONS[a], a).toBe('rows');
    }
  });

  it('object don khai row', () => {
    for (const a of [
      'Staff_GetFormPicture', // {image}
      'Staff_CheckEamil', // {valid}
      'Consult_InitConsultInfo', // {orgId,orgName,ksCode,ksmc}
    ]) {
      expect(BASE_READ_ACTIONS[a], a).toBe('row');
    }
  });

  it('BHYT/Report/gia/xls giu any, khong doi mu', () => {
    for (const a of [
      'SysMedicine_GetFloatingYPXXJson',
      'SysMedicine_GetYbName',
      'SysMedicine_GetFloatingYPXNHXXJson',
      // SysChargeItem_GetYbbxblData typed 'rows' dot-2468 (review 57).
      // dot-2469 (review 57): floating BHYT SysMedicine typed
      // 'rows' nullable, GetItemDetailsByCode typed 'row'.
      'SysChargeItem_GetYbbxblData',
      // Gzyb* typed 'row' dot-2456 (review 53), khong con 'any'.
      'ReportManagement_GetReportMXTree',
      'ReportManagement_GetReportTree',
    ]) {
      expect(BASE_READ_ACTIONS[a], a).toBe('any');
    }
    expect(BASE_WRITE_ACTIONS.Staff_OutpatientExport).toBe('row'); // dot-2482 typed file
  });

  it('rows dong rac fail-closed (dot-2182), dong that giu, non-array fail; row object/null', () => {
    expect(BaseRowsSchema.parse([{ id: '1', text: 'A' }])).toEqual([
      { id: '1', text: 'A' },
    ]);
    expect(() =>
      BaseRowsSchema.parse([{ id: '1', text: 'A' }, null, 7, 'x', [1]]),
    ).toThrow();
    expect(BaseRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, {}, 'x', 5]) {
      expect(() => BaseRowsSchema.parse(bad), String(bad)).toThrow();
    }
    // dot-2379: export record lỏng đã gỡ; 'row' đi qua schema typed
    // theo action (Staff_CheckEamil {valid:0|1}, dot-2362) + nullable
    // như callBase, {} / mảng / valid sai kiểu fail-closed.
    const row = baseRowSchemaForAction('Staff_CheckEamil').nullable();
    expect(row.parse({ valid: 1 })).toEqual({ valid: 1 });
    expect(row.parse(null)).toBeNull();
    expect(() => row.parse([{ valid: 1 }])).toThrow();
    expect(() => row.parse({})).toThrow();
  });
});
