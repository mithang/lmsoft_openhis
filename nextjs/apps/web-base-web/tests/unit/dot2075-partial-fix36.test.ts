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
    // dot-2315: DepartSchema siết field-level theo spec entity
    // (id/zt String, yjbz Boolean) — fixture cũ id số/zt bool
    // lệch spec nay fail-closed, dòng đúng spec giữ nguyên.
    const departGood = {
      id: 'd1', organizeId: 'org-a', topOrganizeId: 'org-top', code: 'KS04',
      name: 'Infinity', px: 3, zt: '1', zxks: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    };
    expect(DepartSchema.parse(departGood)).toMatchObject({
      id: 'd1', code: 'KS04', name: 'Infinity', px: 3, zt: '1', zxks: '1', mzzybz: 0, yjbz: false,
    });
    expect(DepartSchema.safeParse({ ...departGood, id: 12 }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...departGood, zt: true }).success).toBe(false);
    // vòng 25 S5: PatientNatureSchema siết field-level theo spec
    // entity (brxzbh int32, zt "1" do service lọc) — dòng đúng
    // spec giữ nguyên, dòng thiếu field fail-closed.
    const natureGood = {
      brxzbh: 360, organizeId: 'org-a', brxz: '0', brxzmc: 'Tu chi tra',
      py: 'ZF', brxzlb: '1', ybjylx: null, ybtsdy: null, jyfyfw: null,
      pzbz: '0', mzzybz: '0', bzs: null, sqjmbz: null, zhxz: null,
      zt: '1', syybbf: null, brxxpz: null, fpdymb: null, fpdyghmb: null,
      creatorCode: 'kradmin', createTime: '2020-10-23T16:40:32.44',
      lastModifyTime: null, lastModifierCode: null, px: null, bz: null,
      parentId: null, insutype: null,
    };
    expect(PatientNatureSchema.parse(natureGood)).toMatchObject({
      brxz: '0', brxzlb: '1', pzbz: '0', mzzybz: '0', zt: '1',
    });
    expect(PatientNatureSchema.safeParse({ brxz: '0', zt: '1' }).success).toBe(false);
    // vòng 33 S3: SysUserRowSchema siết field-level theo spec
    // SysUserVO (gh/zt string, locked bool?) — dòng đúng spec
    // giữ nguyên, gh số/zt bool lệch spec fail-closed.
    const userGood = {
      gh: '7', name: 'BS A', departmentCode: null, departmentName: null,
      organizeId: null, organizeName: null, id: 'U1', topOrganizeId: 'ORG1',
      account: 'BS0001', languageType: null, locked: false, zt: '1',
    };
    expect(SysUserRowSchema.parse(userGood)).toMatchObject({
      gh: '7', name: 'BS A', zt: '1', locked: false,
    });
    expect(SysUserRowSchema.safeParse({ ...userGood, gh: 7 }).success).toBe(false);
    expect(SysUserRowSchema.safeParse({ ...userGood, zt: false }).success).toBe(false);
    expect(ChargeItemSchema.parse({ sfxmId: 0, sfxmCode: 'true', dj: 0, zfbl: 0.5 })).toMatchObject({
      sfxmId: 0, sfxmCode: 'true', dj: 0, zfbl: 0.5,
    });
  });

  it('bool/Infinity/NaN ở mã/tên/số thành null, không thành giả', () => {
    // dot-2315: sai kiểu ở DepartSchema fail-closed thay vì null.
    expect(
      DepartSchema.safeParse({ id: true, code: Infinity, name: false, px: true, zt: Infinity, zxks: NaN, mzzybz: '5' }).success,
    ).toBe(false);
    // vòng 26 S5b: CashPaySchema siết field-level theo spec
    // entity (xjzffsbh int32, zt "1" do service lọc) — sai kiểu
    // fail-closed thay vì null lặng.
    expect(
      CashPaySchema.safeParse({ xjzffs: true, zt: NaN, px: Infinity }).success,
    ).toBe(false);
    expect(MedicineSchema.parse({ ypId: Infinity, ypCode: true, zt: false })).toMatchObject({
      ypId: null, ypCode: null, zt: null,
    });
    // vòng 33 S3: sai kiểu ở SysUserRowSchema fail-closed thay vì null.
    expect(
      SysUserRowSchema.safeParse({
        gh: true, name: -Infinity, departmentCode: null, departmentName: null,
        organizeId: null, organizeName: null, id: 'U1', topOrganizeId: 'ORG1',
        account: 'BS0001', languageType: null, locked: false, zt: NaN,
      }).success,
    ).toBe(false);
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    // dot-2315: object/mảng ở DepartSchema fail-closed.
    expect(
      DepartSchema.safeParse({ code: ['KS04'], name: { toString: () => 'Khoa' }, zt: ['1'], px: [3] }).success,
    ).toBe(false);
    expect(ChargeItemSchema.parse({ sfxmCode: { v: 1 }, dj: ['5'], sfxmmc: null })).toMatchObject({
      sfxmCode: null, dj: null, sfxmmc: null,
    });
  });
});
