import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ChargeItemSchema,
  MedicineSchema,
  PageDataSchema,
  typedRows,
} from '@/lib/manage-api';

// dot-2265 (verify257 partial-fix217): field-level Medicine/
// ChargeItem web-base-hosp. Spec .NET trực tiếp:
// BaseDataController.GetMedicinePage/GetChargeItemPage/
// GetMaterialItemPage BusResult<PageResponseRow<List<
// SysMedicineVVO/SysChargeItemVO>>>, service null -> FAIL;
// SysMedicineService lọc zt="1" trên view V_C_xt_yp;
// ChargeItemService join trái dllx=c.Name, where
// a.sfdlCode=b.dlCode + zt="1". VO/entity khớp: ypId int
// [Required], ypCode/ypmc/zt [Required], lsj decimal;
// sfxmId int PK identity, sfxmCode/sfxmmc/sfdlCode
// [Required], dj/zfbl decimal -> reqStr/reqInt/reqNum.
// Field [Required] còn lại lúc đó qua nullableStr/nullableNum;
// dot-2272 probe toàn bảng siết tiếp py/zxdw/djdw/bzdw/dlCode/
// zfxz/ybbz + bzs/zfbl (Medicine) và py/zfxz/mzzybz/sfbz
// (ChargeItem) thành required, chỉ ycmc/dw trắng thật giữ
// nullable — test dưới cập nhật theo, khóa spec ở dot2272.
const med = (over: Record<string, unknown> = {}) => ({
  ypId: 822, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'aspl',
  zxdw: 'vien', djdw: 'hop', lsj: 6.968, pfj: 5.36, jx: '3',
  yfCode: null, ycmc: 'Nha may', ypgg: '100mg', jl: 30,
  jldw: 'mg', bzs: 30, bzdw: 'hop', ybdm: null, zt: '1',
  ybbz: '1', dlCode: '01', zfxz: '4', zfbl: 0, ...over,
});
const charge = (over: Record<string, unknown> = {}) => ({
  sfxmId: 2305, sfxmCode: '20240613', sfxmmc: 'So kham',
  sfdlCode: '04', py: 'MZSC', dw: 'lan', dj: 1, zfbl: 1,
  zfxz: '4', mzzybz: '0', sfbz: '1', ybdm: null, gg: null,
  sccj: null, dllx: null, ...over,
});

