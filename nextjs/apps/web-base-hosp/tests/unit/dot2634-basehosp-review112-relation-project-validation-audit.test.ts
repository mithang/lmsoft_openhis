import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  RELATION_PROJECT_STRICT_ACTIONS,
  validateRelationProjectStrict,
} from '@/lib/relation-project-strict';
import { validateRoleUserSubmit } from '@/lib/role-submit';
import { validateUserRelationSubmit } from '@/lib/user-submit';
import {
  validateProjectDeleteMl,
  validateProjectMlSubmit,
  validateProjectMxSubmit,
} from '@/lib/project-submit';
import { validatePersonalPasswordValue } from '@/lib/personal-password';

/**
 * dot-2634 review112 slice2: X-22/X-23 strict allowlist 10 action
 * (strict 75/100 -> 85/100, còn 15 = 3 DeleteForm + 12 khác).
 * Audit gốc .NET vs BFF: Project 5 action + PersonalPassword đã
 * strict sẵn (tier1 dựng lại đúng tham số gốc, alias lệch chặn,
 * PersonalPassword chỉ {newpwd} của chính mình — không mở đặt lại
 * mật khẩu người khác, A346/X-26 chờ user chốt); Role_SubmitRoleUser
 * + 3 User relation tier1 chuẩn hóa khóa/list + cắt field phần tử
 * nhưng top-level thừa (entity/keyValue/field lạ) còn lọt upstream.
 * Validator strict chạy trước tier1: chỉ giữ tham số gốc + alias
 * tier1 đã khóa (alias lệch vẫn do tier1 chặn), cắt audit/identity/
 * top-level/entity lạ; tier1 phía sau quyết required/list/org.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const ACTIONS = [
  'Role_SubmitRoleUser',
  'User_SubmitPersonalPassword',
  'User_UpdateUserRole',
  'User_SubmitUserStaff',
  'User_SubmitUserYfbm',
  'Project_InsertProjectMx',
  'Project_UpdateProjectMx',
  'Project_DeleteMl',
  'Project_InsertMl',
  'Project_UpdateMl',
];

const JUNK = {
  CreatorCode: 'hacker',
  CreateTime: '2020-01-01',
  LastModifierCode: 'hacker',
  LastModifyTime: '2020-01-01',
  OrganizeId: 'org-khac',
  TopOrganizeId: 'top',
  staffId: 's1',
  isRoot: true,
  entity: { CreatorCode: 'hacker', foo: 'bar' },
  foo: 'bar',
  page: 1,
  keyword: 'x',
};

function strict(
  action: string,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const copy = JSON.parse(JSON.stringify(payload)) as Record<
    string,
    unknown
  >;
  expect(validateRelationProjectStrict(action, copy)).toBeNull();
  return copy;
}

describe('dot-2634 review112 slice2 strict relation/project/password', () => {
  it('đúng 10 action slice2, nối dispatch 1 import + 1 khối if', () => {
    expect([...RELATION_PROJECT_STRICT_ACTIONS].sort()).toEqual(
      [...ACTIONS].sort(),
    );
    const bff = read('src/lib/base-bff.ts');
    expect(
      bff.match(/from '\.\/relation-project-strict'/g),
    ).toHaveLength(1);
    expect(bff.match(/validateRelationProjectStrict\(/g)).toHaveLength(1);
    for (const a of ACTIONS) expect(bff).toContain(`action === '${a}'`);
  });

  it('Role_SubmitRoleUser: cắt top/entity lạ + field phần tử, tier1 ra đúng {roleId,userList}', () => {
    const payload = strict('Role_SubmitRoleUser', {
      roleId: 'role-1',
      userList: [
        { First: 'u1', Second: 'org-1', CreatorCode: 'hacker', foo: 1 },
      ],
      userId: 'u-khac',
      keyValue: 'role-khac',
      ...JUNK,
    });
    expect(Object.keys(payload).sort()).toEqual(['roleId', 'userList']);
    expect(payload.userList).toEqual([{ First: 'u1', Second: 'org-1' }]);
    expect(validateRoleUserSubmit(payload, 'org-1')).toBeNull();
    expect(payload).toEqual({
      roleId: 'role-1',
      userList: [{ First: 'u1', Second: 'org-1' }],
    });
    // Alias lệch / csv userIds vẫn fail-closed ở tier1.
    const alias = strict('Role_SubmitRoleUser', {
      roleId: 'role-1',
      ROLEID: 'role-2',
      userList: [],
    });
    expect(validateRoleUserSubmit(alias, 'org-1')).not.toBeNull();
    const csv = strict('Role_SubmitRoleUser', {
      roleId: 'role-1',
      userList: [],
      userIds: 'u1',
    });
    expect(validateRoleUserSubmit(csv, 'org-1')).not.toBeNull();
    // Second cơ sở khác vẫn chặn (không gán chéo).
    const cross = strict('Role_SubmitRoleUser', {
      roleId: 'role-1',
      userList: [{ First: 'u1', Second: 'org-khac' }],
    });
    expect(validateRoleUserSubmit(cross, 'org-1')).not.toBeNull();
  });

  it('User relations: cắt top/entity lạ, alias lệch chặn, tier1 ra đúng khóa+list', () => {
    const cases = [
      {
        action: 'User_UpdateUserRole',
        listField: 'roleList' as const,
        label: 'vai trò',
        input: { keyValue: 'user-1', roleList: 'role-1,role-2' },
        extra: { userId: 'user-khac', roleId: 'r', staffIds: 's' },
        expected: { keyValue: 'user-1', roleList: 'role-1,role-2' },
      },
      {
        action: 'User_SubmitUserStaff',
        listField: 'staffIds' as const,
        label: 'nhân viên',
        input: { userId: 'user-1', staffIds: 'staff-1' },
        extra: { keyValue: 'user-khac', id: 'user-khac2', roleList: 'r' },
        expected: { userId: 'user-1', staffIds: 'staff-1' },
      },
      {
        action: 'User_SubmitUserYfbm',
        listField: 'yfbmCode' as const,
        label: 'nhà thuốc',
        input: { userId: 'user-1', yfbmCode: 'org-1a88123jkjfwe13120jyf1' },
        extra: { keyValue: 'user-khac', staffIds: 's' },
        expected: {
          userId: 'user-1',
          yfbmCode: 'org-1a88123jkjfwe13120jyf1',
        },
      },
    ];
    for (const c of cases) {
      const payload = strict(c.action, { ...c.input, ...c.extra, ...JUNK });
      expect(validateUserRelationSubmit(payload, c.listField, c.label)).toBeNull();
      expect(payload).toEqual(c.expected);
    }
    // Alias khóa/list lệch vẫn chặn ở tier1 (không ghi cho người khác).
    const aliasKey = strict('User_UpdateUserRole', {
      keyValue: 'user-1',
      id: 'user-2',
      roleList: 'role-1',
    });
    expect(
      validateUserRelationSubmit(aliasKey, 'roleList', 'vai trò'),
    ).not.toBeNull();
    const aliasList = strict('User_SubmitUserYfbm', {
      userId: 'user-1',
      yfbmCode: '',
      yfbmCodes: 'org-1a88123jkjfwe13120jyf1',
    });
    expect(
      validateUserRelationSubmit(aliasList, 'yfbmCode', 'nhà thuốc'),
    ).not.toBeNull();
    // Vắng list tường minh vẫn chặn (không xóa hết lặng lẽ).
    const missing = strict('User_SubmitUserStaff', { userId: 'user-1' });
    expect(
      validateUserRelationSubmit(missing, 'staffIds', 'nhân viên'),
    ).not.toBeNull();
  });

  it('User_SubmitPersonalPassword: chỉ {newpwd} chính mình, cắt đích/alias/audit, không echo', () => {
    const payload = strict('User_SubmitPersonalPassword', {
      newpwd: ' abc123 ',
      newPassword: 'xyz789',
      NEWPWD: 'xyz789',
      userId: 'user-khac',
      keyValue: 'user-khac',
      account: 'nguoi-khac',
      ...JUNK,
    });
    expect(payload).toEqual({ newpwd: ' abc123 ' });
    expect(validatePersonalPasswordValue(payload.newpwd)).toBeNull();
    // Chỉ alias (không newpwd đúng case) -> rỗng -> tier1 chặn,
    // không thành đường đặt mật khẩu qua alias/đích khác.
    const aliasOnly = strict('User_SubmitPersonalPassword', {
      newPassword: 'abc123',
      userId: 'user-khac',
    });
    expect(aliasOnly).toEqual({});
    expect(validatePersonalPasswordValue(aliasOnly.newpwd)).not.toBeNull();
  });

  it('Project Mx/Delete: cắt top/entity/audit lạ, tier1 ra đúng tham số gốc, alias lệch chặn', () => {
    for (const action of [
      'Project_InsertProjectMx',
      'Project_UpdateProjectMx',
    ]) {
      const payload = strict(action, {
        kmdm: 'GM01',
        xmdm: '12',
        zt: '0',
        keyValue: 'GM02',
        ...JUNK,
      });
      expect(Object.keys(payload).sort()).toEqual(['kmdm', 'xmdm']);
      expect(validateProjectMxSubmit(payload)).toBeNull();
      expect(payload).toEqual({ kmdm: 'GM01', xmdm: '12' });
      const alias = strict(action, { kmdm: 'GM01', KMDM: 'GM02', xmdm: '12' });
      expect(validateProjectMxSubmit(alias)).not.toBeNull();
    }
    const del = strict('Project_DeleteMl', {
      kmdm: 'GM01',
      xmdm: '12',
      ...JUNK,
    });
    expect(del).toEqual({ kmdm: 'GM01' });
    expect(validateProjectDeleteMl(del)).toBeNull();
    expect(del).toEqual({ kmdm: 'GM01' });
  });

  it('Project Insert/UpdateMl: giữ phẳng+entity UI khớp, cắt audit/top lạ, tier1 ra đúng 7 tham số', () => {
    const ml = {
      kmmc: 'Gói mẫu',
      kmdm: 'GM01',
      sjkmdm: '',
      xmlx: '1',
      gmlbz: '0',
      sl: '2',
      zt: '1',
    };
    for (const [action, isUpdate] of [
      ['Project_InsertMl', false],
      ['Project_UpdateMl', true],
    ] as const) {
      const payload = strict(action, {
        ...ml,
        ...(isUpdate ? { keyValue: 'GM01' } : {}),
        ...JUNK,
        entity: { ...ml, CreatorCode: 'hacker', foo: 'bar' },
      });
      expect(payload).not.toHaveProperty('foo');
      expect(payload.entity).toEqual(ml);
      expect(validateProjectMlSubmit(payload, isUpdate)).toBeNull();
      expect(payload).toEqual(ml);
    }
    // Entity lệch phẳng / khóa lệch vẫn fail-closed ở tier1.
    const mismatch = strict('Project_UpdateMl', {
      ...ml,
      keyValue: 'GM01',
      entity: { ...ml, kmmc: 'Tên khác' },
    });
    expect(validateProjectMlSubmit(mismatch, true)).not.toBeNull();
    const alias = strict('Project_InsertMl', { ...ml, KMDM: 'GM02' });
    expect(validateProjectMlSubmit(alias, false)).not.toBeNull();
    // Entity hỏng dạng không bị cắt lặng lẽ thành ghi phẳng.
    const badEntity = strict('Project_InsertMl', { ...ml, entity: 'x' });
    expect(validateProjectMlSubmit(badEntity, false)).not.toBeNull();
  });
});
