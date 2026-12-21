import { describe, expect, it } from 'vitest';
import { DepartmentSchema } from '@/lib/admin-ops';
import { ChargeItemSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): looseStr/optStr/optNum
 * Sett từng ném vỡ cả danh sách khi object/mảng/chuỗi ở field số
 * (finite cũ chỉ chặn Infinity), bool thành mã zxks/zlks/mzzybz. Nay
 * chỉ chuỗi thật (nguyên văn) + số hữu hạn qua; sai kiểu thành null.
 * zt/yjbz bool .NET thật (fixture yjbz bool) vẫn giữ.
 */
describe('dot-2075 sett loose/opt guard', () => {
  it('giá trị thật giữ nguyên: zxks/zlks 1, mzzybz 0, yjbz bool, giá 0', () => {
    expect(
      DepartmentSchema.parse({ id: 12, code: 'KS01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: false, zt: '1' }),
    ).toMatchObject({ id: '12', code: 'KS01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: false, zt: '1' });
    // dot-2298: ChargeItem field-level strict — fixture du [Required].
    expect(ChargeItemSchema.parse({
      sfxmId: 0, sfxmCode: 'true', sfxmmc: 'Phi', sfdlCode: '01', py: 'P',
      dj: 0, zfbl: 0.5, zfxz: '0', mzzybz: '0', sfbz: '1',
    })).toMatchObject({ sfxmId: 0, sfxmCode: 'true', dj: 0, zfbl: 0.5 });
    expect(SysUserRowSchema.parse({ gh: 7, zt: true, locked: false })).toMatchObject({
      gh: '7', zt: true, locked: false,
    });
  });

  it('bool/Infinity/NaN/chuỗi-số thành null, không thành mã/giá giả', () => {
    expect(
      DepartmentSchema.parse({ code: Infinity, zxks: true, zlks: false, mzzybz: NaN, zt: Infinity }),
    ).toMatchObject({ code: null, zxks: null, zlks: null, mzzybz: null, zt: null });
    // dot-2298: sai kieu ChargeItem fail-closed, khong nuot null nua.
    const goodCharge = {
      sfxmId: 5, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01', py: 'P',
      dj: 1000, zfbl: 0.5, zfxz: '0', mzzybz: '0', sfbz: '1',
    };
    for (const bad of [
      { sfxmId: '5' }, { sfxmCode: true }, { dj: Infinity }, { zfbl: NaN },
    ]) {
      expect(ChargeItemSchema.safeParse({ ...goodCharge, ...bad }).success).toBe(false);
    }
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = DepartmentSchema.parse({ code: ['KS01'], zxks: { v: 1 }, zt: ['1'], name: null });
    expect(row).toMatchObject({ code: null, zxks: null, zt: null, name: null });
    expect(row.py).toBeUndefined();
    expect(SysUserRowSchema.parse({ gh: { v: 1 }, zt: [1] })).toMatchObject({ gh: null, zt: null });
  });
});
