import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2562 review vòng 88 slice 2 (X-27 gán vai trò): đối chiếu gốc
 * MVC UserController.UpdateUserRole/submitUserStaff/submitUserYfbm +
 * RoleController.submitRoleUser + Views/User/{Index,Roles,
 * CorrelationPharmacy} + Views/Role/Index btn_users với Next UI
 * (UserRelationsClient 3 quan hệ + RoleUsersPanel/UserSelectorDialog)
 * và BFF /api/base.
 * Gap thật: Role_SubmitRoleUser chưa có validator BFF — HOSP.API
 * vắng userList rơi nhánh PList(userList,userIds) rỗng rồi domain
 * xóa hết Sys_UserRole của vai trò + success (sanitize còn cắt
 * userList:null thành vắng mặt); csv userList/userIds tự đặt
 * Second=tổ chức phiên bỏ qua cây chọn; phần tử First rỗng/trùng/
 * Second lệch cơ sở phiên/field identity-audit lọt tới domain chèn
 * rác. Ba quan hệ người dùng (dot-2445) còn alias mơ hồ: keyValue
 * vs id lệch (validator lấy cuối, API Key() lấy keyValue trước),
 * UserId khác case lệch userId (API ExtraToken lấy khóa đầu),
 * yfbmCodes alias của API bỏ qua chuẩn hóa, list trùng khác case
 * lệch tập. UI vai trò của người dùng chưa gán nhân viên vẫn gọi
 * nạp rồi hiện lỗi thay vì khóa như btn_roles gốc không mở modal.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công');
});

