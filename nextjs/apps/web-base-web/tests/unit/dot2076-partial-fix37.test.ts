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
    expect(SysUserRowSchema.parse({ locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: false }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: 1 }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: '0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: null }).locked).toBeNull();
    expect(SysUserRowSchema.parse({}).locked).toBeUndefined();
    for (const bad of ['true', 'false', Infinity, NaN, 2, {}, [true]]) {
      expect(SysUserRowSchema.parse({ locked: bad }).locked).toBeNull();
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
  it('BasePaged total/page/records rác lùi fallback', () => {
    expect(BasePagedSchema.parse({ rows: [{ a: 1 }], total: Infinity, page: NaN, records: '9' }))
      .toMatchObject({ total: 1, page: 1, records: 1 });
  });
});