describe('dot-2265 Medicine/ChargeItem field-level (web-base-hosp)', () => {
  it('dòng probe thật giữ nguyên: ypId/lsj/zfbl/dj 0 thật, ycmc/dllx null', () => {
    expect(MedicineSchema.parse(med())).toMatchObject(med());
    expect(MedicineSchema.parse(med({ ypId: 0, lsj: 0, ycmc: null })))
      .toMatchObject({ ypId: 0, lsj: 0, ycmc: null, zfbl: 0 });
    expect(ChargeItemSchema.parse(charge())).toMatchObject(charge());
    // zfbl âm hợp lệ theo VO (tự trả định mức), dj 0 thật giữ.
    expect(ChargeItemSchema.parse(charge({ dj: 0, zfbl: -2300 })))
      .toMatchObject({ dj: 0, zfbl: -2300 });
    // Field nullable còn lại: thiếu/null/trắng giữ (ycmc/dw
    // trắng thật probe dot-2272).
    const sparse = med();
    delete (sparse as Record<string, unknown>).ycmc;
    delete (sparse as Record<string, unknown>).pfj;
    expect(MedicineSchema.parse(sparse).ycmc).toBeUndefined();
    expect(MedicineSchema.parse(med({ ycmc: '', pfj: null })).ycmc).toBe('');
    expect(ChargeItemSchema.parse(charge({ dw: '' })).dw).toBe('');
    expect(ChargeItemSchema.parse(charge({ dw: null })).dw).toBeNull();
  });

  it('field required thiếu/null/trắng/sai kiểu fail-closed', () => {
    for (const f of ['ypId', 'ypCode', 'ypmc', 'lsj', 'zt']) {
      const row = med();
      delete (row as Record<string, unknown>)[f];
      expect(MedicineSchema.safeParse(row).success, `thieu ${f}`).toBe(false);
      expect(MedicineSchema.safeParse(med({ [f]: null })).success, `null ${f}`).toBe(false);
    }
    for (const f of ['sfxmId', 'sfxmCode', 'sfxmmc', 'sfdlCode', 'dj', 'zfbl']) {
      const row = charge();
      delete (row as Record<string, unknown>)[f];
      expect(ChargeItemSchema.safeParse(row).success, `thieu ${f}`).toBe(false);
      expect(ChargeItemSchema.safeParse(charge({ [f]: null })).success, `null ${f}`).toBe(false);
    }
    for (const bad of ['', '   ', 42, true, {}, []]) {
      expect(MedicineSchema.safeParse(med({ ypCode: bad })).success).toBe(false);
      expect(MedicineSchema.safeParse(med({ zt: bad })).success).toBe(false);
      expect(ChargeItemSchema.safeParse(charge({ sfxmCode: bad })).success).toBe(false);
      expect(ChargeItemSchema.safeParse(charge({ sfdlCode: bad })).success).toBe(false);
    }
    for (const bad of ['822', 1.5, true, {}, [], NaN, Infinity, 2147483648]) {
      expect(MedicineSchema.safeParse(med({ ypId: bad })).success, String(bad)).toBe(false);
      expect(ChargeItemSchema.safeParse(charge({ sfxmId: bad })).success, String(bad)).toBe(false);
    }
    for (const bad of ['6.968', true, {}, [], NaN, Infinity]) {
      expect(MedicineSchema.safeParse(med({ lsj: bad })).success, String(bad)).toBe(false);
      expect(ChargeItemSchema.safeParse(charge({ dj: bad })).success, String(bad)).toBe(false);
      expect(ChargeItemSchema.safeParse(charge({ zfbl: bad })).success, String(bad)).toBe(false);
    }
  });

  it('field nullable strict kiểu: sai kiểu fail thay vì ép chuỗi/nuốt null', () => {
    for (const f of ['py', 'zxdw', 'djdw', 'jx', 'yfCode', 'ycmc', 'ypgg', 'jldw', 'bzdw', 'ybdm', 'ybbz', 'dlCode', 'zfxz']) {
      for (const bad of [42, true, {}, []]) {
        expect(MedicineSchema.safeParse(med({ [f]: bad })).success, `${f}=${String(bad)}`).toBe(false);
      }
    }
    for (const f of ['pfj', 'jl', 'bzs', 'zfbl']) {
      for (const bad of ['1', true, {}, [], NaN, Infinity]) {
        expect(MedicineSchema.safeParse(med({ [f]: bad })).success, `${f}=${String(bad)}`).toBe(false);
      }
    }
    for (const f of ['py', 'dw', 'zfxz', 'mzzybz', 'sfbz', 'ybdm', 'gg', 'sccj', 'dllx']) {
      for (const bad of [42, true, {}, []]) {
        expect(ChargeItemSchema.safeParse(charge({ [f]: bad })).success, `${f}=${String(bad)}`).toBe(false);
      }
    }
  });

  it('typedRows/PageData: rỗng thật [] giữ, dòng {} hỏng fail', () => {
    expect(typedRows(MedicineSchema).parse([])).toEqual([]);
    expect(typedRows(ChargeItemSchema).parse([])).toEqual([]);
    expect(typedRows(MedicineSchema).safeParse([{}]).success).toBe(false);
    expect(typedRows(ChargeItemSchema).safeParse([{}]).success).toBe(false);
    expect(PageDataSchema(MedicineSchema, 1, 20).parse({ rows: [], total: 0 }).rows).toEqual([]);
    expect(PageDataSchema(ChargeItemSchema, 1, 20).parse({ rows: [charge()], total: 1 }).rows)
      .toHaveLength(1);
  });

  it('source-lock: không còn optStr/optNum trong manage-api', () => {
    const src = readFileSync(new URL('../../src/lib/manage-api.ts', import.meta.url), 'utf8');
    expect(src).not.toContain('const optStr');
    expect(src).not.toContain('const optNum');
    expect(src).toContain('    ypId: reqInt,');
    expect(src).toContain('    lsj: reqNum,');
    expect(src).toContain('    py: reqStr,');
    expect(src).toContain('    ycmc: nullableStr,');
    expect(src).toContain('    dw: nullableStr,');
    expect(src).toContain('    sfxmId: reqInt,');
    expect(src).toContain('    dj: reqNum,');
    expect(src).toContain('    dllx: nullableStr,');
  });
});
