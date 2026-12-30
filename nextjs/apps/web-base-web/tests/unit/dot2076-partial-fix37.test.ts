import { describe, expect, it } from 'vitest';
import { DepartSchema } from '@/lib/catalog';
import { SysUserRowSchema } from '@/lib/users';
import { HisDiagnoseSchema, MedicineSchema, SysOrgSchema } from '@/lib/manage-api';
import { BasePagedSchema } from '@/lib/base-api';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 base-web optBool + inline nullable guard', () => {
  it('locked/yjbz/lsbz bool/1/0 giữ, rác thành null', () => {
    // vòng 33 S3: locked bool? theo SysUserVEntity — chỉ bool/null
    // thật, 1/'0' lệch spec fail-closed thay vì ép bool/null; dòng
    // thiếu field cũng fail (Newtonsoft serialize mọi property).
    const userGood = {
      gh: null, name: null, departmentCode: null, departmentName: null,
      organizeId: null, organizeName: null, id: 'U1', topOrganizeId: 'ORG1',
      account: 'NV0001', languageType: null, locked: true, zt: '1',
    };
    expect(SysUserRowSchema.parse(userGood).locked).toBe(true);
    expect(SysUserRowSchema.parse({ ...userGood, locked: false }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ ...userGood, locked: null }).locked).toBeNull();
    expect(SysUserRowSchema.safeParse({}).success).toBe(false);
    for (const bad of [1, 0, '1', '0', 'true', 'false', Infinity, NaN, 2, {}, [true]]) {
      expect(SysUserRowSchema.safeParse({ ...userGood, locked: bad }).success).toBe(false);
    }
    // dot-2315: yjbz Boolean non-nullable theo entity — 1/'true'
    // lệch spec fail-closed thay vì ép bool/null.
    const departGood = {
      id: 'd1', organizeId: 'org-a', topOrganizeId: 'org-top', code: 'KS04',
      name: 'Khoa', zt: '1', mzzybz: 0, creatorCode: '000000',
      createTime: '2024-03-28T15:11:22.477',
    };
    expect(DepartSchema.parse({ ...departGood, yjbz: true }).yjbz).toBe(true);
    expect(DepartSchema.safeParse({ ...departGood, yjbz: 1 }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...departGood, yjbz: 'true' }).success).toBe(false);
    expect(MedicineSchema.parse({ lsbz: false }).lsbz).toBe(false);
    expect(MedicineSchema.parse({ lsbz: '1' }).lsbz).toBe(true);
    expect(MedicineSchema.parse({ lsbz: {} }).lsbz).toBeNull();
  });
  it('chẩn đoán/cơ sở mã số thành chuỗi, bool/object thành null', () => {
    expect(HisDiagnoseSchema.parse({ ZDDM: 123, ZDMC: 'Infinity', ZDDM_ICD10: true }))
      .toMatchObject({ ZDDM: '123', ZDMC: 'Infinity', ZDDM_ICD10: null });
    expect(SysOrgSchema.parse({ OrganizeId: {}, Name: ['BV'] }))
      .toMatchObject({ OrganizeId: null, Name: null });
  });
  it('BasePaged total/page/records rác fail-closed (dot-2375, hết fallback)', () => {
    expect(BasePagedSchema.safeParse({ rows: [{ a: 1 }], total: Infinity, page: NaN, records: '9' }).success)
      .toBe(false);
  });
});
