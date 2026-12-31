import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { checkSameOrigin } from '@/lib/csrf';
import {
  MUST_CHANGE_PASSWORD_KIND,
  mustChangeForbidden,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
} from '@/lib/session';
import { clearFlagCookieHeader } from '@/lib/sso-home';

/**
 * Vòng 45 S2 web-base-web, nền V2.2 abefaa2eb — review
 * session/BFF/auth: trượt expiry + trần tuyệt đối, cờ cookie,
 * CSRF same-site, đích ?next= không open-redirect, cổng buộc
 * đổi mật khẩu, fail-closed khi thiếu secret ở production.
 *
 * Hai defect thật tìm thấy:
 * 1. Đăng nhập trực tiếp (api/auth/login): schema chỉ
 *    username min(1) không trim. LoginForm chặn trống sau
 *    trim nhưng gửi nguyên văn, nên tên đăng nhập kèm khoảng
 *    trắng bao (dán/autofill, vd " NV45 ") bị BFF chuyển
 *    thẳng lên CheckPwd tra nguyên văn rồi báo sai thông tin
 *    đăng nhập dù tài khoản/mật khẩu đúng; tên toàn khoảng
 *    trắng lọt min(1) thành một lần thử upstream thay vì
 *    400 tại BFF. Sửa: username trim ở schema trước min(1)
 *    (mẫu web-base-hosp dot-2475, web-cis/web-sett/web-mrqc);
 *    mật khẩu không trim vì khoảng trắng có thể là mật khẩu
 *    thật.
 * 2. Xóa cookie flag khi về trang chủ SSO (lib/sso-home):
 *    clearFlagCookieHeader chỉ gắn Secure ở production,
 *    trong khi cookie phiên từ vòng 43 S5 gắn Secure cả khi
 *    địa chỉ công khai là https mà NODE_ENV không phải
 *    production. Cùng một response return-sso-home, header
 *    xóa cookie phiên có Secure còn header xóa flag thì
 *    không — không khớp cookie flag đã cấp qua https. Sửa:
 *    dùng chung sessionCookieSecureAttr với cookie phiên;
 *    http nội bộ/demo vẫn không ép Secure.
 */

const mockCheckPwd = vi.hoisted(() => vi.fn());
const mockResolveFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return {
    ...mod,
    checkPwd: mockCheckPwd,
    resolveMustChangePasswordFlag: mockResolveFlag,
  };
});

const operator = {
  userId: 'id-r45',
  userCode: 'NV45',
  userName: 'Người kiểm vòng 45',
  topOrganizeId: 'org-r45',
};

