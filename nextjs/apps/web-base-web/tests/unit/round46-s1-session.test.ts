import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as ssoAdoptGet } from '@/app/api/auth/sso-adopt/route';
import { CURRENT_PATH_HEADER, SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { checkSameOrigin } from '@/lib/csrf';
import { middleware } from '@/middleware';
import {
  MUST_CHANGE_PASSWORD_KIND,
  mustChangeForbidden,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { loginOrSsoAdoptTarget } from '@/lib/require-operator';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';

/**
 * Vòng 46 S1 web-base-web, nền V2.2 f476ca0c6 — review
 * session/auth/CSRF/middleware/BFF: phiên trượt 30 phút,
 * đăng xuất, CSRF same-site, đích ?next= không open-redirect,
 * cổng buộc đổi mật khẩu, cờ cookie.
 *
 * Khuyết thật tìm thấy: cookie phiên BFF còn trong trình
 * duyệt nhưng record phía máy chủ đã chết (hết trượt 30 phút,
 * chạm trần tuyệt đối 12 giờ, hoặc tiến trình BFF khởi động
 * lại mất store in-memory) thì middleware chỉ thấy cookie nên
 * cho qua, requireOperator đá thẳng về /login — dù cookie SSO
 * còn sống, trong khi cùng tình huống cookie BFF vắng mặt
 * middleware đã tự nhận phiên SSO qua sso-adopt. Người dùng
 * đang đăng nhập chung bị bắt đăng nhập lại và mất deep link
 * chỉ vì cookie chết chưa hết Max-Age.
 *
 * Sửa: middleware ghi đè header đường trang hiện tại cho
 * điều hướng trang có cookie phiên; requireOperator (và
 * trang đổi mật khẩu) khi lớp 2 thấy phiên chết mà cookie
 * SSO còn đó và là điều hướng thật thì chuyển sang sso-adopt
 * đúng deep link (đích qua resolveSafeNextPath); adopt không
 * nhận được phiên SSO thì xóa luôn cookie BFF chết trong
 * response về /login để không vòng lặp và không mang cookie
 * chết theo biểu mẫu đăng nhập. Điều hướng phía client/
 * prefetch (Sec-Fetch-Dest rỗng) giữ nguyên về /login.
 */

const mockResolveFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return { ...mod, resolveMustChangePasswordFlag: mockResolveFlag };
});

const mockValidateSsoToken = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/sso-adopt', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/sso-adopt')>();
  return { ...mod, validateSsoToken: mockValidateSsoToken };
});

const operator = {
  userId: 'user-r46',
  userCode: 'NV46',
  userName: 'Người kiểm vòng 46',
  topOrganizeId: 'org-r46',
};

