import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { LoginBOSchema, OperatorModelSchema, SysUserVSchema, UALoginBOSchema } from './auth.js';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  MenuAuthRequestSchema,
  QueryParamsBaseSchema,
  SysDepartmentSchema,
  SysOrgVoSchema,
  SysUserVOSchema,
} from './org.js';

/**
 * dot-2078: field chuỗi/mảng strict còn lại sau dot-2077.
 * Chuỗi nullable: nguyên văn giữ, số hữu hạn thành chuỗi (mã số),
 * bool/Infinity/NaN/object/mảng -> null (không mã/tên giả).
 * Mảng mã: phần tử rác bị bỏ, không phải mảng -> null (không tự bọc).
 * Field danh tính/credential bắt buộc giữ strict fail-closed.
 * Null/thiếu/mảng rỗng giữ nguyên — contract 11 portal + mobile không đổi.
 */
const BAD = [true, false, Infinity, -Infinity, NaN, {}, { code: 'x' }, ['x'], [1]] as const;

describe('dot-2078 OperatorModel chuỗi/mảng', () => {
  it('giá trị thật giữ nguyên văn, mã số thành chuỗi, null/thiếu giữ nguyên', () => {
    const parsed = OperatorModelSchema.parse({
      userId: 'u1', userName: 'Nguyễn Văn A', departmentCode: 101,
      roleIdList: ['role-1', ' role-2 '], yfbmCodeList: [], roleCodeList: null,
      loginIPAddress: null,
    });
    expect(parsed.userName).toBe('Nguyễn Văn A');
    expect(parsed.departmentCode).toBe('101');
    expect(parsed.roleIdList).toEqual(['role-1', ' role-2 ']);
    expect(parsed.yfbmCodeList).toEqual([]);
    expect(parsed.roleCodeList).toBeNull();
    expect(parsed.loginIPAddress).toBeNull();
    const missing = OperatorModelSchema.parse({});
    expect('userId' in missing).toBe(false);
    expect('roleIdList' in missing).toBe(false);
  });
  it('rác chuỗi thành null, không thành tên/mã giả, không vỡ phiên', () => {
    for (const bad of BAD) {
      const parsed = OperatorModelSchema.parse({
        userId: bad, userName: bad, departmentCode: bad, appId: bad, organizeId: bad,
      });
      expect(parsed.userId).toBeNull();
      expect(parsed.userName).toBeNull();
      expect(parsed.departmentCode).toBeNull();
      expect(parsed.appId).toBeNull();
      expect(parsed.organizeId).toBeNull();
    }
  });
  it('phần tử mảng rác bị bỏ, mã số giữ, không cấp vai trò giả', () => {
    const parsed = OperatorModelSchema.parse({
      roleIdList: ['role-1', true, Infinity, NaN, null, {}, ['role-x'], 2, 0, 'role-3'],
      roleCodeList: [false, {}, Infinity],
    });
    expect(parsed.roleIdList).toEqual(['role-1', '2', '0', 'role-3']);
    expect(parsed.roleCodeList).toEqual([]);
  });
  it('không phải mảng -> null, không tự bọc mã vô hướng thành danh sách', () => {
    for (const bad of ['role-1', 1, true, Infinity, { 0: 'role-1' }]) {
      expect(OperatorModelSchema.parse({ roleIdList: bad }).roleIdList).toBeNull();
    }
  });
});

describe('dot-2078 SysOrgVo/SysDepartment/SysUserVO', () => {
  it('danh sách tổ chức không vỡ vì 1 dòng rác', () => {
    const rows = z.array(SysOrgVoSchema).parse([
      { organizeId: 'o1', code: 'BV01', name: 'Bệnh viện', zt: '1' },
      { organizeId: {}, code: true, name: ['x'], zt: Infinity },
      { organizeId: 7, code: 0, name: null },
      {},
    ]);
    expect(rows[0]).toMatchObject({ code: 'BV01', name: 'Bệnh viện' });
    expect(rows[1]).toMatchObject({ organizeId: null, code: null, name: null, zt: null });
    expect(rows[2]).toMatchObject({ organizeId: '7', code: '0', name: null });
    expect(rows[3]).toEqual({});
  });
  it('khoa/người dùng: tên/mã rác thành null, dòng thật nguyên vẹn', () => {
    const dept = SysDepartmentSchema.parse({
      id: 'd1', name: {}, code: Infinity, py: true, parentId: ['d0'],
    });
    expect(dept).toMatchObject({ id: 'd1', name: null, code: null, py: null, parentId: null });
    const user = SysUserVOSchema.parse({
      id: 'u1', topOrganizeId: 'o1', account: '000000',
      gh: 123, name: false, departmentCode: {}, departmentName: NaN,
    });
    expect(user).toMatchObject({
      account: '000000', gh: '123', name: null, departmentCode: null, departmentName: null,
    });
  });
  it('id khoa bắt buộc strict: rác/số/thiếu fail-closed', () => {
    for (const bad of [...BAD, 1, null, undefined]) {
      expect(SysDepartmentSchema.safeParse({ id: bad }).success).toBe(false);
    }
  });
});

