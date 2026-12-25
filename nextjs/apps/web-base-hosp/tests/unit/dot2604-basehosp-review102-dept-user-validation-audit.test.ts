import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2604 review102 slice2: 3 action ghi cuối chưa validator
 * fail-closed sau họ DeleteForm dot-2601 — Department_
 * UpdateYbUpload + User_Disabled/EnabledAccount.
 * Gốc .NET Web: DepartmentController.UpdateYbUpload(int uploadYB,
 * string id); UserController.Disabled/EnabledAccount(string
 * keyValue) + antiforgery, UI Index chỉ gửi {keyValue: Id} sau
 * confirm (btn_enabled còn chặn zt tắt ở UI).
 * HOSP.API: Department PInt(uploadYB) ?? 0 + Key(id,keyValue) +
 * Require(id) rồi UpdateYbUpload — vắng uploadYB ghi lặng 0
 * (hạ cờ BHYT), uploadYB nguyên bất kỳ (2/-1) lưu nguyên vào
 * Sys_Department.UploadYB; User Key(r)=P(keyValue,id) + Require +
 * tồn tại logon + chặn tự vô hiệu (Disabled) — nhưng P lấy alias
 * đầu không trắng, mảng join csv, bool/object ép chuỗi, alias
 * lệch/rỗng cạnh giá trị thật bị chọn lặng, entity/audit/
 * identity/scope/list thừa lọt qua BFF.
 * UI Next: khoa/phòng rowAction {id, uploadYB:'0'|'1'} (prompt
 * allowedValues), người dùng rowAction {keyValue}. callBase mock:
 * không upstream thật, không login/ghi DB.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import {
  DEPT_USER_ACTIONS,
  validateDeptUserWrite,
} from '../../src/lib/department-user-submit';

