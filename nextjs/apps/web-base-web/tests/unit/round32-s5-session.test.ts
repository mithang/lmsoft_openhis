import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as doiMatKhauPost } from '@/app/api/doi-mat-khau/route';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import {
  SESSION_ABSOLUTE_CAP_MS,
  createSession,
  destroySession,
  getSession,
  sessionCookieValue,
} from '@/lib/session';
import { middleware } from '@/middleware';

/**
 * Vòng 32 slice S5 web-base-web, nền V2.2 1724b0198 — residual
 * vòng 30: xoay id phiên sau tự đổi mật khẩu thành công, kèm
 * Cache-Control no-store tường minh cho response xác thực chưa
 * qua withSessionRefresh trong phạm vi slice (middleware 401,
 * guard /api/base 401).
 *
 * Quy trình 6 bước: docs/round32-s5-workflow.md. Upstream giả lập
 * hoàn toàn: không đăng nhập thật, không POST ghi thật, không
 * build Next.
 *
 * Lỗ hổng trước sửa: đổi mật khẩu xong chỉ xóa cờ MustChangePassword
 * tại chỗ trên chính id phiên cũ (updateSessionOperator) — id đã
 * lộ qua log/cache/máy dùng chung trong lúc dùng mật khẩu tạm vẫn
 * sống tiếp theo trượt 30 phút/trần 12 giờ sau khi mật khẩu đã
 * đổi, đúng lúc lẽ ra phải cắt. Response thành công còn qua
 * withSessionRefresh theo cookie cũ nên thường không phát cookie
 * mới nào (throttle 60 giây).
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const mockClearSsoFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/sso-adopt', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/sso-adopt')>();
  return { ...mod, clearSsoMustChangePassword: mockClearSsoFlag };
});

const operator = {
  userId: 'user-r32-s5',
  userCode: 'NV32S5',
  userName: 'Người kiểm vòng 32 S5',
  organizeId: 'org-r32-s5',
  topOrganizeId: 'top-org-r32-s5',
};

function sessionIdOf(res: Response): string | null {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(setCookie);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function postReq(path: string, cookie: string | null, body: unknown) {
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue({
    result: { message: 'Thao tác thành công.', mustChangeEnforced: true },
  });
  mockClearSsoFlag.mockReset();
  mockClearSsoFlag.mockResolvedValue(true);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('vòng 32 S5 — POST /api/doi-mat-khau xoay id phiên', () => {
  it('thành công: id cũ chết ngay, cookie mới đúng người + hết cờ, no-store', async () => {
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    const res = await doiMatKhauPost(
      postReq('/api/doi-mat-khau', `${SESSION_COOKIE}=${oldId}`, {
        newpwd: 'abc123',
        renewpwd: 'abc123',
        userCode: 'NGUOI-KHAC',
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.mustChangePassword).toBe(false);
    // Chỉ đúng {newpwd} lên upstream, tài khoản từ session như cũ.
    expect(mockCallBase.mock.calls[0][0]).toBe('User_SubmitPersonalPassword');
    expect(mockCallBase.mock.calls[0][1]).toEqual({ newpwd: 'abc123' });
    const newId = sessionIdOf(res);
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    const renewed = getSession(newId);
    expect(renewed?.userCode).toBe(operator.userCode);
    expect(operatorMustChangePassword(renewed)).toBe(false);
    destroySession(newId);
  });

  it('phiên thường (không cờ) đổi mật khẩu cũng xoay id', async () => {
    const { id: oldId } = createSession(operator);
    const res = await doiMatKhauPost(
      postReq('/api/doi-mat-khau', `${SESSION_COOKIE}=${oldId}`, {
        newpwd: 'xyz789',
        renewpwd: 'xyz789',
      }),
    );
    expect(res.status).toBe(200);
    const newId = sessionIdOf(res);
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    expect(getSession(newId)?.userCode).toBe(operator.userCode);
    destroySession(newId);
  });

  it('upstream lỗi: 502, không xoay, phiên cũ + cờ giữ nguyên', async () => {
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    mockCallBase.mockRejectedValue(new Error('API gốc không phản hồi'));
    const res = await doiMatKhauPost(
      postReq('/api/doi-mat-khau', `${SESSION_COOKIE}=${oldId}`, {
        newpwd: 'abc123',
        renewpwd: 'abc123',
      }),
    );
    expect(res.status).toBe(502);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(sessionIdOf(res)).toBeNull();
    expect(operatorMustChangePassword(getSession(oldId))).toBe(true);
    destroySession(oldId);
  });

  it('validate hỏng: 400 không upstream, không xoay', async () => {
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    const res = await doiMatKhauPost(
      postReq('/api/doi-mat-khau', `${SESSION_COOKIE}=${oldId}`, {
        newpwd: 'abcdef',
        renewpwd: 'abcdef',
      }),
    );
    expect(res.status).toBe(400);
    expect(mockCallBase).not.toHaveBeenCalled();
    expect(sessionIdOf(res)).toBeNull();
    expect(operatorMustChangePassword(getSession(oldId))).toBe(true);
    destroySession(oldId);
  });

  it('phiên chết trong lúc chờ upstream: mật khẩu đã đổi nhưng fail-closed 401 + xóa cookie, không hồi sinh', async () => {
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    mockCallBase.mockImplementation(async () => {
      destroySession(oldId);
      return { result: { message: 'Thao tác thành công.' } };
    });
    const res = await doiMatKhauPost(
      postReq('/api/doi-mat-khau', `${SESSION_COOKIE}=${oldId}`, {
        newpwd: 'abc123',
        renewpwd: 'abc123',
      }),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.mustChangePassword).toBe(false);
    expect(json.error).toContain('đăng nhập lại');
    expect(getSession(oldId)).toBeNull();
  });
});

describe('vòng 32 S5 — dispatch /api/base tự đổi mật khẩu cũng xoay id', () => {
  it('User_SubmitPersonalPassword thành công qua /api/base: id cũ chết, cookie mới no-store', async () => {
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    const res = await baseBffPost(
      postReq('/api/base', `${SESSION_COOKIE}=${oldId}`, {
        action: 'User_SubmitPersonalPassword',
        newpwd: 'abc123',
        userCode: 'NGUOI-KHAC',
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(mockCallBase.mock.calls[0][1]).toEqual({ newpwd: 'abc123' });
    const newId = sessionIdOf(res);
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    expect(operatorMustChangePassword(getSession(newId))).toBe(false);
    destroySession(newId);
  });

  it('action khác của phiên hạn chế vẫn 403, không xoay, không upstream (hồi quy MustChangePassword)', async () => {
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    const res = await baseBffPost(
      postReq('/api/base', `${SESSION_COOKIE}=${oldId}`, {
        action: 'User_SubmitForm',
        entity: {},
      }),
    );
    expect(res.status).toBe(403);
    expect(mockCallBase).not.toHaveBeenCalled();
    expect(sessionIdOf(res)).toBeNull();
    expect(operatorMustChangePassword(getSession(oldId))).toBe(true);
    destroySession(oldId);
  });
});

describe('vòng 32 S5 — rotateSessionId giữ trần tuyệt đối, fail-closed', () => {
  it('xoay gần trần 12 giờ không gia hạn trần; qua trần phiên mới cũng chết', async () => {
    const { rotateSessionId } = await import('@/lib/session');
    vi.useFakeTimers();
    const t0 = new Date('2026-12-30T00:00:00+07:00').getTime();
    vi.setSystemTime(t0);
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    // Hoạt động đều để phiên sống tới gần trần (trượt idle 30 phút).
    for (let m = 20; m <= 11 * 60 + 40; m += 20) {
      vi.setSystemTime(t0 + m * 60 * 1000);
      expect(getSession(oldId)).not.toBeNull();
    }
    const rotated = rotateSessionId(
      oldId,
      withMustChangePassword(operator, false),
    );
    expect(rotated).not.toBeNull();
    expect(rotated?.id).not.toBe(oldId);
    // Hết hạn bị kẹp tại mốc mint + 12 giờ, không phải lúc xoay + 30 phút.
    expect(rotated?.expiresAt).toBe(t0 + SESSION_ABSOLUTE_CAP_MS);
    expect(getSession(oldId)).toBeNull();
    vi.setSystemTime(t0 + SESSION_ABSOLUTE_CAP_MS + 1000);
    expect(getSession(rotated?.id)).toBeNull();
  });

  it('id lạ/hết hạn/chữ ký sai: null, không hồi sinh; operator trắng danh tính: null, phiên cũ không bị đụng', async () => {
    const { rotateSessionId } = await import('@/lib/session');
    expect(rotateSessionId('khong-ton-tai', operator)).toBeNull();
    expect(rotateSessionId(undefined, operator)).toBeNull();
    expect(getSession('khong-ton-tai')).toBeNull();

    const { id } = createSession(operator);
    expect(
      rotateSessionId(id, { userId: '  ', userCode: '' }),
    ).toBeNull();
    expect(getSession(id)?.userCode).toBe(operator.userCode);
    destroySession(id);
  });

  it('cookie ký HMAC: xoay theo giá trị trình kèm, id mới vẫn signed-only', async () => {
    const { rotateSessionId } = await import('@/lib/session');
    vi.stubEnv('BFF_SESSION_SECRET', 'khoa-kiem-thu-vong-32-du-dai-1234567890');
    const { id: oldId } = createSession(withMustChangePassword(operator, true));
    const presented = sessionCookieValue(oldId);
    expect(presented).not.toBe(oldId);
    const rotated = rotateSessionId(
      presented,
      withMustChangePassword(operator, false),
    );
    expect(rotated).not.toBeNull();
    expect(getSession(presented)).toBeNull();
    // Id trần của phiên mới không trình thẳng được khi đã bật signed-only.
    expect(getSession(rotated?.id)).toBeNull();
    const renewed = getSession(sessionCookieValue(rotated?.id ?? ''));
    expect(renewed?.userCode).toBe(operator.userCode);
    expect(operatorMustChangePassword(renewed)).toBe(false);
    destroySession(sessionCookieValue(rotated?.id ?? ''));
  });
});

describe('vòng 32 S5 — response xác thực chưa qua withSessionRefresh kèm no-store', () => {
  it('middleware API không cookie: 401 + no-store', async () => {
    const res = middleware(
      new NextRequest('http://127.0.0.1:3538/api/menu'),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('guard /api/base không phiên: 401 + no-store ở cả GET lẫn POST, POST không parse body', async () => {
    const getRes = await baseBffGet(
      new NextRequest('http://127.0.0.1:3538/api/base?action=User_GetGridJson'),
    );
    expect(getRes.status).toBe(401);
    expect(getRes.headers.get('cache-control')).toBe('no-store');

    const postRes = await baseBffPost(
      postReq('/api/base', null, { action: 'User_SubmitForm' }),
    );
    expect(postRes.status).toBe(401);
    expect(postRes.headers.get('cache-control')).toBe('no-store');
    expect(mockCallBase).not.toHaveBeenCalled();
  });
});