describe('dot-2078 QueryParamsBase/MenuAuthRequest', () => {
  it('keyword/orgId/code rác thành null, stringList lọc phần tử rác', () => {
    const parsed = QueryParamsBaseSchema.parse({
      keyword: {}, orgId: true, code: 42,
      stringList: ['a', Infinity, null, {}, 3],
    });
    expect(parsed).toMatchObject({ keyword: null, orgId: null, code: '42' });
    expect(parsed.stringList).toEqual(['a', '3']);
    expect(QueryParamsBaseSchema.parse({ stringList: 'a' }).stringList).toBeNull();
  });
  it('RoleIdList lọc rác, DB/UserId/MenuAppId rác thành null', () => {
    const parsed = MenuAuthRequestSchema.parse({
      RoleIdList: ['r1', true, {}, Infinity, 9],
      DB: {}, UserId: ['u1'], MenuAppId: false,
    });
    expect(parsed.RoleIdList).toEqual(['r1', '9']);
    expect(parsed).toMatchObject({ DB: null, UserId: null, MenuAppId: null });
    expect(MenuAuthRequestSchema.parse({ RoleIdList: 'r1' }).RoleIdList).toBeNull();
    expect(MenuAuthRequestSchema.parse({ RoleIdList: [] }).RoleIdList).toEqual([]);
  });
});

describe('dot-2078 DrugUsage/DrugFormulationUsage/DrugUsageRequest', () => {
  it('danh sách thuốc không vỡ vì field nullable rác', () => {
    const rows = z.array(DrugUsageSchema).parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: 'ST', px: 1, yplx: '2', zt: '1' },
      {
        yfId: '2', yfCode: '5', yfmc: 'Dung thuoc hit', py: {}, px: Infinity,
        yplx: true, createTime: [], creatorCode: NaN, zt: {},
      },
      { yfId: '3', yfCode: '6', yfmc: 'Uong', px: -2, yplx: 1, lastModifyTime: null },
    ]);
    expect(rows[0]).toMatchObject({ py: 'ST', px: 1, yplx: '2' });
    expect(rows[1]).toMatchObject({
      py: null, px: null, yplx: null, createTime: null, creatorCode: null, zt: null,
    });
    expect(rows[2]).toMatchObject({ px: -2, yplx: '1', lastModifyTime: null });
  });
  it('dạng bào chế: mã rác thành null, mã số thành chuỗi', () => {
    expect(DrugFormulationUsageSchema.parse({ jxCode: 33, yfCode: '008', zt: '1' }))
      .toMatchObject({ jxCode: '33', yfCode: '008', zt: '1' });
    expect(DrugFormulationUsageSchema.parse({ jxCode: {}, yfCode: true, zt: Infinity }))
      .toMatchObject({ jxCode: null, yfCode: null, zt: null });
  });
  it('request thuốc: code/yplx rác thành null, nguyên âm giữ như cũ', () => {
    expect(DrugUsageRequestSchema.parse({ code: '00001', yplx: 1 }))
      .toMatchObject({ code: '00001', yplx: 1 });
    expect(DrugUsageRequestSchema.parse({ code: {}, yplx: Infinity }))
      .toMatchObject({ code: null, yplx: null });
    expect(DrugUsageRequestSchema.parse({ yplx: 1.5 }).yplx).toBeNull();
    expect(DrugUsageRequestSchema.parse({ yplx: '1' }).yplx).toBeNull();
    expect('code' in DrugUsageRequestSchema.parse({})).toBe(false);
  });
  it('yfId/yfCode/yfmc bắt buộc strict: rác/số fail-closed, không bịa thuốc', () => {
    const base = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' };
    for (const field of ['yfId', 'yfCode', 'yfmc'] as const) {
      for (const bad of [...BAD, 1, null]) {
        expect(DrugUsageSchema.safeParse({ ...base, [field]: bad }).success).toBe(false);
      }
    }
  });
});

describe('dot-2078 danh tính/credential bắt buộc giữ strict', () => {
  it('SysUserV id/topOrganizeId/account rác/số fail-closed', () => {
    const base = { id: 'u1', topOrganizeId: 'o1', account: '000000' };
    for (const field of ['id', 'topOrganizeId', 'account'] as const) {
      for (const bad of [...BAD, 1, null]) {
        expect(SysUserVSchema.safeParse({ ...base, [field]: bad }).success).toBe(false);
      }
    }
    expect(SysUserVSchema.parse(base).account).toBe('000000');
  });
  it('LoginBO/UALoginBO không nhận rác/số thành credential giả', () => {
    expect(LoginBOSchema.safeParse({ Username: '000000', Password: 'abc' }).success).toBe(true);
    for (const bad of [...BAD, 1, '']) {
      expect(LoginBOSchema.safeParse({ Username: bad, Password: 'abc' }).success).toBe(false);
      expect(UALoginBOSchema.safeParse({ access_token: bad === '' ? 1 : bad }).success).toBe(false);
    }
    expect(UALoginBOSchema.parse({ access_token: null }).access_token).toBeNull();
    expect('access_token' in UALoginBOSchema.parse({})).toBe(false);
  });
});
