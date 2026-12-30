import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  SysUserPageDataSchema,
  SysUserRowSchema,
  toPublicUser,
  usersError,
} from '@/lib/users';

/**
 * Vòng 33 S3 (web-base-web): chốt typed guard field-level họ
 * người dùng (users.ts) — residual vòng 32 S4 nêu tên (họ dân
 * tộc/quốc tịch/tính chất bệnh nhân tầng mảng đã chốt vòng 32).
 *
 * Spec .NET: SysUserController.GetPagintionUserListAsync trả
 * PageResponseRow<List<SysUserVO>>; SysUserDmnService.
 * GetPagintionUserList dựng `new SysUserVO` với Account/Id/
 * TopOrganizeId/LanguageType/Locked/zt từ a=SysUserVEntity,
 * gh/Name/DepartmentCode/OrganizeId từ c (LEFT JOIN staff),
 * DepartmentName từ d (LEFT JOIN khoa), OrganizeName gán
 * orgName, UserPassword/UserSecretkey gán null tường minh.
 * SysUserVO: gh/Name/DepartmentCode/DepartmentName/OrganizeId/
 * OrganizeName string; SysUserVEntity: Id/TopOrganizeId/Account
 * [Required] string, LanguageType string?, Locked bool?,
 * zt [Required] string (live có thể null — dot-2254). Newtonsoft
 * serialize mọi property kể cả null nên thiếu field là lệch hợp
 * đồng. Trước sửa optStr/optBool/looseStr biến sai kiểu thành
 * null lặng (gh số thành chuỗi, locked 1/'0' thành bool, zt
 * số/bool giữ nguyên) và mọi field đều optional nên dòng {}
 * qua thành người dùng giả 200. Nay fail-closed: lệch spec ném
 * BAD_SCHEMA -> usersError 502 tiếng Việt có dấu.
 */

const row = {
  gh: '000000',
  name: 'Quản trị viên',
  departmentCode: 'KS01',
  departmentName: 'Khoa Nội',
  organizeId: 'ORG1',
  organizeName: null,
  id: 'U1',
  topOrganizeId: 'ORG-TOP',
  account: '000000',
  languageType: null,
  userPassword: null,
  userSecretkey: null,
  locked: false,
  zt: '1',
};

/** User chưa gắn staff/khoa: field LEFT JOIN + nullable đều null thật. */
const rowNoStaff = {
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  organizeId: null,
  organizeName: null,
  id: 'U2',
  topOrganizeId: 'ORG-TOP',
  account: 'NV0002',
  languageType: null,
  userPassword: null,
  userSecretkey: null,
  locked: null,
  zt: null,
};

const PUBLIC_FIELDS = [
  'gh',
  'name',
  'departmentCode',
  'departmentName',
  'organizeId',
  'organizeName',
  'id',
  'topOrganizeId',
  'account',
  'languageType',
  'locked',
  'zt',
] as const;

