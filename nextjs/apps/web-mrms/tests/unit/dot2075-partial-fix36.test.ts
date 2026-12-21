import { describe, expect, it } from 'vitest';
import { DepartmentSchema } from '@/lib/catalog';
import { ChargeItemSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): looseStr/optStr/optNum
 * MRMS từng cho Infinity/NaN qua thành mã/giá giả, bool thành mã ở
 * zxks/zlks/mzzybz, object/mảng ném vỡ cả danh sách. Nay chỉ chuỗi
 * thật (nguyên văn) + số hữu hạn qua; sai kiểu thành null. zt/yjbz
 * bool .NET thật (fixture yjbz bool) vẫn giữ.
 */
describe('dot-2075 mrms loose/opt guard', () => {
  it('giá trị thật giữ nguyên: zxks/zlks 1, mzzybz 0, yjbz/zt bool, giá 0', () => {
    expect(
      DepartmentSchema.parse({ id: 12, code: 'KS04', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, zt: '1' }),
    ).toMatchObject({ id: '12', code: 'KS04', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, zt: '1' });
    // dot-2297: ChargeItem field-level req guard — dong du field
    // [Required] (dj=0 that giu), thieu field fail o test dot2297.
    expect(ChargeItemSchema.parse({
      sfxmId: 0, sfxmCode: 'Infinity', sfxmmc: 'Phi', sfdlCode: '04',
      py: 'P', dj: 0, zfbl: 0, zfxz: '0', mzzybz: '1', sfbz: '1',
    })).toMatchObject({ sfxmId: 0, sfxmCode: 'Infinity', dj: 0, mzzybz: '1' });
    expect(SysUserRowSchema.parse({ gh: 7, zt: false, locked: false })).toMatchObject({
      gh: '7', zt: false, locked: false,
    });
  });

  it('bool/Infinity/NaN ở mã/số thành null, không thành giả', () => {
    expect(
      DepartmentSchema.parse({ code: true, zxks: true, zlks: Infinity, mzzybz: false, zt: NaN }),
    ).toMatchObject({ code: null, zxks: null, zlks: null, mzzybz: null, zt: null });
    // dot-2297: sai kieu field bat buoc fail-closed thay nuot null.
    expect(ChargeItemSchema.safeParse({
      sfxmId: Infinity, sfxmCode: false, dj: NaN, zfbl: '0.5',
    }).success).toBe(false);
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = DepartmentSchema.parse({ code: ['KS04'], zxks: { v: 1 }, zt: ['1'], name: null });
    expect(row).toMatchObject({ code: null, zxks: null, zt: null, name: null });
    expect(row.py).toBeUndefined();
  });
});
