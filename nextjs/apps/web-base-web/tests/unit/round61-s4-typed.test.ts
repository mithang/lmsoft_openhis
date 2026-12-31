import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiOperatorModelSchema,
  CheckPwdSchema,
  DrugFormulationUsageRowsSchema,
  SysOrgVoRowsSchema,
} from '@/lib/baseapi';

/**
 * Vòng 61 S4 web-base-web — typed fail-closed bốn action còn
 * any/loose trong src/lib/baseapi.ts (khác base-api.ts của S1):
 * CheckPwd, GetDrugFormulationUsageList, BuildLoginStatusOpr,
 * OrgList. Quy trình 6 bước: Planning (rà residual vòng 60:
 * bốn action trên còn qua schema dùng chung guard nuốt rác —
 * SysUserV/DrugFormulationUsage/SysOrgVo/OperatorModel mọi
 * field nullableStr/nullableBoolFlag/nullableStrList biến sai
 * kiểu thành null/false/bỏ phần tử, dòng {} và danh tính trắng
 * lọt thành đăng nhập/tổng giả) → Review (spec .NET trực tiếp:
 * LoginController.CheckPwd dựng SysUserVEntity chỉ
 * Account/Id/TopOrganizeId/Locked/MustChangePassword, ba mã
 * [Required] string, Locked bool?, MustChangePassword bool?;
 * SystemController.GetDrugFormulationUsageList SUCCESS vô điều
 * kiện List<DrugFormulationUsageVO>, service lọc zt="1" từ
 * DrugFormulationUsageEntity jxCode/yfCode [Required]
 * Nullable:False + ISysEntity zt; OrgServiceController.OrgList
 * SUCCESS List<SysOrgVo>, service lọc zt="1", Adapt từ
 * SysOrganizeEntity Id khóa chính gán tay OrganizeId,
 * TopOrganizeId/Name [Required], ParentId/Code/gjjgdm cột
 * nullable; LoginController.BuildLoginStatusOpr SUCCESS
 * BusResult<OperatorModel>, service trả null thật khi không
 * thấy người dùng, còn lại dựng OperatorModel UserId/UserCode
 * từ SysUserVEntity [Required], RoleIdList List<string> từ mã
 * vai trò, cờ bool, field nhân viên null thật khi admin/nhiều
 * cơ sở) → Development (schema typed cục bộ tại cổng này,
 * không sửa schema dùng chung; [] rỗng thật, 0/false/null thật
 * giữ nguyên, mảng thưa/trùng khóa tổ chức fail, mọi
 * baseApi().post trong tệp đều gắn schema tường minh — action
 * không có trong bảng schema không có đường gọi lỏng) →
 * Testing (test này đỏ trước, xanh sau + test cũ khóa trực
 * tiếp + tsc phạm vi) → Review (không login/build nặng, tiếng
 * Việt có dấu) → Publishing (commit nhánh riêng, không
 * merge/push; parent tích hợp).
 */

const org = {
  topOrganizeId: 'top-1',
  organizeId: 'org-1',
  code: 'BV01',
  name: 'Bệnh viện mẫu',
  parentId: null,
  gjjgdm: null,
  zt: '1',
};

const operator = {
  userId: 'u1',
  staffId: null,
  userCode: '000000',
  rygh: null,
  userName: null,
  departmentCode: null,
  yfbmCodeList: null,
  roleIdList: [],
  roleCodeList: null,
  isHospAdministrator: false,
  isAdministrator: false,
  isRoot: false,
  loginIPAddress: '',
  loginIPAddressName: null,
  loginTime: '2026-12-31T11:53:32',
  organizeId: null,
  topOrganizeId: 'top-1',
  appId: 'BASE.BASE',
  departmentName: null,
  needChooseOrgFlag: false,
  mustChangePassword: false,
};

