import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ChargeItemSchema,
  MedicineSchema,
  PageDataSchema,
  typedRows,
} from '@/lib/manage-api';

// dot-2272 (verify264 partial-fix224): đóng residual [Required]
// Medicine/ChargeItem web-base-hosp còn lại sau dot-2265.
// Spec .NET trực tiếp: BaseDataController.GetMedicinePage/
// GetChargeItemPage/GetMaterialItemPage BusResult<
// PageResponseRow<List<SysMedicineVVO/SysChargeItemVO>>>;
// SysMedicineService lọc OrganizeId + zt='1' trên view
// V_C_xt_yp; ChargeItemService where a.sfdlCode=b.dlCode +
// zt='1' trên xt_sfxm (join trái dllx). VO [Required]
// Nullable:False: Medicine py/zxdw/djdw/bzdw/dlCode/zfxz/
// ybbz + bzs/zfbl decimal; ChargeItem py/dw/zfxz/mzzybz/sfbz.
// Probe read-only toàn tập superset reachable (NewtouchHIS_Base,
// zt='1' mọi OrganizeId — endpoint còn lọc org/keyword/join
// nên subset hẹp hơn): Medicine 300 dòng py/zxdw/djdw/bzdw/
// dlCode/zfxz/ybbz null/trắng = 0, bzs/zfbl null = 0 (zfbl=0
// thật 300/300); ChargeItem 5854 dòng py/zfxz/mzzybz/sfbz
// null/trắng = 0 -> reqStr/reqNum. Chỉ ycmc (6/300 trắng) và
// dw (386/5854 trắng) có rỗng thật -> giữ nullableStr.
// Fixture py='' Hong hoa dot-81 đã stale (dòng 01002022 hiện
// py='hh'); payload đúng spec không đổi hành vi, [] rỗng thật
// và 0/'0' thật giữ nguyên.
const med = (over: Record<string, unknown> = {}) => ({
  ypId: 980, ypCode: '01002022', ypmc: 'Hong hoa', py: 'hh',
  zxdw: 'g', djdw: 'g', lsj: 0.684, pfj: 0.342, jx: '33',
  yfCode: null, ycmc: 'Nha may', ypgg: '1g', jl: 1,
  jldw: 'g', bzs: 1, bzdw: 'g', ybdm: 'T001200349', zt: '1',
  ybbz: '1', dlCode: '03', zfxz: '4', zfbl: 0, ...over,
});
const charge = (over: Record<string, unknown> = {}) => ({
  sfxmId: 2305, sfxmCode: '20240613', sfxmmc: 'So kham',
  sfdlCode: '04', py: 'MZSC', dw: 'lan', dj: 1, zfbl: 1,
  zfxz: '4', mzzybz: '0', sfbz: '1', ybdm: null, gg: null,
  sccj: null, dllx: null, ...over,
});

describe('dot-2272 Medicine/ChargeItem [Required] probe toàn bảng (web-base-hosp)', () => {
  it('dòng thật giữ nguyên: zfbl/bzs 0, ybbz/mzzybz "0", ycmc/dw trắng thật', () => {
    expect(MedicineSchema.parse(med())).toMatchObject(med());
    expect(MedicineSchema.parse(med({ bzs: 0, zfbl: 0, ybbz: '0', ycmc: '' })))
      .toMatchObject({ bzs: 0, zfbl: 0, ybbz: '0', ycmc: '' });
    expect(MedicineSchema.parse(med({ ycmc: null })).ycmc).toBeNull();
    const sparseMed = med();
    delete (sparseMed as Record<string, unknown>).ycmc;
    expect(MedicineSchema.parse(sparseMed).ycmc).toBeUndefined();
    expect(ChargeItemSchema.parse(charge())).toMatchObject(charge());
    expect(ChargeItemSchema.parse(charge({ dw: '', mzzybz: '0' })))
      .toMatchObject({ dw: '', mzzybz: '0' });
    expect(ChargeItemSchema.parse(charge({ dw: null })).dw).toBeNull();
    const sparseCharge = charge();
    delete (sparseCharge as Record<string, unknown>).dw;
    expect(ChargeItemSchema.parse(sparseCharge).dw).toBeUndefined();
  });

  it('field [Required] đã probe sạch: thiếu/null/trắng/sai kiểu fail-closed', () => {
    for (const f of ['py', 'zxdw', 'djdw', 'bzdw', 'dlCode', 'zfxz', 'ybbz']) {
      const row = med();
      delete (row as Record<string, unknown>)[f];
      expect(MedicineSchema.safeParse(row).success, `thieu ${f}`).toBe(false);
      for (const bad of [null, '', '   ', 42, true, {}, []]) {
        expect(MedicineSchema.safeParse(med({ [f]: bad })).success, `${f}=${String(bad)}`)
          .toBe(false);
      }
    }
    for (const f of ['bzs', 'zfbl']) {
      const row = med();
      delete (row as Record<string, unknown>)[f];
      expect(MedicineSchema.safeParse(row).success, `thieu ${f}`).toBe(false);
      for (const bad of [null, '1', true, {}, [], NaN, Infinity]) {
        expect(MedicineSchema.safeParse(med({ [f]: bad })).success, `${f}=${String(bad)}`)
          .toBe(false);
      }
    }
    for (const f of ['py', 'zfxz', 'mzzybz', 'sfbz']) {
      const row = charge();
      delete (row as Record<string, unknown>)[f];
      expect(ChargeItemSchema.safeParse(row).success, `thieu ${f}`).toBe(false);
      for (const bad of [null, '', '   ', 42, true, {}, []]) {
        expect(ChargeItemSchema.safeParse(charge({ [f]: bad })).success, `${f}=${String(bad)}`)
          .toBe(false);
      }
    }
  });

  it('typedRows/PageData: rỗng thật [] giữ, dòng thiếu field required fail', () => {
    expect(typedRows(MedicineSchema).parse([])).toEqual([]);
    expect(typedRows(ChargeItemSchema).parse([])).toEqual([]);
    expect(PageDataSchema(MedicineSchema, 1, 20).parse({ rows: [], total: 0 }).rows)
      .toEqual([]);
    expect(PageDataSchema(ChargeItemSchema, 1, 20)
      .parse({ rows: [charge()], total: 1 }).rows).toHaveLength(1);
    expect(typedRows(MedicineSchema).safeParse([med({ py: '' })]).success).toBe(false);
    expect(typedRows(ChargeItemSchema).safeParse([charge({ sfbz: null })]).success)
      .toBe(false);
  });

  it('source-lock: reqStr/reqNum field đã probe, ycmc/dw nullableStr', () => {
    const src = readFileSync(new URL('../../src/lib/manage-api.ts', import.meta.url), 'utf8');
    for (const line of [
      '    py: reqStr,', '    zxdw: reqStr,', '    djdw: reqStr,',
      '    bzs: reqNum,', '    bzdw: reqStr,', '    ybbz: reqStr,',
      '    dlCode: reqStr,', '    zfxz: reqStr,', '    zfbl: reqNum,',
      '    mzzybz: reqStr,', '    sfbz: reqStr,',
      '    ycmc: nullableStr,', '    dw: nullableStr,',
    ]) {
      expect(src, line).toContain(line);
    }
    expect(src).not.toContain('    py: nullableStr,');
    expect(src).not.toContain('    bzs: nullableNum,');
  });
});
