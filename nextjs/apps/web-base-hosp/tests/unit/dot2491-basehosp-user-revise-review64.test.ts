import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2491 review vòng 64 slice 3 (User A346 RevisePassword +
 * A348 Selector residual; A351 SubmitRevisePassword BLOCKED):
 * RevisePassword.cshtml gốc modal "Đặt lại mật khẩu" (Index
 * btn_revisepassword): Tài khoản readonly từ query account,
 * *Mật khẩu placeholder "Vui lòng nhập mật khẩu mới", mắt hiện/
 * ẩn, submit /User/SubmitRevisePassword {userPassword,keyValue}
 * (regex phức tạp bị comment ở gốc). Backend HOSP.API
 * User_SubmitRevisePassword Blocked vì token dịch vụ không kiểm
 * được quyền quản trị của người gọi — Next KHÔNG mở ghi này.
 * Selector.cshtml gốc: single=true mà số nút tích != 1 ->
 * modalAlert "Chọn tối đa một bản ghi"; callbackType=json trả
 * mảng object nút, còn lại trả String(getCheckedValues()) csv
 * UserId. Defect: BFF chỉ chặn Revise bằng allowlist chung
 * (không kind/lý do tường minh), User_SubmitForm sửa vẫn chuyển
 * logOnEntity.UserPassword + field mật khẩu lạc (entity/cấp cao
 * nhất/alias trùng) lên upstream dù API bỏ qua (echo/lộ mật
 * khẩu, đường vòng đặt lại hộ), logOn tạo mới giữ Locked/zt/
 * LogOnCount client khai; parser Selector UI lỏng hơn typed
 * schema dot-2484 (checkstate 2, nút người dùng hasChildren/
 * value rỗng, nút khoa checkstate 1/Code lọt), summary trùng
 * cùng người dùng nhiều khoa, chưa có single/callback gốc,
 * typed rows passthrough field password/secretkey/accesskey.
 * callBase mock: không upstream/DB/login thật, không echo mật
 * khẩu trong lỗi.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  checkedUsersSummary,
  selectorNodeKey,
  selectorSubmitPayload,
  userSelectorTreeFromData,
} from '@/app/to-chuc/nguoi-dung/UserSelectorTree';
import { baseRowsSchemaForAction } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(query: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

const SECRET = 'MatKhauBiMat9';

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot-2491 A346/A351 RevisePassword (dot-2764 mở gate admin)', () => {
  it('admin gốc POST đúng hoa-thường -> qua gate tới upstream; lệch hoa-thường/GET -> 403, không echo mật khẩu', async () => {
    const res = await post('User_SubmitRevisePassword', {
      keyValue: 'user-9',
      userPassword: SECRET,
    });
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain(SECRET);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    callBaseMock.mockClear();
    const resLower = await post('user_submitrevisepassword', {
      keyValue: 'user-9',
      userPassword: SECRET,
    });
    expect(resLower.status).toBe(403);
    const text = await resLower.text();
    expect(text).not.toContain(SECRET);
    expect(JSON.parse(text).kind).toBe('FORBIDDEN_ADMIN_ONLY');
    const resGet = await get(
      `action=User_SubmitRevisePassword&keyValue=user-9&userPassword=${SECRET}`,
    );
    expect(resGet.status).toBe(403);
    expect(await resGet.text()).not.toContain(SECRET);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa User_SubmitForm kèm mật khẩu (logOn/entity/cấp cao nhất) -> 400, không upstream/echo', async () => {
    for (const body of [
      { keyValue: 'user-9', entity: { Account: 'nv01' }, logOnEntity: { UserPassword: SECRET } },
      { keyValue: 'user-9', entity: { Account: 'nv01', UserPassword: SECRET } },
      { keyValue: 'user-9', entity: { Account: 'nv01' }, userPassword: SECRET },
      { keyValue: 'user-9', entity: { Account: 'nv01' }, newpwd: SECRET },
      {
        keyValue: 'user-9',
        entity: { Account: 'nv01' },
        userLogOnEntity: { UserPassword: SECRET },
      },
    ]) {
      const res = await post('User_SubmitForm', body);
      expect(res.status, JSON.stringify(Object.keys(body))).toBe(400);
      const text = await res.text();
      expect(text).not.toContain(SECRET);
      expect(text).toContain('không đổi mật khẩu');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới: chỉ giữ logOnEntity.UserPassword hiệu lực, bỏ Locked/zt/LogOnCount + alias trùng rỗng', async () => {
    const res = await post('User_SubmitForm', {
      entity: { Account: 'nv01', UserPassword: '' },
      userPassword: '',
      logOnEntity: {
        UserPassword: SECRET,
        Locked: true,
        zt: '0',
        LogOnCount: 99,
        UserSecretkey: 'client-khai',
      },
      userLogOnEntity: {},
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.logOnEntity).toEqual({ UserPassword: SECRET });
    expect(payload).not.toHaveProperty('userLogOnEntity');
    expect(payload).not.toHaveProperty('userPassword');
    expect(payload.entity).toEqual({ Account: 'nv01' });
  });

  it('tạo mới alias trùng có mật khẩu / field mật khẩu lạc -> 400 không echo', async () => {
    for (const body of [
      {
        entity: { Account: 'nv01' },
        logOnEntity: { UserPassword: SECRET },
        userLogOnEntity: { UserPassword: SECRET },
      },
      { entity: { Account: 'nv01', UserPassword: SECRET }, logOnEntity: { UserPassword: SECRET } },
      { entity: { Account: 'nv01' }, userPassword: SECRET, logOnEntity: { UserPassword: SECRET } },
    ]) {
      const res = await post('User_SubmitForm', body);
      expect(res.status).toBe(400);
      expect(await res.text()).not.toContain(SECRET);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

const ORG = {
  id: 'org-1', text: 'Bệnh viện', value: 'BV01', parentId: null,
  isexpand: true, complete: true, showcheck: false, checkstate: 0,
  hasChildren: true, img: null, Ex1: null, Code: null, Ex3: null,
};
const DEPT = { ...ORG, id: 'dept-1', text: 'Khoa Nội', value: 'KN', parentId: 'org-1' };
const DEPT2 = { ...ORG, id: 'dept-2', text: 'Khoa Ngoại', value: 'KNg', parentId: 'org-1' };
const USER = {
  id: 'staff-1', text: 'Nguyễn Văn A', value: 'user-9', parentId: 'dept-1',
  isexpand: true, complete: true, showcheck: true, checkstate: 1,
  hasChildren: false, img: null, Ex1: null, Code: 'NV01', Ex3: 'org-1',
};
const USER_DUP = { ...USER, parentId: 'dept-2' };
const USER2 = {
  ...USER, id: 'staff-2', text: 'Trần Thị B', value: 'user-10',
  checkstate: 0, Code: 'NV02',
};

describe('dot-2491 A348 Selector residual single/callback + parser', () => {
  it('parser khớp typed spec Node: checkstate 0/1, nút người dùng/khoa, field bí mật bị chặn', () => {
    expect(userSelectorTreeFromData([ORG, DEPT, USER])).toHaveLength(3);
    for (const bad of [
      [{ ...USER, checkstate: 2 }],
      [{ ...USER, hasChildren: true }],
      [{ ...USER, value: '  ' }],
      [{ ...USER, Ex3: null }],
      [{ ...USER, parentId: null }],
      [{ ...DEPT, checkstate: 1 }],
      [{ ...DEPT, Code: 'KN' }],
      [{ ...DEPT, Ex3: 'org-1' }],
      [{ ...USER, complete: false }],
      [{ ...USER, img: 'x.png' }],
      [{ ...USER, userPassword: SECRET }],
      [{ ...USER, UserSecretkey: 'x' }],
      [{ ...ORG, accesskey: 'x' }],
    ]) {
      expect(() => userSelectorTreeFromData(bad)).toThrow();
    }
  });

  it('typed rows không passthrough password/secretkey/accesskey', () => {
    const schema = baseRowsSchemaForAction('User_GetSysUserSelectorTree');
    expect(schema.safeParse([ORG, DEPT, USER]).success).toBe(true);
    for (const bad of [
      [{ ...USER, userPassword: SECRET }],
      [{ ...USER, UserSecretkey: 'x' }],
      [{ ...ORG, AccessKey: 'x' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('summary bỏ trùng cùng người dùng/cơ sở; single/callback đúng Selector gốc', () => {
    const nodes = userSelectorTreeFromData([ORG, DEPT, DEPT2, USER, USER_DUP, USER2]);
    const checked = new Set(
      nodes.filter((n) => n.showcheck).map(selectorNodeKey),
    );
    expect(checkedUsersSummary(nodes, checked)).toEqual([
      { name: 'Nguyễn Văn A', code: 'NV01', userId: 'user-9', orgId: 'org-1' },
      { name: 'Trần Thị B', code: 'NV02', userId: 'user-10', orgId: 'org-1' },
    ]);
    // single gốc: != 1 (kể cả 0) -> đúng alert gốc.
    expect(selectorSubmitPayload(nodes, checked, { single: true })).toEqual({
      ok: false,
      error: 'Chọn tối đa một bản ghi',
    });
    expect(selectorSubmitPayload(nodes, new Set(), { single: true })).toEqual({
      ok: false,
      error: 'Chọn tối đa một bản ghi',
    });
    const one = new Set([selectorNodeKey(nodes[3])]);
    expect(selectorSubmitPayload(nodes, one, { single: true })).toEqual({
      ok: true,
      value: 'user-9',
    });
    expect(selectorSubmitPayload(nodes, checked, {})).toEqual({
      ok: true,
      value: 'user-9,user-10',
    });
    expect(selectorSubmitPayload(nodes, one, { callbackType: 'json' })).toEqual({
      ok: true,
      value: [{ name: 'Nguyễn Văn A', code: 'NV01', userId: 'user-9', orgId: 'org-1' }],
    });
    expect(selectorSubmitPayload(nodes, new Set(), {})).toEqual({ ok: true, value: '' });
  });

  it('nhãn UI single/xác nhận + Revise ngoài allowlist generic (gate riêng dot-2764)', () => {
    const tree = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx'),
      'utf8',
    );
    expect(tree).toContain('Chỉ chọn một người dùng');
    expect(tree).toContain('Xác nhận lựa chọn');
    const actions = readFileSync(join(process.cwd(), 'src/lib/base-actions.ts'), 'utf8');
    expect(actions).toContain('User_SubmitRevisePassword');
    expect(actions).not.toContain("'User_SubmitRevisePassword':");
  });
});
