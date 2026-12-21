import { describe, expect, it } from 'vitest';
import { HERP_READ_ACTIONS } from '@/lib/herp-actions';
import { HerpRowsSchema, parseHerpEnvelope } from '@/lib/herp-api';

// dot-2124 (partial-fix78): 9 action list con khai 'any'
// (z.unknown passthrough) du spec .NET tra List<VO>/mang object —
// dong null/rac crash render client (KiemKeClient r.pdId, luoi cay
// TypeList/WarehouseList), data khong phai mang lot thang. Doi
// 'rows' (HerpRowsSchema dot-2114 loc dong rac, non-array
// fail-closed); KfWzUnit FindEntity don/null -> 'row'. Scalar/
// object that giu 'any'.
describe('dot-2124 herp any-list -> rows (partial-fix78)', () => {
  it('9 action list spec List<VO>/JArray/object[] khai rows, KfWzUnit row', () => {
    for (const a of [
      'TypeList', // TreeGridJson JArray (TreeModels.cs)
      'WarehouseList', // TreeGridJson JArray
      'CurrentUserDepartment', // IList<SysDepartmentVEntity>
      'CommonAuditState', // object[] {id,text}
      'InventoryDates', // List<VInventoryDateDropDownEntity>
      'CarryLsjzDate', // List<SelectVo> GetlsjzDateTime
      'CarryJzJssjDate', // List<SelectVo> + chen ''/'Hien tai'
      'PsiByKf', // MonthlySummaryDTO[3]
      'RkCountByLx', // List<ClassificationStatisticsEntity>
    ]) {
      expect(HERP_READ_ACTIONS[a], a).toBe('rows');
    }
    expect(HERP_READ_ACTIONS.KfWzUnit).toBe('row'); // FindEntity don/null
  });

  it('object don: dot-2126 doi row theo spec HerpController (needle cu any stale)', () => {
    for (const a of [
      'ProductCode', 'CheckProductCode', 'ProductJurisdiction',
      'GenerateRkdh', 'NewCkdh', 'NewPlanBillNo', 'CheckTemporaryBill',
      'GenerateLossDjh', 'LastCarryTime', 'PendingCount', 'NeedDeal',
    ]) {
      expect(HERP_READ_ACTIONS[a], a).toBe('row'); // dot-2126
    }
  });

  it('envelope rows: dong rac fail-closed, dong that giu (dot-2207)', () => {
    expect(() =>
      parseHerpEnvelope(
        { code: 10000, data: [{ pdId: 5, pdsj: '2026-12-21' }, null, 7, 'x', [1]] },
        HerpRowsSchema,
      ),
    ).toThrow();
    expect(
      parseHerpEnvelope(
        { code: 10000, data: [{ pdId: 5, pdsj: '2026-12-21' }] },
        HerpRowsSchema,
      ),
    ).toEqual([{ pdId: 5, pdsj: '2026-12-21' }]);
    expect(parseHerpEnvelope({ code: 10000, data: [] }, HerpRowsSchema)).toEqual([]);
    for (const bad of [null, {}, 'x', 5]) {
      expect(
        () => parseHerpEnvelope({ code: 10000, data: bad }, HerpRowsSchema),
        String(bad),
      ).toThrow();
    }
  });
});
