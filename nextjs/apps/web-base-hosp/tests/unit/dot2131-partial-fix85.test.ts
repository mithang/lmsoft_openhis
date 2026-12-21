import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { medicineDetailRow } from '@/components/MedicineDetail';
import {
  chargeItemDetailRow,
  chargeItemDuplicateCount,
} from '@/components/ChargeItemDetail';
import { supplierDetailState } from '@/components/SupplierDetail';

// dot-2131 (partial-fix85): 3 trang chi tiết base-hosp còn `json.data`
// trần (mẫu MedicineDetail web-pds dot-2128). Spec BFF: thuoc/thu-phi
// chỉ trả data khi find*ByCode khớp đúng mã đã xin, dòng qua
// MedicineSchema/ChargeItemSchema optStr/optNum; suppliers data là
// mảng dòng SupplierSchema nullableStr đúng 4 field.
const med = (over: Record<string, unknown> = {}) => ({
  ypId: 980, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'ASPL',
  zxdw: 'viên', djdw: 'viên', lsj: 1200.5, pfj: 1000, jx: '3',
  yfCode: 'U', ycmc: 'Nhà máy dược', ypgg: '100mg', jl: 100,
  jldw: 'mg', bzs: 10, bzdw: 'hộp', ybdm: 'BH01', zt: '1',
  ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0.2, ...over,
});
const charge = (over: Record<string, unknown> = {}) => ({
  sfxmId: 11, sfxmCode: '20240613', sfxmmc: 'Khám bệnh', sfdlCode: '01',
  py: 'KB', dw: 'lần', dj: 50000, zfbl: 0.2, zfxz: '1', mzzybz: '1',
  sfbz: '1', ybdm: 'BH02', gg: '', sccj: '', dllx: '1', ...over,
});

describe('dot-2131 detail json.data guard (web-base-hosp)', () => {
  it('thuốc/hạng mục thật đúng mã giữ nguyên, mã đệm trắng vẫn khớp', () => {
    expect(medicineDetailRow(med(), '00001904-1')).toEqual(med());
    expect(medicineDetailRow(med(), ' 00001904-1 ')?.ypmc).toBe('Aspirin');
    expect(chargeItemDetailRow(charge(), '20240613')).toEqual(charge());
    expect(chargeItemDetailRow(charge(), ' 20240613 ')?.sfxmmc).toBe('Khám bệnh');
  });

  it('data không object / rỗng / khác mã / thiếu mã -> null (lỗi tường minh)', () => {
    for (const bad of [null, undefined, 5, 'Aspirin', true, [], [med()], {}]) {
      expect(medicineDetailRow(bad, '00001904-1')).toBeNull();
      expect(chargeItemDetailRow(bad, '20240613')).toBeNull();
    }
    for (const badCode of [undefined, null, '', '   ', 1904, true, {}, []]) {
      expect(medicineDetailRow(med({ ypCode: badCode }), '00001904-1')).toBeNull();
      expect(chargeItemDetailRow(charge({ sfxmCode: badCode }), '20240613')).toBeNull();
    }
    expect(medicineDetailRow(med({ ypCode: '00001904-2' }), '00001904-1')).toBeNull();
    expect(chargeItemDetailRow(charge({ sfxmCode: '999' }), '20240613')).toBeNull();
    expect(medicineDetailRow(med(), '   ')).toBeNull();
    expect(chargeItemDetailRow(charge(), '')).toBeNull();
  });

  it('field lệch kiểu chuẩn hoá đúng optStr/optNum BFF, giá 0 thật giữ nguyên', () => {
    const m = medicineDetailRow(
      med({ ypmc: { name: 'A' }, jx: 3, jl: '100', lsj: '1200.5', pfj: Infinity, zfbl: NaN, zt: true, ypId: '980' }),
      '00001904-1',
    );
    expect(m).toMatchObject({ ypmc: null, jx: '3', jl: null, lsj: null, pfj: null, zfbl: null, zt: null, ypId: null });
    const c = chargeItemDetailRow(
      charge({ sfxmmc: ['Khám'], dj: '50000', zfbl: true, mzzybz: 1, sfxmId: '11' }),
      '20240613',
    );
    expect(c).toMatchObject({ sfxmmc: null, dj: null, zfbl: null, mzzybz: '1', sfxmId: null });
    expect(medicineDetailRow(med({ lsj: 0, pfj: 0 }), '00001904-1')).toMatchObject({ lsj: 0, pfj: 0 });
    expect(chargeItemDetailRow(charge({ dj: 0 }), '20240613')).toMatchObject({ dj: 0 });
  });

  it('duplicateCount chỉ nguyên >= 1, rác lùi 1', () => {
    expect(chargeItemDuplicateCount(5)).toBe(5);
    expect(chargeItemDuplicateCount(1)).toBe(1);
    for (const bad of [undefined, null, 0, -2, 2.5, '5', NaN, Infinity, true, {}, []]) {
      expect(chargeItemDuplicateCount(bad)).toBe(1);
    }
  });

  it('supplier: data không mảng -> null; mảng không khớp -> row null; dòng rác lọc, nullableStr chuẩn hoá', () => {
    for (const bad of [null, undefined, 5, 'x', true, {}, { gysCode: 'G1' }]) {
      expect(supplierDetailState(bad, 'G1')).toBeNull();
    }
    expect(supplierDetailState([], 'G1')).toEqual({ row: null });
    expect(supplierDetailState([null, 'x', 5, [], { gysCode: 'G2' }], 'G1')).toEqual({ row: null });
    expect(supplierDetailState([{ gysCode: 'G1' }], '   ')).toEqual({ row: null });
    const hit = supplierDetailState(
      [null, { gysId: 3526, gysCode: ' G1 ', gysmc: 'NCC A', py: ['A'] }],
      'G1',
    );
    expect(hit?.row).toMatchObject({ gysId: '3526', gysCode: ' G1 ', gysmc: 'NCC A', py: null });
  });

  it('component guard envelope ok===true + json hỏng, không set thẳng json.data', () => {
    const read = (f: string) =>
      readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
    for (const f of ['MedicineDetail.tsx', 'ChargeItemDetail.tsx', 'SupplierDetail.tsx']) {
      const s = read(f);
      expect(s).toContain('res.json().catch(() => null)');
      expect(s).toContain('payload.ok === true');
      expect(s).not.toContain('setRow(json.data)');
    }
    expect(read('ChargeItemDetail.tsx')).not.toContain('json.duplicateCount ?? 1');
    expect(read('SupplierDetail.tsx')).not.toContain('json.data.find');
  });
});
