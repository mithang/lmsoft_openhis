import { describe, expect, it } from 'vitest';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS } from '@/lib/herp-actions';
import { HerpRowSchema, parseHerpEnvelope } from '@/lib/herp-api';

// dot-2126 (partial-fix80): 15 action doc con khai 'any'
// (z.unknown passthrough) du spec HerpController* tra anonymous
// object don — mang/scalar rac lot thang crash client doc
// .pdh/.message/.productCode. Doi 'row' (HerpRowSchema.nullable:
// object giu nguyen, null giu, rac fail-closed) va go han kind
// 'any' khoi HerpResultKind/herp-bff.
describe('dot-2126 herp any-object -> row (partial-fix80)', () => {
  it('15 action object don spec .NET khai row', () => {
    for (const a of [
      'ProductCode', // {productCode} HerpController.cs
      'CheckProductCode', // {exists,id}
      'ProductJurisdiction', // Ok {message} HerpController.Storage.cs
      'GenerateRkdh', // {pdh,message}
      'NewCkdh', 'NewZjckdh', 'NewNbthdh', 'NewCkzksdh', 'NewKsSldh', // {pdh}
      'NewPlanBillNo', // {cgdh,pdh} HerpController.Bill.cs
      'CheckTemporaryBill', // {message,entity}
      'GenerateLossDjh', // {djh,pdh}
      'LastCarryTime', // {message,jzsj}
      'PendingCount', // NeedDealCountVO (HomeApp.GetPendingCount)
      'NeedDeal', // {html}
    ]) {
      expect(HERP_READ_ACTIONS[a], a).toBe('row');
    }
  });

  it('khong action nao con kind any', () => {
    for (const [name, kind] of [
      ...Object.entries(HERP_READ_ACTIONS),
      ...Object.entries(HERP_WRITE_ACTIONS),
    ]) {
      expect(['paged', 'rows', 'row', 'ack'], name).toContain(kind);
    }
  });

  it('envelope row: object giu nguyen, null giu, rac fail-closed', () => {
    const schema = HerpRowSchema.nullable();
    expect(parseHerpEnvelope({ code: 10000, data: { pdh: 'RK001' } }, schema)).toEqual({ pdh: 'RK001' });
    expect(parseHerpEnvelope({ code: 10000, data: null }, schema)).toBeNull();
    for (const bad of [[{ pdh: 'x' }], 'RK001', 5, true]) {
      expect(
        () => parseHerpEnvelope({ code: 10000, data: bad }, schema),
        String(bad),
      ).toThrow();
    }
  });
});