describe('vòng 61 S4 bốn action baseapi typed fail-closed', () => {
  it('CheckPwd: danh tính thật + locked 0/1/null giữ, trắng/rác fail', () => {
    const user = {
      id: 'u1',
      topOrganizeId: 'top-1',
      account: '000000',
      languageType: null,
      locked: null,
      zt: null,
      mustChangePassword: false,
    };
    expect(CheckPwdSchema.parse(user)).toMatchObject({
      id: 'u1',
      account: '000000',
      locked: null,
      mustChangePassword: false,
    });
    expect(CheckPwdSchema.parse({ ...user, locked: 0 }).locked).toBe(false);
    expect(CheckPwdSchema.parse({ ...user, locked: 1 }).locked).toBe(true);
    for (const bad of [
      { ...user, id: '   ' },
      { ...user, id: 'Infinity' },
      { ...user, topOrganizeId: '' },
      { ...user, account: ' ' },
      { ...user, account: 0 },
      { ...user, languageType: {} },
      { ...user, zt: 1 },
      { ...user, locked: 'true' },
      { ...user, locked: 2 },
      { ...user, locked: {} },
      { ...user, mustChangePassword: 'true' },
      {},
      null,
      [],
    ]) {
      expect(CheckPwdSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('DrugFormulationUsage: mã thật + [] giữ, thiếu/trắng/zt lệch/mảng thưa fail', () => {
    expect(
      DrugFormulationUsageRowsSchema.parse([
        { jxCode: '01', yfCode: '008,009', zt: '1' },
      ]),
    ).toEqual([{ jxCode: '01', yfCode: '008,009', zt: '1' }]);
    expect(DrugFormulationUsageRowsSchema.parse([])).toEqual([]);
    const sparse: unknown[] = [];
    sparse[1] = { jxCode: '01', yfCode: '008', zt: '1' };
    for (const bad of [
      [{}],
      [{ jxCode: 33, yfCode: '008', zt: '1' }],
      [{ jxCode: ' ', yfCode: '008', zt: '1' }],
      [{ jxCode: '01', yfCode: null, zt: '1' }],
      [{ jxCode: '01', yfCode: '008', zt: '0' }],
      [{ jxCode: '01', yfCode: '008', zt: null }],
      [{ jxCode: '01', yfCode: '008' }],
      sparse,
      null,
      {},
    ]) {
      expect(
        DrugFormulationUsageRowsSchema.safeParse(bad).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it('OrgList: tổ chức thật + nullable null + [] giữ, {} /trùng/zt lệch/mảng thưa fail', () => {
    expect(SysOrgVoRowsSchema.parse([org])).toEqual([org]);
    expect(SysOrgVoRowsSchema.parse([])).toEqual([]);
    const sparse: unknown[] = [];
    sparse[1] = org;
    for (const bad of [
      [{}],
      [{ ...org, organizeId: null }],
      [{ ...org, organizeId: '  ' }],
      [{ ...org, topOrganizeId: '' }],
      [{ ...org, name: ' ' }],
      [{ ...org, name: {} }],
      [{ ...org, code: 1 }],
      [{ ...org, parentId: true }],
      [{ ...org, zt: '0' }],
      [{ ...org, zt: null }],
      [org, { ...org, organizeId: ' ORG-1 ', name: 'Cơ sở trùng' }],
      sparse,
      null,
    ]) {
      expect(SysOrgVoRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('BuildLoginStatusOpr: operator thật + null thật + [] vai trò giữ, {} /rác fail', () => {
    expect(BaseApiOperatorModelSchema.parse(operator)).toMatchObject({
      userId: 'u1',
      userCode: '000000',
      roleIdList: [],
      isRoot: false,
      mustChangePassword: false,
    });
    expect(BaseApiOperatorModelSchema.parse(null)).toBeNull();
    expect(
      BaseApiOperatorModelSchema.parse({ ...operator, isAdministrator: 0 })
        ?.isAdministrator,
    ).toBe(false);
    expect(
      BaseApiOperatorModelSchema.parse({ ...operator, roleIdList: ['r1'] })
        ?.roleIdList,
    ).toEqual(['r1']);
    // Biến thể PascalCase (.NET bind không phân biệt hoa-thường,
    // tiền lệ vòng 55 S1) vẫn qua khi nhất quán; hai biến thể
    // danh tính lệch nhau là payload mơ hồ -> fail.
    expect(
      BaseApiOperatorModelSchema.parse({
        UserId: 'u1',
        UserCode: '000000',
        RoleIdList: ['r1'],
        IsRoot: false,
        MustChangePassword: true,
      }),
    ).toMatchObject({ UserId: 'u1', RoleIdList: ['r1'] });
    for (const bad of [
      {},
      { ...operator, UserId: 'u-khac' },
      { ...operator, userId: ' ' },
      { ...operator, userCode: '' },
      { ...operator, userName: {} },
      { ...operator, roleIdList: 'r1' },
      { ...operator, roleIdList: ['r1', 2] },
      { ...operator, roleIdList: [null] },
      { ...operator, roleIdList: [' '] },
      { ...operator, yfbmCodeList: [1] },
      { ...operator, isRoot: 'true' },
      { ...operator, isAdministrator: 2 },
      { ...operator, mustChangePassword: 'false' },
      { ...operator, loginTime: 123 },
      [],
      'x',
    ]) {
      expect(
        BaseApiOperatorModelSchema.safeParse(bad).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it('mọi baseApi().post trong baseapi đều gắn schema, bốn action dùng schema mới', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    const posts = src.match(/baseApi\(\)\.post\(/g) ?? [];
    const schemaArgs =
      src.match(
        /(CheckPwdSchema|DrugUsageRowsSchema|DrugFormulationUsageRowsSchema|BaseApiOperatorModelSchema|UserIdentitySchema|SysOrgVoRowsSchema|SysDepartmentRowsSchema|SysUserSvcPageSchema\(|BaseApiMenuRowsSchema|BaseApiRegAppRowsSchema)/g,
      ) ?? [];
    expect(posts.length).toBeGreaterThan(0);
    expect(schemaArgs.length).toBeGreaterThanOrEqual(posts.length);
    expect(src).toContain("'/api/login/CheckPwd', envelope(parsed), CheckPwdSchema");
    expect(src).toContain(
      "'/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema",
    );
    expect(src).toContain("'/api/organize/OrgList', svcEnvelope('', operator), SysOrgVoRowsSchema");
    expect(src).not.toMatch(/(?<!BaseApi)OperatorModelSchema, auth/);
    expect(src).not.toMatch(/envelope\(userId\), (?<!BaseApi)OperatorModelSchema/);
  });
});