const documentHeaders = new Headers({
  'sec-fetch-dest': 'document',
  'sec-fetch-mode': 'navigate',
  'sec-fetch-site': 'same-origin',
});

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
  mockResolveFlag.mockReset();
  mockResolveFlag.mockResolvedValue(undefined);
  mockValidateSsoToken.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('vòng 46 S1 — cookie BFF chết còn đó, SSO còn sống thì nhận lại phiên', () => {
  it('điều hướng thật: sang sso-adopt đúng deep link, đích lạ bị chốt về /', () => {
    expect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: true,
        hasSsoCookie: true,
        requestHeaders: documentHeaders,
        currentPath: '/co-so?kw=1',
      }),
    ).toBe('/api/auth/sso-adopt?next=%2Fco-so%3Fkw%3D1');
    for (const currentPath of [
      '//host-la.example/co-so',
      'https://host-la.example/co-so',
      '/api/auth/return-sso-home',
      '/login?next=/co-so',
      null,
      undefined,
    ]) {
      expect(
        loginOrSsoAdoptTarget({
          hasSessionCookie: true,
          hasSsoCookie: true,
          requestHeaders: documentHeaders,
          currentPath,
        }),
        String(currentPath),
      ).toBe('/api/auth/sso-adopt?next=%2F');
    }
  });

  it('thiếu cookie SSO, thiếu cookie BFF, hoặc điều hướng phụ: về /login như cũ', () => {
    const base = {
      hasSessionCookie: true,
      hasSsoCookie: true,
      requestHeaders: documentHeaders,
      currentPath: '/co-so',
    };
    expect(loginOrSsoAdoptTarget({ ...base, hasSsoCookie: false })).toBe(
      '/login',
    );
    // Cookie BFF vắng mặt là nhánh middleware tự nhận phiên,
    // lớp 2 không tự chuyển adopt thêm lần nữa.
    expect(loginOrSsoAdoptTarget({ ...base, hasSessionCookie: false })).toBe(
      '/login',
    );
    // Prefetch/điều hướng phía client: không mint phiên trên
    // response phụ, giữ nguyên biểu mẫu đăng nhập như cũ.
    expect(
      loginOrSsoAdoptTarget({
        ...base,
        requestHeaders: new Headers({
          'sec-fetch-dest': 'empty',
          'sec-fetch-mode': 'cors',
        }),
      }),
    ).toBe('/login');
    expect(
      loginOrSsoAdoptTarget({
        ...base,
        requestHeaders: new Headers({
          'sec-fetch-dest': 'img',
          'sec-fetch-mode': 'no-cors',
        }),
      }),
    ).toBe('/login');
  });

  it('middleware ghi đè header đường trang cho trang có cookie, không tin client tự khai', () => {
    const res = middleware(
      new NextRequest('http://127.0.0.1:3538/co-so?kw=1', {
        headers: {
          cookie: `${SESSION_COOKIE}=cookie-con-do`,
          [CURRENT_PATH_HEADER]: '//host-la.example',
          'sec-fetch-dest': 'document',
          'sec-fetch-mode': 'navigate',
        },
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expect(
      res.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`),
    ).toBe('/co-so?kw=1');
  });

  it('adopt không nhận được SSO: xóa cookie BFF chết, về /login kèm đích', async () => {
    mockValidateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGet(
      new NextRequest('http://127.0.0.1:3538/api/auth/sso-adopt?next=%2Fco-so', {
        headers: {
          cookie: `${SESSION_COOKIE}=cookie-da-chet; ${SSO_COOKIE}=tok-r46-chet`,
        },
      }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login?next=%2Fco-so');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    expect(setCookie).toContain('; HttpOnly');
    expect(setCookie).toContain('; SameSite=Lax');
    expect(setCookie).toContain('; Path=/');
    expect(setCookie).toContain('Max-Age=0');
  });

  it('adopt không có cookie BFF trình kèm: về /login, không Set-Cookie thừa (guard)', async () => {
    mockValidateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGet(
      new NextRequest('http://127.0.0.1:3538/api/auth/sso-adopt?next=%2Fco-so', {
        headers: { cookie: `${SSO_COOKIE}=tok-r46-chet-2` },
      }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login?next=%2Fco-so');
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('vòng 46 S1 — khóa hợp đồng session/CSRF/next/must-change còn lại (guard)', () => {
  it('phiên trượt 30 phút theo hoạt động, im lặng quá 30 phút thì chết', () => {
    vi.useFakeTimers();
    const t0 = Date.now();
    vi.setSystemTime(t0);
    const { id } = createSession(operator as never);
    try {
      vi.setSystemTime(t0 + 29 * 60_000);
      expect(getSession(id)).not.toBeNull();
      vi.setSystemTime(t0 + 58 * 60_000);
      expect(getSession(id)).not.toBeNull();
      vi.setSystemTime(t0 + 89 * 60_000);
      expect(getSession(id)).toBeNull();
    } finally {
      destroySession(id);
    }
  });

  it('đăng xuất hủy phiên phía máy chủ và xóa cookie đủ cờ', async () => {
    const { id } = createSession(operator as never);
    const res = await logoutPost(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', {
        method: 'POST',
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(getSession(id)).toBeNull();
  });

  it('cờ cookie phiên: HttpOnly/SameSite=Lax/Path=/, Secure theo môi trường', () => {
    const { id, expiresAt } = createSession(operator as never);
    try {
      const header = sessionCookieHeader(id, expiresAt);
      expect(header).toContain(`${SESSION_COOKIE}=`);
      expect(header).toContain('; HttpOnly');
      expect(header).toContain('; SameSite=Lax');
      expect(header).toContain('; Path=/');
      expect(header).not.toContain('Secure');
      vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://base-web.benh-vien.example');
      expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');
      expect(clearSessionCookieHeader()).toContain('; Secure');
    } finally {
      destroySession(id);
    }
  });

  it('CSRF same-site khác cổng bị chặn, cùng cổng qua', () => {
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

  it('đích ?next= lạ không open-redirect, cổng buộc đổi mật khẩu chặn 403', async () => {
    for (const next of [
      '//host-la.example',
      'https://host-la.example',
      '/\\host-la.example',
      '/api/auth/logout',
    ]) {
      expect(resolveSafeNextPath(next), next).toBe('/');
    }
    const req = { cookies: { get: () => undefined } };
    const blocked = mustChangeForbidden(
      req,
      withMustChangePassword(operator as never, true),
    );
    expect(blocked?.status).toBe(403);
    expect((await blocked?.json())?.kind).toBe(MUST_CHANGE_PASSWORD_KIND);
    expect(
      mustChangeForbidden(req, withMustChangePassword(operator as never, false)),
    ).toBeNull();
  });
});
