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
  it('giá trị thật giữ nguyên: zxks/zlks 1, mzzybz 0, yjbz bool, zt 1, giá 0', () => {
    // dot-2299: Department field-level req guard — dong du field
    // NOT NULL moi qua (id so/ep chuoi cu nay fail o test dot2299).
    expect(
      DepartmentSchema.parse({
        id: 'dept-1', code: 'KS04', name: 'Khoa Phu san',
        organizeId: 'org-1', topOrganizeId: 'top-1',
        zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, zt: '1',
        // dot-2326: creatorCode/createTime NOT NULL theo spec entity.
        creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      }),
    ).toMatchObject({ id: 'dept-1', code: 'KS04', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, zt: '1' });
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
    // dot-2299: sai kieu field khoa fail-closed thay nuot null.
    expect(
      DepartmentSchema.safeParse({ code: true, zxks: true, zlks: Infinity, mzzybz: false, zt: NaN }).success,
    ).toBe(false);
    // dot-2297: sai kieu field bat buoc fail-closed thay nuot null.
    expect(ChargeItemSchema.safeParse({
      sfxmId: Infinity, sfxmCode: false, dj: NaN, zfbl: '0.5',
    }).success).toBe(false);
  });

  it('object/mảng/null field bắt buộc fail-closed (dot-2299); nullable thiếu giữ nguyên', () => {
    expect(
      DepartmentSchema.safeParse({ code: ['KS04'], zxks: { v: 1 }, zt: ['1'], name: null }).success,
    ).toBe(false);
    const row = DepartmentSchema.parse({
      id: 'dept-1', code: 'KS04', name: 'Khoa', organizeId: 'org-1',
      topOrganizeId: 'top-1', zt: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    });
    expect(row.py).toBeUndefined();
    expect(row.parentId).toBeUndefined();
  });
});
