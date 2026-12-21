import { describe, expect, it } from 'vitest';
import { DepartmentSchema } from '@/lib/admin-ops';
import { ChargeItemSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): looseStr/optStr/optNum
 * Sett từng ném vỡ cả danh sách khi object/mảng/chuỗi ở field số
 * (finite cũ chỉ chặn Infinity), bool thành mã zxks/zlks/mzzybz.
 * dot-2301: Department field-level strict (spec/probe o
 * admin-ops.ts) — sai kieu/thieu field bat buoc fail-closed thay
 * nuot null; yjbz bool .NET that van giu, zt chuoi that.
 */
describe('dot-2075 sett loose/opt guard', () => {
  it('giá trị thật giữ nguyên: zxks/zlks 1, mzzybz 0, yjbz bool, giá 0', () => {
    // dot-2301: fixture du field NOT NULL (id chuoi that, khong ep so).
    const goodDept = {
      id: 'D1', code: 'KS01', name: 'Khoa Noi', organizeId: 'ORG1',
      topOrganizeId: 'ORG1', parentId: null, py: 'NK', zt: '1',
      ybksbm: null, zxks: '1', zlks: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', // dot-2332
    };
    expect(DepartmentSchema.parse(goodDept)).toMatchObject(goodDept);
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
    // dot-2301: bool/Infinity/NaN o field khoa fail-closed.
    const goodDept2 = {
      id: 'D1', code: 'KS01', name: 'Khoa Noi', organizeId: 'ORG1',
      topOrganizeId: 'ORG1', zt: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', // dot-2332
    };
    for (const bad of [
      { code: Infinity }, { zxks: true }, { zlks: false },
      { mzzybz: NaN }, { zt: Infinity }, { id: 12 },
    ]) {
      expect(DepartmentSchema.safeParse({ ...goodDept2, ...bad }).success).toBe(false);
    }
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
    // dot-2301: object/mang/null o field bat buoc fail-closed;
    // cot nullable thieu/null giu nguyen.
    const goodDept3 = {
      id: 'D1', code: 'KS01', name: 'Khoa Noi', organizeId: 'ORG1',
      topOrganizeId: 'ORG1', zt: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', // dot-2332
    };
    for (const bad of [{ code: ['KS01'] }, { zxks: { v: 1 } }, { zt: ['1'] }, { name: null }]) {
      expect(DepartmentSchema.safeParse({ ...goodDept3, ...bad }).success).toBe(false);
    }
    const row = DepartmentSchema.parse(goodDept3);
    expect(row.py).toBeUndefined();
    expect(DepartmentSchema.parse({ ...goodDept3, parentId: null, ybksbm: null }).parentId).toBeNull();
    expect(SysUserRowSchema.parse({ gh: { v: 1 }, zt: [1] })).toMatchObject({ gh: null, zt: null });
  });
});
