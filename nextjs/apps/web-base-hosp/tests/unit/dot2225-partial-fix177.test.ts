import { describe, expect, it } from 'vitest';
import { SysUserPageDataSchema, SysUserRowSchema, toPublicUser } from '@/lib/users';

/**
 * dot-2225 partial-fix177 (verify217) — đóng residual field-level
 * optStr/looseStr cụm users web-base-hosp (tiền lệ dot-2221
 * notice, dot-2223 ward-bed). Spec .NET đối chiếu trực tiếp:
 * - SysUserController.GetPagintionUserListAsync (cs:28-31) ->
 *   SysUserDmnService.GetPagintionUserList (cs:24,56-73)
 *   projection SysUserVO: Account/Id/TopOrganizeId/zt/
 *   LanguageType/Locked từ bảng chính a=SysUserVEntity,
 *   gh/Name/DepartmentCode/OrganizeId từ c=SysStaffEntity,
 *   DepartmentName từ d=SysDepartmentEntity, OrganizeName gán
 *   orgName (cs:74-77).
 * - SysUserVEntity: [Required] string Id (cs:19-20)/
 *   TopOrganizeId (25-26)/Account (31-32)/zt (61-62);
 *   LanguageType string? nullable (37-38, probe null), Locked
 *   bool? nullable (55-56, probe null 1 dòng).
 * - b/c/d LEFT JOIN (cs:57), nhánh orgId trống (cs:29-33)
 *   không lọc c -> gh/Name/OrganizeId ([Required] SysStaffEntity
 *   cs:30-32,48-59) null hợp lệ khi chưa gắn staff;
 *   DepartmentCode Nullable:True (cs:69-75), DepartmentName
 *   LEFT JOIN d, OrganizeName FirstOrDefault(...)?.Name
 *   (cs:26,32,38, probe null).
 * Trước: field [Required] thiếu/null/trắng/sai kiểu nuốt thành
 * null, số ép thành chuỗi giả, zt bool/số giữ nguyên, BFF trả
 * 200 dòng thiếu định danh giả. Nay fail-closed ở schema
 * (toPublicUser ném -> route 502); null/thiếu/trắng ở field
 * nullable, locked null/1/0 (optBool dot-2076), rỗng thật
 * 0/[] và trang vượt cuối []/total>0 giữ nguyên.
 */
const row = {
  gh: '000000',
  name: 'Quan tri vien',
  departmentCode: 'KS01',
  departmentName: 'Khoa Noi',
  organizeId: 'org-1',
  organizeName: null,
  id: 'user-1',
  topOrganizeId: 'org-1',
  account: '000000',
  languageType: null,
  locked: false,
  zt: '1',
};

describe('dot-2225 web-base-hosp users field-level fail-closed (partial-fix177)', () => {
  it('dòng probe thật giữ nguyên văn; organizeName/languageType/locked null hợp lệ', () => {
    expect(SysUserRowSchema.parse(row)).toEqual(row);
    expect(SysUserRowSchema.parse({ ...row, locked: null }).locked).toBeNull();
    expect(toPublicUser({ ...row, userPassword: 'x', userSecretkey: 'y' })).toEqual(row);
  });

  it('id/topOrganizeId/account/zt [Required]: thiếu/null/trắng/sai kiểu fail-closed', () => {
    for (const field of ['id', 'topOrganizeId', 'account', 'zt'] as const) {
      const missing: Record<string, unknown> = { ...row };
      delete missing[field];
      for (const bad of [
        missing,
        { ...row, [field]: null },
        { ...row, [field]: '' },
        { ...row, [field]: '   ' },
        { ...row, [field]: 1 },
        { ...row, [field]: true },
        { ...row, [field]: ['1'] },
        { ...row, [field]: { v: 1 } },
      ]) {
        expect(SysUserRowSchema.safeParse(bad).success, `${field} ${JSON.stringify(bad)}`).toBe(
          false,
        );
      }
    }
    expect(() => toPublicUser({ ...row, account: null })).toThrow();
    expect(SysUserRowSchema.safeParse({}).success).toBe(false);
  });

  it('field string nullable/LEFT JOIN: null/thiếu/trắng giữ, sai kiểu không ép chuỗi giả', () => {
    const noStaff = {
      ...row,
      gh: null,
      name: null,
      departmentCode: null,
      departmentName: null,
      organizeId: null,
    };
    expect(SysUserRowSchema.parse(noStaff)).toEqual(noStaff);
    expect(
      SysUserRowSchema.parse({ ...row, gh: '  ', languageType: undefined, organizeName: 'Org' }),
    ).toMatchObject({ gh: '  ', organizeName: 'Org' });
    for (const field of [
      'gh',
      'name',
      'departmentCode',
      'departmentName',
      'organizeId',
      'organizeName',
      'languageType',
    ] as const) {
      for (const badValue of [7, true, ['x'], { v: 1 }, Infinity, NaN]) {
        expect(
          SysUserRowSchema.safeParse({ ...row, [field]: badValue }).success,
          `${field} ${String(badValue)}`,
        ).toBe(false);
      }
    }
  });

  it('locked bool? giữ optBool dot-2076: bool/1/0/null giữ, rác thành null', () => {
    expect(SysUserRowSchema.parse({ ...row, locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ ...row, locked: 1 }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ ...row, locked: '0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ ...row, locked: 'true' }).locked).toBeNull();
  });

  it('rỗng thật 0/[] và trang vượt cuối []/total>0 giữ nguyên (dot-2192)', () => {
    expect(SysUserPageDataSchema(0, 20).parse({ rows: [], total: 0 })).toEqual({
      rows: [],
      total: 0,
    });
    expect(SysUserPageDataSchema(60, 20).parse({ rows: [], total: 45 })).toEqual({
      rows: [],
      total: 45,
    });
  });
});
