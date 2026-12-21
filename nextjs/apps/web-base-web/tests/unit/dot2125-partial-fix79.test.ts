import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { BaseRowsSchema } from '@/lib/base-api';

// dot-2125 (partial-fix79, mau herp dot-2124): action list con khai
// 'any' (z.unknown passthrough) du spec BaseController .NET tra
// List<Node>/IList<entity> — dong null/rac lot thang crash render
// cay/luoi, data khong phai mang cung lot. Doi 'rows'
// (BaseRowsSchema dot-2114 loc dong object that, non-array
// fail-closed). BHYT Yb*, gia, xls giu 'any' (khong dung).
describe('dot-2125 base-web any-list -> rows (partial-fix79)', () => {
  it('action list spec List<Node>/IList khai rows', () => {
    for (const a of [
      'ItemsType_GetTreeJson', // Select Node ToList (BaseController.Sys2)
      'SysMedicineFormulation_GetDosageTree', // Select Node ToList (Catalog)
      'SysMedicine_GetUsageFloat', // IList<SysMedicineUsageEntity>
    ]) {
      expect(BASE_READ_ACTIONS[a], a).toBe('rows');
    }
  });

  it('BHYT/gia/xls giu any, khong doi mu', () => {
    for (const a of [
      'SysMedicine_GetFloatingYPXXJson',
      'SysMedicine_GetYbName',
      'SysMedicine_GetFloatingYPXNHXXJson',
      'SysChargeItem_GetYbbxblData',
      'SysMedicine_GetItemDetailsByCode',
    ]) {
      expect(BASE_READ_ACTIONS[a], a).toBe('any');
    }
    expect(BASE_WRITE_ACTIONS.Staff_OutpatientExport).toBe('any');
  });

  it('rows dong rac fail-closed (dot-2375, het loc lang), non-array fail-closed', () => {
    expect(
      BaseRowsSchema.safeParse([{ id: '1', text: 'A' }, null, 7, 'x', [1]]).success,
    ).toBe(false);
    expect(BaseRowsSchema.parse([{ id: '1', text: 'A' }])).toEqual([{ id: '1', text: 'A' }]);
    expect(BaseRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, {}, 'x', 5]) {
      expect(() => BaseRowsSchema.parse(bad), String(bad)).toThrow();
    }
  });
});