const appRoot = process.cwd();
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

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2604 Department/User validation-audit', () => {
  it('khóa đúng 3 action còn lại sau DeleteForm dot-2601', () => {
    expect([...DEPT_USER_ACTIONS].sort()).toEqual(
      [
        'Department_UpdateYbUpload',
        'User_DisabledAccount',
        'User_EnabledAccount',
      ].sort(),
    );
  });

  it('payload UI hợp lệ qua nguyên dạng', () => {
    const dept: Record<string, unknown> = { id: 'dept-1', uploadYB: '1' };
    expect(validateDeptUserWrite('Department_UpdateYbUpload', dept)).toBeNull();
    expect(dept).toEqual({ id: 'dept-1', uploadYB: '1' });

    const dept0: Record<string, unknown> = { id: 'dept-1', uploadYB: '0' };
    expect(
      validateDeptUserWrite('Department_UpdateYbUpload', dept0),
    ).toBeNull();
    expect(dept0).toEqual({ id: 'dept-1', uploadYB: '0' });

    const user: Record<string, unknown> = { keyValue: 'user-9' };
    expect(validateDeptUserWrite('User_DisabledAccount', user)).toBeNull();
    expect(user).toEqual({ keyValue: 'user-9' });
  });

  it('alias gốc khớp nhau gộp canonical (keyValue khoa, id người dùng, uploadYB số)', () => {
    const dept: Record<string, unknown> = {
      keyValue: 'dept-1',
      id: 'dept-1',
      UploadYB: 1,
      uploadyb: '1',
    };
    expect(validateDeptUserWrite('Department_UpdateYbUpload', dept)).toBeNull();
    expect(dept).toEqual({ id: 'dept-1', uploadYB: '1' });

    const user: Record<string, unknown> = { id: 'user-9', KEYVALUE: 'user-9' };
    expect(validateDeptUserWrite('User_EnabledAccount', user)).toBeNull();
    expect(user).toEqual({ keyValue: 'user-9' });
  });

  it('cắt audit/identity/scope/list/top-level thừa', async () => {
    const res = await post('Department_UpdateYbUpload', {
      id: 'dept-1',
      uploadYB: '1',
      scopeOrganizeId: 'org-khac',
      OrganizeId: 'org-khac',
      CreatorCode: 'gia-mao',
      UploadYB2: '0',
      zt: '0',
      page: 9,
      entityList: [{ Id: 'dept-2' }],
      entity: {
        Id: 'dept-1',
        Name: 'Tên giả',
        CreatorCode: 'gia-mao',
        OrganizeId: 'org-khac',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      id: 'dept-1',
      uploadYB: '1',
      entity: { Id: 'dept-1' },
    });
  });

  it('User: cắt Locked/zt/Account/mật khẩu lạc, chỉ giữ keyValue', async () => {
    const res = await post('User_DisabledAccount', {
      keyValue: 'user-9',
      Locked: false,
      zt: '1',
      Account: 'gia-mao',
      UserPassword: 'khong-duoc-echo',
      scopeOrganizeId: 'org-khac',
      entity: { Id: 'user-9', Account: 'gia-mao', Locked: false },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'user-9',
      entity: { Id: 'user-9' },
    });
  });

  it.each([
    // Vắng uploadYB: API ?? 0 ghi lặng hạ cờ BHYT.
    ['Department_UpdateYbUpload', { id: 'dept-1' }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: '' }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: null }],
    // Ngoài miền 0/1 của UI gốc (UploadYB 1=đã tải, 0=chưa).
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: '2' }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: -1 }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: 1.5 }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: true }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: [1] }],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: '01' }],
    // Alias uploadYB trùng khác hoa/thường lệch nhau.
    [
      'Department_UpdateYbUpload',
      { id: 'dept-1', uploadYB: '1', UploadYB: '0' },
    ],
    // Khóa khoa vắng/sai dạng/lệch alias/entity PK.
    ['Department_UpdateYbUpload', { uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: '  ', uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: '', keyValue: 'dept-1', uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: 'dept-1', keyValue: 'dept-2', uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: ['dept-1'], uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: 123, uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: 'dept 1', uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: 'dept-1,dept-2', uploadYB: '1' }],
    ['Department_UpdateYbUpload', { id: 'x'.repeat(257), uploadYB: '1' }],
    [
      'Department_UpdateYbUpload',
      { id: 'dept-1', uploadYB: '1', entity: { Id: 'dept-2' } },
    ],
    ['Department_UpdateYbUpload', { id: 'dept-1', uploadYB: '1', entity: 'dept-1' }],
    // User khóa/mở: vắng/sai dạng/lệch alias không ghi lặng.
    ['User_DisabledAccount', {}],
    ['User_DisabledAccount', { keyValue: '   ' }],
    ['User_DisabledAccount', { entityList: [{ Id: 'user-9' }] }],
    ['User_DisabledAccount', { keyValue: '', id: 'user-9' }],
    ['User_DisabledAccount', { keyValue: 'user-9', id: 'user-10' }],
    ['User_DisabledAccount', { KEYVALUE: 'user-10', keyValue: 'user-9' }],
    ['User_EnabledAccount', { keyValue: ['user-9', 'user-10'] }],
    ['User_EnabledAccount', { keyValue: true }],
    ['User_EnabledAccount', { keyValue: 123 }],
    ['User_EnabledAccount', { keyValue: { Id: 'user-9' } }],
    ['User_EnabledAccount', { keyValue: 'user-9,user-10' }],
    ['User_EnabledAccount', { keyValue: 'x'.repeat(257) }],
    ['User_DisabledAccount', { keyValue: 'user-9', entity: { Id: 'user-10' } }],
    ['User_DisabledAccount', { keyValue: 'user-9', entity: ['user-9'] }],
  ])('vắng/sai/lệch bị chặn 400, không ghi lặng: %s %j', async (action, body) => {
    const res = await post(action, body);
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi không echo khóa/mật khẩu', async () => {
    const res = await post('User_DisabledAccount', {
      keyValue: 'user-bi-mat-9',
      id: 'user-khac-10',
      UserPassword: 'khong-duoc-echo',
    });
    expect(res.status).toBe(400);
    const text = await res.text();
    expect(text).not.toContain('user-bi-mat-9');
    expect(text).not.toContain('khong-duoc-echo');
  });

  it('dispatch khóa 3 action trong base-bff', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain('validateDeptUserWrite');
    for (const action of DEPT_USER_ACTIONS) {
      expect(bff).toContain(`'${action}'`);
    }
  });
});