function loginReq(body: unknown) {
  return new NextRequest('http://127.0.0.1:3538/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: '127.0.0.1:3538' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
  mockCheckPwd.mockReset();
  mockResolveFlag.mockReset();
  mockResolveFlag.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('vòng 45 S2 — đăng nhập cắt khoảng trắng bao của tên đăng nhập', () => {
  it('tên kèm khoảng trắng bao: CheckPwd nhận tên đã cắt, mật khẩu giữ nguyên, cookie đủ cờ', async () => {
    mockCheckPwd.mockResolvedValue({
      id: ' id-r45 ',
      account: ' NV45 ',
      topOrganizeId: ' org-r45 ',
      mustChangePassword: false,
    });
    const res = await loginPost(
      loginReq({ username: '  NV45  ', password: ' mat khau ' }),
    );
    expect(mockCheckPwd).toHaveBeenCalledTimes(1);
    expect(mockCheckPwd).toHaveBeenCalledWith('NV45', ' mat khau ');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=`);
    expect(setCookie).toContain('; HttpOnly');
    expect(setCookie).toContain('; SameSite=Lax');
    expect(setCookie).toContain('; Path=/');
    const id = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(setCookie)?.[1];
    expect(id).toBeTruthy();
    try {
      expect(getSession(id)?.userCode).toBe('NV45');
    } finally {
      destroySession(id);
    }
  });

  it('tên toàn khoảng trắng: 400 tại BFF, không gọi CheckPwd, không Set-Cookie', async () => {
    const res = await loginPost(
      loginReq({ username: '   ', password: 'mat-khau' }),
    );
    expect(res.status).toBe(400);
    expect(mockCheckPwd).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('mật khẩu trống vẫn 400 và không gọi CheckPwd (guard)', async () => {
    const res = await loginPost(loginReq({ username: 'NV45', password: '' }));
    expect(res.status).toBe(400);
    expect(mockCheckPwd).not.toHaveBeenCalled();
  });
});

describe('vòng 45 S2 — xóa cookie flag Secure khớp cookie phiên', () => {
  it('https công khai mà NODE_ENV không phải production: xóa flag và xóa phiên đều Secure', () => {
    vi.stubEnv('NODE_ENV', 'staging');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://base-web.benh-vien.example');
    const flag = clearFlagCookieHeader('BASE.BASE_LoginFromFlag');
    expect(flag).toContain('BASE.BASE_LoginFromFlag=;');
    expect(flag).toContain('; HttpOnly');
    expect(flag).toContain('; SameSite=Lax');
    expect(flag).toContain('; Path=/');
    expect(flag).toContain('Max-Age=0');
    expect(flag).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');
  });

  it('production luôn Secure; http nội bộ không ép Secure (guard)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
    expect(clearFlagCookieHeader('X_LoginFlag')).toContain('; Secure');
    vi.stubEnv('NODE_ENV', 'development');
    expect(clearFlagCookieHeader('X_LoginFlag')).not.toContain('Secure');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
  });
});

describe('vòng 45 S2 — khóa hợp đồng session/CSRF/next/must-change/secret (guard)', () => {
  it('trượt idle giữ phiên khi hoạt động nhưng trần tuyệt đối 12 giờ vẫn cắt', () => {
    vi.useFakeTimers();
    const t0 = Date.now();
    vi.setSystemTime(t0);
    const { id } = createSession(operator as never);
    try {
      for (let minute = 29; minute < 720; minute += 29) {
        vi.setSystemTime(t0 + minute * 60_000);
        expect(getSession(id), `phút ${minute}`).not.toBeNull();
      }
      // Hoạt động sát trần vẫn sống, qua trần thì hết hạn dù
      // vừa hoạt động trước đó dưới 30 phút.
      vi.setSystemTime(t0 + 719 * 60_000);
      expect(getSession(id)).not.toBeNull();
      vi.setSystemTime(t0 + 721 * 60_000);
      expect(getSession(id)).toBeNull();
    } finally {
      destroySession(id);
    }
  });

  it('CSRF: Origin same-site khác cổng và thiếu Origin bị chặn, cùng cổng qua', () => {
    const base = { host: '127.0.0.1:3538' };
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          origin: 'http://127.0.0.1:9999',
          'sec-fetch-site': 'same-site',
        }),
      ).ok,
    ).toBe(false);
    expect(checkSameOrigin(new Headers(base)).ok).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          origin: 'http://127.0.0.1:3538',
          'sec-fetch-site': 'same-origin',
        }),
      ).ok,
    ).toBe(true);
  });

  it('đích ?next= lạ không open-redirect, đích nội bộ hợp lệ giữ nguyên', () => {
    for (const next of [
      '//host-la.example/co-so',
      'https://host-la.example/co-so',
      '/\\host-la.example',
      '/api/auth/return-sso-home',
      '/login?next=/co-so',
      '/co-so/../api/auth/logout',
    ]) {
      expect(resolveSafeNextPath(next), next).toBe('/');
    }
    expect(resolveSafeNextPath('/co-so?kw=1')).toBe('/co-so?kw=1');
  });

  it('cổng buộc đổi mật khẩu: phiên hạn chế 403 đúng kind, phiên thường qua', async () => {
    const req = { cookies: { get: () => undefined } };
    const blocked = mustChangeForbidden(
      req,
      withMustChangePassword(operator as never, true),
    );
    expect(blocked?.status).toBe(403);
    expect(blocked?.headers.get('cache-control')).toBe('no-store');
    expect((await blocked?.json())?.kind).toBe(MUST_CHANGE_PASSWORD_KIND);
    expect(
      mustChangeForbidden(
        req,
        withMustChangePassword(operator as never, false),
      ),
    ).toBeNull();
  });

  it('production secret ngắn/thiếu: fail-closed, không mint, không nhận id trần, không lộ secret', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'secret-ngan-r45');
    const error = productionSessionSecretError();
    expect(error).toContain('BFF_SESSION_SECRET');
    expect(error).not.toContain('secret-ngan-r45');
    expect(() => createSession(operator as never)).toThrow(
      /BFF_SESSION_SECRET/,
    );
    expect(
      getSession('00000000-0000-4000-8000-000000000045'),
    ).toBeNull();
  });
});
