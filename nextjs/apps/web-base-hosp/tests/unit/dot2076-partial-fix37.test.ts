import { describe, expect, it } from 'vitest';
import { DepartSchema } from '@/lib/catalog';
import { SysUserRowSchema } from '@/lib/users';
import { HisDiagnoseSchema, HisDoctorSchema, SysOrgSchema } from '@/lib/manage-api';
import { BasePagedSchema } from '@/lib/base-api';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 base-hosp optBool + inline nullable guard', () => {
  it('locked/yjbz bool/1/0 giữ, rác thành null', () => {
    // dot-2225: dòng users phải đủ field [Required] mới parse;
    // locked bool? vẫn optBool như cũ.
    const userRow = { id: 'user-1', topOrganizeId: 'org-1', account: '000000', zt: '1' };
    expect(SysUserRowSchema.parse({ ...userRow, locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ ...userRow, locked: false }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ ...userRow, locked: 1 }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ ...userRow, locked: '0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ ...userRow, locked: null }).locked).toBeNull();
    expect(SysUserRowSchema.parse(userRow).locked).toBeUndefined();
    for (const bad of ['true', 'false', Infinity, NaN, 2, {}, [true]]) {
      expect(SysUserRowSchema.parse({ ...userRow, locked: bad }).locked).toBeNull();
    }
    // dot-2235: yjbz Boolean .NET non-nullable — '0'/mảng
    // fail-closed thay vì optBool đổi/null (dòng đủ field bắt buộc).
    // dot-2318: đủ 8 field reqStr NOT NULL (probe Sys_Department).
    const departRow = {
      id: 'k1', organizeId: 'org-1', topOrganizeId: 'top-1',
      name: 'Khoa Phu san', code: 'KS04', zt: '1',
      mzzybz: 0, yjbz: false, creatorCode: '000000',
      createTime: '2024-03-28T15:11:22.477',
    };
    expect(DepartSchema.parse(departRow).yjbz).toBe(false);
    expect(DepartSchema.safeParse({ ...departRow, yjbz: '0' }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...departRow, yjbz: [1] }).success).toBe(false);
  });
  it('chẩn đoán/cơ sở/bác sĩ strict nullable-string (dot-2251)', () => {
    // dot-2251: entity string/string? .NET — số/bool/object không
    // còn ép chuỗi giả/nuốt null, fail-closed; null/thiếu giữ.
    expect(HisDiagnoseSchema.parse({ ZDDM: 'A01', ZDMC: null }))
      .toMatchObject({ ZDDM: 'A01', ZDMC: null });
    expect(HisDiagnoseSchema.safeParse({ ZDDM: 'A01', ZDMC: {}, ZDDM_ICD10: Infinity }).success)
      .toBe(false);
    expect(SysOrgSchema.parse({ OrganizeId: null, Name: 'BV' }))
      .toMatchObject({ OrganizeId: null, Name: 'BV' });
    expect(SysOrgSchema.safeParse({ OrganizeId: 7, Name: true }).success).toBe(false);
    expect(HisDoctorSchema.parse({ RYDM: '42', RYXM: 'BS A', RYLXDH: null }))
      .toMatchObject({ RYDM: '42', RYXM: 'BS A', RYLXDH: null });
    expect(HisDoctorSchema.safeParse({ RYDM: 42, RYXM: 'BS A', RYLXDH: {} }).success)
      .toBe(false);
  });
  it('BasePaged total/page/records rác fail-closed (dot-2182)', () => {
    expect(() =>
      BasePagedSchema.parse({ rows: [{ a: 1 }, { a: 2 }], total: {}, page: -1, records: Infinity }),
    ).toThrow();
  });
});