describe('vòng 33 S3 users field-level fail-closed (web-base-web)', () => {
  it('dòng đúng spec + dòng LEFT JOIN null + zt/locked/languageType null giữ nguyên', () => {
    expect(SysUserRowSchema.parse(row)).toMatchObject({
      account: '000000',
      gh: '000000',
      locked: false,
      zt: '1',
      organizeName: null,
      languageType: null,
    });
    expect(SysUserRowSchema.parse(rowNoStaff)).toMatchObject({
      account: 'NV0002',
      gh: null,
      name: null,
      departmentCode: null,
      departmentName: null,
      organizeId: null,
      locked: null,
      zt: null,
    });
    // Tên/chuỗi 'Infinity' là chuỗi thật, giữ nguyên văn.
    expect(SysUserRowSchema.parse({ ...row, name: 'Infinity' }).name).toBe('Infinity');
    // Field lạ vendor thêm (vd mustChangePassword) passthrough.
    expect(
      SysUserRowSchema.parse({ ...row, mustChangePassword: true }),
    ).toMatchObject({ mustChangePassword: true });
  });

  it('toPublicUser loại userPassword/userSecretkey kể cả khi vendor trả non-null', () => {
    const pub = toPublicUser({
      ...row,
      userPassword: 'HASH_BI_LO',
      userSecretkey: 'SECRET_BI_LO',
    }) as Record<string, unknown>;
    expect(pub['account']).toBe('000000');
    expect('userPassword' in pub).toBe(false);
    expect('userSecretkey' in pub).toBe(false);
  });

  it('thiếu bất kỳ field nào trong 12 field công khai đều fail (kể cả dòng {})', () => {
    expect(SysUserRowSchema.safeParse({}).success).toBe(false);
    for (const field of PUBLIC_FIELDS) {
      const bad: Record<string, unknown> = { ...row };
      delete bad[field];
      expect(SysUserRowSchema.safeParse(bad).success, field).toBe(false);
      expect(
        SysUserRowSchema.safeParse({ ...row, [field]: undefined }).success,
        `${field}=undefined`,
      ).toBe(false);
    }
  });

  it('sai kiểu field chuỗi fail, không ép số/bool/object thành chuỗi hay null lặng', () => {
    for (const [field, bad] of [
      ['gh', 7],
      ['gh', true],
      ['name', -Infinity],
      ['name', { v: 'Quản trị viên' }],
      ['departmentCode', 101],
      ['departmentName', ['Khoa Nội']],
      ['organizeId', 42],
      ['organizeName', false],
      ['languageType', 1],
      ['zt', 1],
      ['zt', true],
      ['zt', NaN],
    ] as const) {
      expect(
        SysUserRowSchema.safeParse({ ...row, [field]: bad }).success,
        `${field}=${String(bad)}`,
      ).toBe(false);
    }
  });

  it('locked chỉ bool/null thật: 1/0/chuỗi/số khác/object fail', () => {
    expect(SysUserRowSchema.parse({ ...row, locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ ...row, locked: null }).locked).toBeNull();
    for (const bad of [1, 0, '1', '0', 'true', 'false', 2, Infinity, NaN, {}, [true]]) {
      expect(
        SysUserRowSchema.safeParse({ ...row, locked: bad }).success,
        `locked=${String(bad)}`,
      ).toBe(false);
    }
  });

  it('danh tính id/topOrganizeId/account bắt buộc chuỗi không trắng', () => {
    for (const field of ['id', 'topOrganizeId', 'account'] as const) {
      for (const bad of [null, '', '   ', 123, true, { v: 'x' }, ['x']]) {
        expect(
          SysUserRowSchema.safeParse({ ...row, [field]: bad }).success,
          `${field}=${String(bad)}`,
        ).toBe(false);
      }
    }
  });

  it('trang chứa dòng sai field fail cả trang; rỗng thật giữ nguyên', () => {
    const schema = SysUserPageDataSchema(0, 20);
    expect(schema.parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
    expect(schema.parse({ total: 2, rows: [row, rowNoStaff] }).rows).toHaveLength(2);
    for (const badRow of [
      { ...row, gh: 7 },
      { ...row, locked: 1 },
      { ...row, zt: 1 },
      { ...row, name: undefined },
    ]) {
      expect(() => schema.parse({ total: 1, rows: [badRow] })).toThrow();
      expect(() => schema.parse({ total: 2, rows: [row, badRow] })).toThrow();
    }
  });

  it('lỗi schema thành 502 tường minh qua usersError (BAD_SCHEMA của ApiClient)', async () => {
    const res = usersError(
      new ApiError('Dữ liệu trả về không đúng định dạng', {
        code: 'BAD_SCHEMA',
        status: 200,
      }),
      'danh sách người dùng',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(false);
    expect(body['kind']).toBe('UPSTREAM');
    expect(body['error']).toBe('Không tải được danh sách người dùng');
  });

  it('guard lỏng optStr/optBool/looseStr đã gỡ khỏi users.ts', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/users.ts'), 'utf8');
    expect(src).not.toMatch(/\b(optStr|optBool|looseStr)\b/);
  });
});
