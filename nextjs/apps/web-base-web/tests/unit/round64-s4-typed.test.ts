import { describe, expect, it } from 'vitest';
import {
  AuthAppRowSchema,
  BaseApiMenuRowsSchema,
  BaseApiOperatorModelSchema,
  BaseApiRegAppRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';

/**
 * Vòng 64 S4 web-base-web — typed fail-closed họ secret non-null
 * còn lỏng trong src/lib/baseapi.ts. Quy trình 6 bước: Planning
 * (rà residual: vòng 62 chỉ chốt đúng bốn khóa
 * userPassword/UserPassword/userSecretkey/UserSecretkey ở dòng
 * GetSysUserPage, vòng 63 chỉ chốt khóa secret cấp ngoài của
 * BuildLoginStatusOpr; các họ rows menu/ứng dụng/cách dùng
 * thuốc/liên hệ dạng bào chế/cơ sở/khoa/người dùng đều
 * passthrough nên khóa secret biến thể hoa-thường, khóa
 * password/secretkey/token/access_token khác và secret lồng
 * trong trường lạ vẫn lọt nguyên văn vào object BFF rồi có thể
 * ra trình duyệt qua route danh mục/menu) → Review (spec .NET
 * trực tiếp đã đối chiếu ở vòng 40/61/62/63: các VO/entity của
 * bảy họ rows không có trường mật khẩu/secret/token, riêng
 * GetSysUserPage projection gán null tường minh cho
 * UserPassword/UserSecretkey và BuildLoginStatusOpr không gán
 * token/access_token; .NET bind không phân biệt hoa-thường nên
 * mọi biến thể của cùng khóa secret là một trường) →
 * Development (chốt dùng chung: khóa secret mọi biến thể
 * hoa-thường/gạch dưới/gạch nối, kể cả lồng trong trường lạ
 * passthrough, chỉ null/thiếu mới là thật; non-null kể cả
 * chuỗi rỗng/0/false fail tường minh thay giữ nguyên văn;
 * [] rỗng thật, px/authType/mzzybz 0 thật, null thật và trường
 * lạ không phải secret giữ nguyên) → Testing (test này đỏ
 * trước, xanh sau + test cũ khóa trực tiếp + tsc phạm vi) →
 * Review (không đăng nhập/build nặng, tiếng Việt có dấu) →
 * Publishing (commit nhánh riêng, không merge/push; parent
 * tích hợp).
 */

const menu = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Quản lý hệ thống',
  enName: null,
  code: 'SYS',
  appId: 'BASE.BASE',
  icon: null,
  urlAddress: '/sys',
  target: null,
  px: 0,
  description: null,
  zt: '1',
};

const regApp = {
  authId: 'a1',
  appId: 'BASE.BASE',
  appName: 'Quản trị cơ sở',
  domain: '',
  host: null,
  authType: 0,
};

const drugUsage = {
  yfId: '10',
  yfCode: '00001',
  yfmc: 'Sắc trước',
  py: null,
  px: 0,
  yplx: '2',
  createTime: '2019-04-18T20:40:16.623',
  creatorCode: 'root',
  lastModifyTime: null,
  lastModifierCode: null,
  zt: '1',
};

const formulation = { jxCode: 'jx1', yfCode: 'yf1', zt: '1' };

const org = {
  topOrganizeId: 'top-1',
  organizeId: 'org-1',
  code: 'BV01',
  name: 'Bệnh viện mẫu',
  parentId: null,
  gjjgdm: null,
  zt: '1',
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

const operator = {
  userId: 'u1',
  userCode: '000000',
  roleIdList: [],
  isRoot: false,
  mustChangePassword: false,
};

const rowFamilies = [
  ['menu', BaseApiMenuRowsSchema, menu],
  ['ứng dụng', BaseApiRegAppRowsSchema, regApp],
  ['cách dùng thuốc', DrugUsageRowsSchema, drugUsage],
  ['liên hệ dạng bào chế', DrugFormulationUsageRowsSchema, formulation],
  ['cơ sở', SysOrgVoRowsSchema, org],
  ['khoa', SysDepartmentRowsSchema, dept],
  ['người dùng', SysUserVORowsSchema, user],
] as const;

describe('vòng 64 S4 secret non-null passthrough typed fail-closed', () => {
  it('dòng thật + [] rỗng + 0/null thật + trường lạ giữ nguyên', () => {
    for (const [name, schema, row] of rowFamilies) {
      expect(schema.parse([]), name).toEqual([]);
      expect(schema.parse([{ ...row, truongLa: 'giữ' }]), name).toEqual([
        { ...row, truongLa: 'giữ' },
      ]);
      // Khóa secret null thật (projection gán null) giữ nguyên.
      expect(
        schema.parse([{ ...row, password: null, token: null }]),
        name,
      ).toEqual([{ ...row, password: null, token: null }]);
    }
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(AuthAppRowSchema.parse(regApp)).toEqual(regApp);
    expect(BaseApiOperatorModelSchema.parse(operator)).toEqual(operator);
    expect(BaseApiOperatorModelSchema.parse(null)).toBeNull();
  });

  it('khóa secret non-null mọi biến thể hoa-thường fail ở mọi họ rows', () => {
    const secretKeys = [
      'USERPASSWORD',
      'UserSecretKey',
      'password',
      'secretKey',
      'secret_key',
      'secret',
      'token',
      'access_token',
      'AccessToken',
      'refreshToken',
      'appSecret',
      'client_secret',
    ];
    for (const [name, schema, row] of rowFamilies) {
      for (const key of secretKeys) {
        const result = schema.safeParse([{ ...row, [key]: 'bi-lo' }]);
        expect(result.success, `${name} ${key}`).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some((issue) =>
              issue.message.includes('bí mật'),
            ),
            `${name} ${key} thông điệp`,
          ).toBe(true);
        }
      }
    }
    // Đường catalog dùng AuthAppRowSchema từng dòng cũng chốt.
    expect(
      AuthAppRowSchema.safeParse({ ...regApp, token: 'bi-lo' }).success,
    ).toBe(false);
  });

  it('secret chuỗi rỗng/0/false vẫn là non-null lệch spec, không giả rỗng', () => {
    for (const [name, schema, row] of rowFamilies) {
      for (const value of ['', 0, false]) {
        expect(
          schema.safeParse([{ ...row, password: value }]).success,
          `${name} ${String(value)}`,
        ).toBe(false);
      }
    }
  });

  it('secret lồng trong trường lạ passthrough cũng fail, null lồng giữ', () => {
    for (const [name, schema, row] of rowFamilies) {
      expect(
        schema.safeParse([
          { ...row, truongLa: { nested: [{ refresh_token: 'bi-lo' }] } },
        ]).success,
        name,
      ).toBe(false);
      expect(
        schema.parse([{ ...row, truongLa: { nested: [{ token: null }] } }]),
        name,
      ).toEqual([{ ...row, truongLa: { nested: [{ token: null }] } }]);
    }
    expect(
      BaseApiOperatorModelSchema.safeParse({
        ...operator,
        truongLa: { password: 'bi-lo' },
      }).success,
    ).toBe(false);
    expect(
      BaseApiOperatorModelSchema.parse({
        ...operator,
        truongLa: { password: null },
      }),
    ).toEqual({ ...operator, truongLa: { password: null } });
  });
});
