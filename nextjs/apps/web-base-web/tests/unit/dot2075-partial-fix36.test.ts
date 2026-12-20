import { describe, expect, it } from 'vitest';
import { CashPaySchema, DepartSchema, PatientNatureSchema } from '@/lib/catalog';
import { ChargeItemSchema, MedicineSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): looseStr/optStr/optNum/
 * nullableStr/Num Base Web từng cho Infinity/NaN qua thành mã/giá giả,
 * bool thành mã ở field không phải cờ, object/mảng ném vỡ cả danh
 * sách. Nay chỉ chuỗi thật (nguyên văn, kể cả 'Infinity'/'true') + số
 * hữu hạn qua; sai kiểu thành null. zt/yjbz bool .NET thật vẫn giữ.
 */
describe('dot-2075 base-web loose/nullable guard', () => {
  it('giá trị thật giữ nguyên: mã số→chuỗi, zt/yjbz bool, px số, giá 0', () => {
    expect(
      DepartSchema.parse({ id: 12, code: 'KS04', name: 'Infinity', px: 3, zt: true, zxks: '1', mzzybz: 0, yjbz: false }),
    ).toMatchObject({ id: '12', code: 'KS04', name: 'Infinity', px: 3, zt: true, zxks: '1', mzzybz: 0, yjbz: false });
    expect(PatientNatureSchema.parse({ brxz: '0', brxzlb: '1', pzbz: '0', mzzybz: '0', zt: '1' })).toMatchObject({
      brxz: '0', brxzlb: '1', pzbz: '0', mzzybz: '0', zt: '1',
    });
    expect(SysUserRowSchema.parse({ gh: 7, name: 'BS A', zt: false, locked: false })).toMatchObject({
      gh: '7', name: 'BS A', zt: false, locked: false,
    });
    expect(ChargeItemSchema.parse({ sfxmId: 0, sfxmCode: 'true', dj: 0, zfbl: 0.5 })).toMatchObject({
      sfxmId: 0, sfxmCode: 'true', dj: 0, zfbl: 0.5,
    });
  });

  it('bool/Infinity/NaN ở mã/tên/số thành null, không thành giả', () => {
    expect(
      DepartSchema.parse({ id: true, code: Infinity, name: false, px: true, zt: Infinity, zxks: NaN, mzzybz: '5' }),
    ).toMatchObject({ id: null, code: null, name: null, px: null, zt: null, zxks: null, mzzybz: null });
    expect(CashPaySchema.parse({ xjzffs: true, zt: NaN, px: Infinity })).toMatchObject({
      xjzffs: null, zt: null, px: null,
    });
    expect(MedicineSchema.parse({ ypId: Infinity, ypCode: true, zt: false })).toMatchObject({
      ypId: null, ypCode: null, zt: null,
    });
    expect(SysUserRowSchema.parse({ gh: true, name: -Infinity, zt: NaN })).toMatchObject({
      gh: null, name: null, zt: null,
    });
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = DepartSchema.parse({ code: ['KS04'], name: { toString: () => 'Khoa' }, zt: ['1'], px: [3] });
    expect(row).toMatchObject({ code: null, name: null, zt: null, px: null });
    expect(row.py).toBeUndefined();
    expect(ChargeItemSchema.parse({ sfxmCode: { v: 1 }, dj: ['5'], sfxmmc: null })).toMatchObject({
      sfxmCode: null, dj: null, sfxmmc: null,
    });
  });
});
