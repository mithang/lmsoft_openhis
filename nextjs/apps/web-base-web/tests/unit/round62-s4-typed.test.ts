import { describe, expect, it } from 'vitest';
import {
  SysDepartmentRowsSchema,
  SysUserSvcPageSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';

/**
 * Vòng 62 S4 web-base-web — typed fail-closed field phụ còn lỏng
 * trong src/lib/baseapi.ts. Quy trình 6 bước: Planning (rà
 * residual vòng 61: GetSysUserPage đường svc chỉ siết danh tính
 * id/topOrganizeId/account ở dot-2276, field phụ còn qua guard
 * dùng chung nuốt rác — gh/name/departmentCode/departmentName/
 * languageType/zt nullableStr ép số thành chuỗi hoặc biến
 * object/bool thành null, locked nullableBoolFlag biến rác
 * thành null, organizeId/organizeName/mustChangePassword chưa
 * khai nên passthrough không kiểm, userPassword/userSecretkey
 * passthrough nguyên văn dù service gán null tường minh;
 * GetsysDepartList đủ field nhưng trùng id khoa vẫn qua thành
 * tổng khoa giả) → Review (spec .NET trực tiếp:
 * SysUserDmnService.GetPagintionUserList dựng SysUserVO với
 * Account/Id/TopOrganizeId/LanguageType/Locked/zt từ
 * SysUserVEntity, gh/Name/DepartmentCode/OrganizeId từ LEFT
 * JOIN nhân viên, DepartmentName từ LEFT JOIN khoa,
 * OrganizeName gán orgName có thể null, UserPassword/
 * UserSecretkey gán null, MustChangePassword bool? IsIgnore
 * không được projection gán nên null; SysDepartmentEntity Id
 * khóa chính, GetsysDepartList FindAllWithAttr không join nên
 * trùng Id là lệch spec) → Development (schema cục bộ tại cổng
 * này, không sửa schema dùng chung: field phụ chuỗi
 * strictNullable — null/thiếu/trắng thật giữ, sai kiểu fail
 * thay ép chuỗi/nuốt null; locked/mustChangePassword cờ
 * bool/1/0/null/thiếu, 0/false/null thật giữ; mật khẩu/secret
 * chỉ null/thiếu, non-null fail thay lọt passthrough; mảng
 * dòng thưa có lỗ fail tường minh; trùng id khoa bỏ khoảng
 * trắng bao + không phân biệt hoa-thường theo so sánh SQL
 * Server fail; [] rỗng thật và total 0 thật giữ nguyên, không
 * fake-empty) → Testing (test này đỏ trước, xanh sau + test cũ
 * khóa trực tiếp + tsc phạm vi) → Review (không login/build
 * nặng, tiếng Việt có dấu) → Publishing (commit nhánh riêng,
 * không merge/push; parent tích hợp).
 */

const user = {
  id: 'u1',
  topOrganizeId: 'top-1',
  account: '000000',
  languageType: null,
  userPassword: null,
  userSecretkey: null,
  locked: false,
  zt: '1',
  mustChangePassword: null,
  gh: '000000',
  name: 'Quản trị viên',
  departmentCode: 'KS01',
  departmentName: 'Khoa Nội',
  organizeId: 'org-1',
  organizeName: null,
};

const dept = {
  id: 'd1',
  code: 'KS01',
  name: 'Khoa Nội',
  organizeId: 'org-1',
  topOrganizeId: 'top-1',
  zt: '1',
  mzzybz: 0,
  yjbz: false,
  creatorCode: '000000',
  createTime: '2026-01-01T00:00:00',
  parentId: null,
  py: null,
  ybksbm: null,
  zxks: null,
  zlks: null,
  lastModifyTime: null,
  lastModifierCode: null,
  iscz: null,
  ybksbm2: null,
  px: 0,
};

describe('vòng 62 S4 GetSysUserPage field phụ typed fail-closed', () => {
  it('dòng thật + LEFT JOIN null + locked 0/1 + []/total 0 thật giữ nguyên', () => {
    expect(SysUserVORowsSchema.parse([user])).toEqual([user]);
    expect(SysUserVORowsSchema.parse([])).toEqual([]);
    expect(SysUserSvcPageSchema(0, 20).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    const noStaff = {
      ...user,
      gh: null,
      name: null,
      departmentCode: null,
      departmentName: null,
      organizeId: null,
      organizeName: null,
      zt: null,
      locked: null,
    };
    expect(SysUserVORowsSchema.parse([noStaff])[0]).toMatchObject({
      gh: null,
      departmentName: null,
      organizeId: null,
      zt: null,
      locked: null,
    });
    expect(SysUserVORowsSchema.parse([{ ...user, locked: 0 }])[0].locked).toBe(false);
    expect(SysUserVORowsSchema.parse([{ ...user, locked: 1 }])[0].locked).toBe(true);
    // Tên thật dạng chữ Infinity giữ nguyên văn; field lạ passthrough.
    expect(
      SysUserVORowsSchema.parse([{ ...user, name: 'Infinity', truongLa: 'giữ' }])[0],
    ).toMatchObject({ name: 'Infinity', truongLa: 'giữ' });
  });

  it('field phụ chuỗi sai kiểu fail, không ép số thành chuỗi hay nuốt thành null', () => {
    for (const [field, bad] of [
      ['gh', 123],
      ['gh', true],
      ['name', { v: 'Quản trị viên' }],
      ['name', -Infinity],
      ['departmentCode', 101],
      ['departmentName', ['Khoa Nội']],
      ['organizeId', 42],
      ['organizeName', false],
      ['languageType', 1],
      ['zt', 1],
      ['zt', true],
    ] as const) {
      expect(
        SysUserVORowsSchema.safeParse([{ ...user, [field]: bad }]).success,
        `${field}=${String(bad)}`,
      ).toBe(false);
      expect(
        SysUserSvcPageSchema(0, 1).safeParse({
          total: 1,
          rows: [{ ...user, [field]: bad }],
        }).success,
        `page ${field}`,
      ).toBe(false);
    }
  });

  it('locked/mustChangePassword rác fail; mật khẩu/secret non-null fail thay lọt passthrough', () => {
    for (const badRow of [
      { ...user, locked: 'true' },
      { ...user, locked: 2 },
      { ...user, locked: {} },
      { ...user, mustChangePassword: 'false' },
      { ...user, mustChangePassword: 2 },
      { ...user, MustChangePassword: 'true' },
      { ...user, userPassword: 'hash-bi-lo' },
      { ...user, userSecretkey: 'secret-bi-lo' },
      { ...user, UserPassword: 'hash-bi-lo' },
      { ...user, UserSecretkey: 'secret-bi-lo' },
      { ...user, id: 'Infinity' },
      { ...user, topOrganizeId: 'NaN' },
    ]) {
      expect(
        SysUserVORowsSchema.safeParse([badRow]).success,
        JSON.stringify(badRow),
      ).toBe(false);
    }
    expect(
      SysUserVORowsSchema.parse([{ ...user, mustChangePassword: false }])[0]
        .mustChangePassword,
    ).toBe(false);
  });

  it('mảng dòng người dùng thưa có lỗ fail tường minh', () => {
    const sparse: unknown[] = [];
    sparse[1] = user;
    expect(SysUserVORowsSchema.safeParse(sparse).success).toBe(false);
  });
});

describe('vòng 62 S4 GetsysDepartList trùng id khoa fail-closed', () => {
  it('khoa thật + [] + px/mzzybz 0 thật giữ, trùng id/mảng thưa fail', () => {
    expect(SysDepartmentRowsSchema.parse([dept])).toEqual([dept]);
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
    expect(
      SysDepartmentRowsSchema.parse([dept, { ...dept, id: 'd2' }]),
    ).toHaveLength(2);
    const sparse: unknown[] = [];
    sparse[1] = dept;
    for (const bad of [
      [dept, { ...dept, name: 'Khoa trùng' }],
      [dept, { ...dept, id: ' D1 ', name: 'Khoa trùng hoa-thường' }],
      sparse,
    ]) {
      expect(
        SysDepartmentRowsSchema.safeParse(bad).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });
});
