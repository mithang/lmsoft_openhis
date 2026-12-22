import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2396 (verify386 X-26/A350): đổi mật khẩu cá nhân
 * User/SubmitPersonalPassword (PersonalInfo.cshtml gốc: tài khoản
 * readonly + newpwd/renewpwd, trim, regex 6-16 ký tự gồm chữ+số,
 * POST {newpwd}). Backend HOSP.API User_SubmitPersonalPassword chỉ
 * Require newpwd không rỗng và đổi mật khẩu của userCode trong
 * envelope — độ phức tạp/khớp phải ép ở BFF, kể cả khi gọi thẳng
 * /api/base bỏ qua UI. callBase được mock: test không chạm upstream,
 * không đổi mật khẩu thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { POST as changePassword } from '@/app/api/doi-mat-khau/route';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { validatePersonalPassword } from '@/lib/personal-password';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

function req(body: unknown, withSession = true): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (withSession) headers.cookie = `${SESSION_COOKIE}=${createSession(operator).id}`;
  return new NextRequest('http://127.0.0.1:3533/api/doi-mat-khau', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers,
  });
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Đặt lại mật khẩu thành công.');
});

describe('dot2396 validatePersonalPassword đúng PersonalInfo.cshtml gốc', () => {
  it('hợp lệ: 6-16 ký tự gồm chữ và số (kể cả ký tự đặc biệt như regex gốc \\S)', () => {
    expect(validatePersonalPassword('abc123', 'abc123')).toBeNull();
    expect(validatePersonalPassword('Abc123!@#', 'Abc123!@#')).toBeNull();
    expect(validatePersonalPassword('a123456789012345', 'a123456789012345')).toBeNull();
    // Gốc $.trim cả hai ô trước khi so/gửi.
    expect(validatePersonalPassword('  abc123  ', 'abc123')).toBeNull();
  });

  it('thiếu/rỗng/không phải chuỗi -> lỗi nhập mật khẩu', () => {
    for (const [a, b] of [
      ['', ''],
      ['   ', '   '],
      ['abc123', ''],
      [null, null],
      [undefined, undefined],
      [123456, 123456],
      [{}, {}],
    ] as const) {
      expect(validatePersonalPassword(a, b)).toContain('Vui lòng nhập mật khẩu');
    }
  });

  it('hai lần nhập không khớp -> lỗi khớp (kiểm trước độ phức tạp như gốc)', () => {
    expect(validatePersonalPassword('abc123', 'abc124')).toContain('không khớp');
    expect(validatePersonalPassword('123', '124')).toContain('không khớp');
  });

  it('yếu: chỉ số, chỉ chữ, ngắn hơn 6, dài hơn 16, chứa khoảng trắng trong', () => {
    for (const pwd of ['123456', 'abcdef', 'ab12', 'a1234567890123456', 'abc 123']) {
      expect(validatePersonalPassword(pwd, pwd), pwd).toContain('chưa đủ phức tạp');
    }
  });
});

describe('dot2396 POST /api/doi-mat-khau', () => {
  it('không session -> 401, không gọi upstream', async () => {
    const res = await changePassword(req({ newpwd: 'abc123', renewpwd: 'abc123' }, false));
    expect(res.status).toBe(401);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('body hỏng/không phải object -> 400, không gọi upstream', async () => {
    for (const body of ['{hong', '[1,2]', '"abc123"', 'null']) {
      const res = await changePassword(req(body));
      expect(res.status, body).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('mật khẩu yếu/không khớp -> 400 rõ lỗi, không gọi upstream, không lộ mật khẩu trong lỗi', async () => {
    const weak = await changePassword(req({ newpwd: '123456', renewpwd: '123456' }));
    expect(weak.status).toBe(400);
    const weakJson = (await weak.json()) as { error?: string };
    expect(weakJson.error).toContain('chưa đủ phức tạp');
    expect(weakJson.error).not.toContain('123456');

    const mismatch = await changePassword(req({ newpwd: 'abc123', renewpwd: 'abc124' }));
    expect(mismatch.status).toBe(400);
    expect(((await mismatch.json()) as { error?: string }).error).toContain('không khớp');
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ -> gọi đúng User_SubmitPersonalPassword {newpwd đã trim}, identity từ session, bỏ field lạ', async () => {
    const res = await changePassword(
      req({
        newpwd: '  abc123  ',
        renewpwd: 'abc123',
        userCode: '999999',
        keyValue: 'user-khac',
        organizeId: 'org-khac',
      }),
    );
    expect(res.status).toBe(200);
    expect(((await res.json()) as { ok?: unknown }).ok).toBe(true);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
      { identity: { userCode: string }; organizeId: string },
      string,
    ];
    expect(action).toBe('User_SubmitPersonalPassword');
    expect(payload).toEqual({ newpwd: 'abc123' });
    expect(ctx.identity.userCode).toBe('000000');
    expect(ctx.organizeId).toBe('org-top');
    expect(kind).toBe('ack');
  });

  it('upstream lỗi -> 502 trung thực, không báo thành công, không lộ mật khẩu', async () => {
    callBaseMock.mockRejectedValue(new Error('Không tìm thấy tài khoản hiện tại'));
    const res = await changePassword(req({ newpwd: 'abc123', renewpwd: 'abc123' }));
    expect(res.status).toBe(502);
    const json = (await res.json()) as { ok?: unknown; error?: string };
    expect(json.ok).toBe(false);
    expect(json.error).not.toContain('abc123');
  });
});

describe('dot2396 /api/base không bypass được độ phức tạp', () => {
  it('POST User_SubmitPersonalPassword mật khẩu yếu qua /api/base -> 400, không gọi upstream', async () => {
    const { id } = createSession(operator);
    const res = await baseBffPost(
      new NextRequest('http://127.0.0.1:3533/api/base', {
        method: 'POST',
        body: JSON.stringify({ action: 'User_SubmitPersonalPassword', newpwd: '123456' }),
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('POST User_SubmitPersonalPassword thiếu newpwd qua /api/base -> 400', async () => {
    const { id } = createSession(operator);
    const res = await baseBffPost(
      new NextRequest('http://127.0.0.1:3533/api/base', {
        method: 'POST',
        body: JSON.stringify({ action: 'User_SubmitPersonalPassword' }),
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});