describe('dot2562 Role_SubmitRoleUser BFF ép userList tường minh', () => {
  it('thiếu/null/csv/alias userIds -> 400, không xóa hết lặng lẽ', async () => {
    for (const body of [
      { roleId: 'role-1' },
      { roleId: 'role-1', userList: null },
      { roleId: 'role-1', userList: 'user-2,user-3' },
      { roleId: 'role-1', userIds: 'user-2,user-3' },
      { roleId: 'role-1', userList: [], userIds: 'user-2' },
      { userList: [] },
      { roleId: '  ', userList: [] },
      { roleId: 123, userList: [] },
      { roleId: 'role-1', RoleId: 'role-khac', userList: [] },
      { roleId: 'role-1', userList: [], UserList: [{ First: 'u', Second: 'org-top' }] },
    ]) {
      const res = await post('Role_SubmitRoleUser', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('phần tử hỏng/trùng/Second lệch cơ sở phiên -> 400', async () => {
    for (const userList of [
      [null],
      ['user-2'],
      [{ First: '', Second: 'org-top' }],
      [{ First: '  ', Second: 'org-top' }],
      [{ First: 'user-2' }],
      [{ Second: 'org-top' }],
      [{ First: 123, Second: 'org-top' }],
      [{ First: 'user-2', Second: 'org-khac' }],
      [{ First: 'user-2', Second: '*' }],
      [
        { First: 'user-2', Second: 'org-top' },
        { First: 'user-2', Second: 'org-top' },
      ],
      [{ First: 'user-2', first: 'user-khac', Second: 'org-top' }],
    ]) {
      const res = await post('Role_SubmitRoleUser', { roleId: 'role-1', userList });
      expect(res.status, JSON.stringify(userList)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ: trim, cắt identity-audit/field lạ trong phần tử, giữ thứ tự', async () => {
    const res = await post('Role_SubmitRoleUser', {
      roleId: ' role-1 ',
      userList: [
        {
          First: ' user-2 ',
          Second: ' org-top ',
          Id: 'junk',
          CreatorCode: 'client-khai',
          CreateTime: '2020-01-01',
          OrganizeId: 'org-khac',
          zt: '0',
        },
        { first: 'user-3', second: 'org-top' },
      ],
    });
    expect(res.status).toBe(200);
    const payload = upstream('Role_SubmitRoleUser');
    expect(payload).toEqual({
      roleId: 'role-1',
      userList: [
        { First: 'user-2', Second: 'org-top' },
        { First: 'user-3', Second: 'org-top' },
      ],
    });
  });

  it('userList rỗng tường minh = xóa hết chủ đích như gốc (UI đã confirm)', async () => {
    const res = await post('Role_SubmitRoleUser', { roleId: 'role-1', userList: [] });
    expect(res.status).toBe(200);
    expect(upstream('Role_SubmitRoleUser')).toEqual({ roleId: 'role-1', userList: [] });
  });
});

describe('dot2562 quan hệ người dùng: alias mơ hồ fail-closed', () => {
  it('UpdateUserRole keyValue/id lệch hoặc list trùng khác case lệch tập -> 400', async () => {
    for (const body of [
      { keyValue: 'user-2', id: 'user-khac', roleList: 'role-1' },
      { KeyValue: 'user-2', id: 'user-khac', roleList: 'role-1' },
      { keyValue: 'user-2', roleList: 'role-1', RoleList: 'role-khac' },
      { keyValue: 123, roleList: 'role-1' },
    ]) {
      const res = await post('User_UpdateUserRole', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('UpdateUserRole alias khớp nhau: chuẩn hóa một khóa keyValue + roleList', async () => {
    const res = await post('User_UpdateUserRole', {
      KeyValue: ' user-2 ',
      id: 'user-2',
      RoleList: ' role-1, role-1 ,role-2 ',
    });
    expect(res.status).toBe(200);
    expect(upstream('User_UpdateUserRole')).toEqual({
      keyValue: 'user-2',
      roleList: 'role-1,role-2',
    });
  });

  it('SubmitUserStaff UserId lệch userId / list trùng khác case -> 400; khớp thì chuẩn hóa', async () => {
    for (const body of [
      { userId: 'user-2', UserId: 'user-khac', staffIds: 'staff-1' },
      { userId: 'user-2', staffIds: 'staff-1', StaffIds: 'staff-khac' },
    ]) {
      const res = await post('User_SubmitUserStaff', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const res = await post('User_SubmitUserStaff', {
      UserId: ' user-2 ',
      StaffIds: ' staff-1,staff-1 ',
    });
    expect(res.status).toBe(200);
    expect(upstream('User_SubmitUserStaff')).toEqual({
      userId: 'user-2',
      staffIds: 'staff-1',
    });
  });

  it('SubmitUserYfbm yfbmCodes alias: lệch yfbmCode -> 400, một mình thì chuẩn hóa về yfbmCode', async () => {
    const bad = await post('User_SubmitUserYfbm', {
      userId: 'user-2',
      yfbmCode: '',
      yfbmCodes: 'org-topa88123jkjfwe13120jYF01',
    });
    expect(bad.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    const res = await post('User_SubmitUserYfbm', {
      userId: 'user-2',
      yfbmCodes: ' org-topa88123jkjfwe13120jYF01, org-topa88123jkjfwe13120jYF01 ',
    });
    expect(res.status).toBe(200);
    expect(upstream('User_SubmitUserYfbm')).toEqual({
      userId: 'user-2',
      yfbmCode: 'org-topa88123jkjfwe13120jYF01',
    });
  });

  it('list rỗng tường minh vẫn là xóa hết chủ đích cả 3 quan hệ', async () => {
    for (const [action, body] of [
      ['User_UpdateUserRole', { keyValue: 'user-2', roleList: '' }],
      ['User_SubmitUserStaff', { userId: 'user-2', staffIds: '' }],
      ['User_SubmitUserYfbm', { userId: 'user-2', yfbmCode: '' }],
    ] as const) {
      callBaseMock.mockClear();
      const res = await post(action, body);
      expect(res.status, action).toBe(200);
      upstream(action);
    }
  });
});

describe('dot2562 UI caller khóa vai trò khi chưa gán nhân viên', () => {
  it('UserRelationsClient không nạp/lưu vai trò khi OrganizeId rỗng như btn_roles gốc', () => {
    const src = readFileSync(
      'src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx',
      'utf8',
    );
    expect(src).toContain("kind: 'blocked'");
    expect(src).toContain('dot-2562');
  });
});
