import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, getSession } from '@/lib/session';
import { resolveAdoptTarget } from '@/lib/login-target';
import {
  LEGACY_NEXT_HEADER,
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
  UA_LOGIN_TOKEN_HEADER,
  isUaAccessTokenShape,
  resolveLegacyLoginAction,
  resolveUaLoginTarget,
} from '@/lib/legacy-route-redirects';
import { middleware } from '@/middleware';
import { GET as legacyGET } from '@/app/api/legacy-redirect/route';
import { GET as logoutGET } from '@/app/api/auth/logout/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2962 review168 slice3 (X-34 UALogin blocker,
 * docs/ualogin-login-blocker.md): khi parent xóa HOSP.Web MVC và
 * repoint SSO SiteBaseHospWebHost sang host Next, tile SSO dựng
 * /Login/UALogin?access_token=GUID&returnUrl=/Home/Index đáp host
 * Next. Khóa: middleware nhận diện action Login cũ (không phân
 * biệt hoa/thường), token chỉ GUID + thắng cookie SSO + không lọt
 * đích/next, returnUrl map legacy, action còn lại map/fail-closed
 * tường minh thay vì adopt-rồi-404.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));
vi.mock('@/lib/sso-adopt', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/sso-adopt')>('@/lib/sso-adopt');
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const GUID = 'b245a633-1976-4dae-9153-58afed9d2b70';

function mw(path: string, method = 'GET') {
  return middleware(
    new NextRequest(`http://127.0.0.1:3533${path}`, { method }),
  );
}

function adoptReq(
  cookies: Record<string, string>,
  headers: Record<string, string> = {},
  url = 'http://127.0.0.1:3533/api/auth/sso-adopt',
) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    nextUrl: new URL(url),
    url,
  } as never;
}

afterEach(() => {
  vi.restoreAllMocks();
  mocks.validateSsoToken.mockReset();
});

describe('dot2962 helper thuần', () => {
  it('nhận diện action Login cũ không phân biệt hoa/thường + slash cuối', () => {
    expect(resolveLegacyLoginAction('/Login/UALogin')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/login/ualogin/')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/Login')).toBe('index');
    expect(resolveLegacyLoginAction('/Login/Index')).toBe('index');
    expect(resolveLegacyLoginAction('/Login/OutLogin')).toBe('outlogin');
    expect(resolveLegacyLoginAction('/Login/ReturnSSOHome')).toBe(
      'returnssohome',
    );
    expect(resolveLegacyLoginAction('/Login/GetWebClientIp')).toBe(
      'getwebclientip',
    );
    expect(resolveLegacyLoginAction('/Login/GetAuthCode')).toBe('fail-closed');
    expect(resolveLegacyLoginAction('/Login/GetUALoginAddres')).toBe(
      'fail-closed',
    );
    expect(resolveLegacyLoginAction('/Login/CheckLogin')).toBe('fail-closed');
    expect(resolveLegacyLoginAction('/Login/KhongCo')).toBeNull();
    expect(resolveLegacyLoginAction('/to-chuc')).toBeNull();
    expect(resolveLegacyLoginAction('/login')).toBe('index');
  });

  it('access_token chỉ GUID canonical (token AddCurrent gốc)', () => {
    expect(isUaAccessTokenShape(GUID)).toBe(true);
    // dot-2976 r170: Guid.ToString() lowercase + Redis/== gốc
    // exact nên GUID uppercase là token hỏng, chặn ở shape.
    expect(isUaAccessTokenShape(GUID.toUpperCase())).toBe(false);
    for (const bad of [
      '',
      null,
      undefined,
      'tok-a',
      'list:Token_WithUser_x',
      `${GUID} `,
      ` ${GUID}`,
      GUID.replace(/-/g, ''),
    ]) {
      expect(isUaAccessTokenShape(bad), String(bad)).toBe(false);
    }
  });

  it('returnUrl: legacy map, Next giữ + cắt token, độc -> /', () => {
    expect(resolveUaLoginTarget('/Home/Index')).toBe('/');
    expect(resolveUaLoginTarget('/Duty/Index')).toBe('/to-chuc/chuc-vu');
    expect(resolveUaLoginTarget('/to-chuc?x=1')).toBe('/to-chuc?x=1');
    expect(
      resolveUaLoginTarget(`/to-chuc?access_token=${GUID}&x=1`),
    ).toBe('/to-chuc?x=1');
    for (const bad of [
      null,
      undefined,
      '',
      'https://evil.example/',
      '//evil.example/',
      '/Login/UALogin?access_token=' + GUID,
      '/Login/OutLogin',
      '/api/auth/logout',
      '/\\evil',
    ]) {
      expect(resolveUaLoginTarget(bad), String(bad)).toBe('/');
    }
  });

  it('đích adopt next=/Login/<action> ép về / (hết vòng + lọt token)', () => {
    expect(resolveAdoptTarget(`/Login/UALogin?access_token=${GUID}`)).toBe('/');
    expect(resolveAdoptTarget('/login/outlogin')).toBe('/');
    expect(resolveAdoptTarget('/login')).toBe('/login');
    expect(resolveAdoptTarget('/to-chuc')).toBe('/to-chuc');
  });
});

describe('dot2962 middleware legacy Login', () => {
  it('UALogin tile SSO: rewrite sso-adopt, token qua header, đích / đã map, không Location', () => {
    const res = mw(
      `/Login/UALogin?access_token=${GUID}&returnUrl=${encodeURIComponent('/Home/Index')}`,
    );
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(res.headers.get(`x-middleware-request-${UA_LOGIN_TOKEN_HEADER}`)).toBe(
      GUID,
    );
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBe('/');
  });

  it('UALogin token sai dạng/thiếu: header rỗng tường minh (route không rơi xuống cookie)', () => {
    for (const path of [
      '/Login/UALogin?access_token=list:Token_x&returnUrl=/Home/Index',
      '/login/ualogin/',
    ]) {
      const res = mw(path);
      expect(res.headers.get('x-middleware-rewrite'), path).toContain(
        '/api/auth/sso-adopt',
      );
      expect(
        res.headers.get(`x-middleware-request-${UA_LOGIN_TOKEN_HEADER}`),
        path,
      ).toBe('');
    }
  });

  it('OutLogin/ReturnSSOHome/GetWebClientIp rewrite handler tương đương', () => {
    expect(mw('/Login/OutLogin').headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/logout',
    );
    expect(
      mw('/Login/ReturnSSOHome').headers.get('x-middleware-rewrite'),
    ).toContain('/api/auth/return-sso-home');
    expect(
      mw('/Login/GetWebClientIp').headers.get('x-middleware-rewrite'),
    ).toContain('/api/auth/client-ip');
  });

  it('GetAuthCode/GetUALoginAddres/CheckLogin + UALogin POST fail-closed qua legacy handler', () => {
    for (const [path, method] of [
      ['/Login/GetAuthCode', 'GET'],
      ['/Login/GetUALoginAddres?appId=HOSP', 'GET'],
      ['/Login/CheckLogin', 'POST'],
      [`/Login/UALogin?access_token=${GUID}`, 'POST'],
      ['/Login/OutLogin', 'POST'],
    ] as const) {
      const res = mw(path, method);
      expect(res.headers.get('x-middleware-rewrite'), path).toContain(
        LEGACY_REDIRECT_PATH,
      );
      expect(
        res.headers.get(`x-middleware-request-${LEGACY_REDIRECT_HEADER}`),
        path,
      ).toBe(path.split('?')[0]);
    }
  });

  it('/Login/Index?returnUrl=… mang đích đã map; không returnUrl giữ legacy cũ', () => {
    const withReturn = mw('/Login/Index?returnUrl=%2FDuty%2FIndex');
    expect(withReturn.headers.get('x-middleware-rewrite')).toContain(
      LEGACY_REDIRECT_PATH,
    );
    expect(
      withReturn.headers.get(`x-middleware-request-${LEGACY_NEXT_HEADER}`),
    ).toBe('/to-chuc/chuc-vu');
    const plain = mw('/Login/Index');
    expect(
      plain.headers.get(`x-middleware-request-${LEGACY_NEXT_HEADER}`),
    ).toBeNull();
  });
});

describe('dot2962 sso-adopt nhận access_token UALogin', () => {
  it('không cookie SSO (khác host) + token GUID hợp lệ: mint, 302 đích, token không lọt Location', async () => {
    mocks.validateSsoToken.mockResolvedValue({
      userId: 'u-ua',
      userCode: '000000',
    });
    const res = await ssoAdoptGET(
      adoptReq(
        {},
        { [UA_LOGIN_TOKEN_HEADER]: GUID, 'x-adopt-next': '/' },
        'http://127.0.0.1:3533/Login/UALogin?access_token=' + GUID,
      ),
    );
    expect(mocks.validateSsoToken).toHaveBeenCalledWith(GUID);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/');
    expect(res.headers.get('location')).not.toContain(GUID);
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(res.headers.get('set-cookie') ?? '').toContain(`${SESSION_COOKIE}=`);
  });

  it('gọi thẳng ?access_token=&returnUrl=/Duty/Index: map đích legacy', async () => {
    mocks.validateSsoToken.mockResolvedValue({
      userId: 'u-ua',
      userCode: '000000',
    });
    const res = await ssoAdoptGET(
      adoptReq(
        {},
        {},
        `http://127.0.0.1:3533/api/auth/sso-adopt?access_token=${GUID}&returnUrl=${encodeURIComponent('/Duty/Index')}`,
      ),
    );
    expect(res.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('token trình thắng cookie SSO (đổi danh tính như AddCurrent gốc)', async () => {
    mocks.validateSsoToken.mockResolvedValue({
      userId: 'u-moi',
      userCode: '111111',
    });
    const res = await ssoAdoptGET(
      adoptReq(
        { [SSO_COOKIE]: 'cookie-token-cu' },
        { [UA_LOGIN_TOKEN_HEADER]: GUID, 'x-adopt-next': '/to-chuc' },
      ),
    );
    expect(mocks.validateSsoToken).toHaveBeenCalledWith(GUID);
    expect(res.headers.get('location')).toBe('/to-chuc');
  });

  it('token sai dạng: không validate, không rơi xuống cookie, về /login?next= đích sạch', async () => {
    const res = await ssoAdoptGET(
      adoptReq(
        { [SSO_COOKIE]: GUID },
        { [UA_LOGIN_TOKEN_HEADER]: '', 'x-adopt-next': '/to-chuc' },
      ),
    );
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    expect(res.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/to-chuc')}`,
    );
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('token hết hạn: không mint, về login kèm next đã map', async () => {
    mocks.validateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGET(
      adoptReq(
        {},
        {},
        `http://127.0.0.1:3533/api/auth/sso-adopt?access_token=${GUID}&returnUrl=${encodeURIComponent('/Home/Index')}`,
      ),
    );
    expect(res.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/')}`,
    );
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('dot2962 handler legacy/logout', () => {
  it('legacy handler /Login/Index + x-legacy-next -> 307 /login?next=; header độc -> next=/', () => {
    const ok = legacyGET(
      new NextRequest('http://127.0.0.1:3533/api/legacy-redirect', {
        headers: {
          [LEGACY_REDIRECT_HEADER]: '/Login/Index',
          [LEGACY_NEXT_HEADER]: '/to-chuc/chuc-vu',
        },
      }),
    );
    expect(ok.status).toBe(307);
    expect(ok.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/to-chuc/chuc-vu')}`,
    );
    const evil = legacyGET(
      new NextRequest('http://127.0.0.1:3533/api/legacy-redirect', {
        headers: {
          [LEGACY_REDIRECT_HEADER]: '/Login',
          [LEGACY_NEXT_HEADER]: '//evil.example/',
        },
      }),
    );
    expect(evil.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/')}`,
    );
  });

  it('GET logout legacy: hủy session BFF, xóa cookie, 302 /login', async () => {
    const old = createSession({ userId: 'u-out', userCode: '000000' });
    const res = await logoutGET(
      adoptReq({ [SESSION_COOKIE]: old.id }) as never,
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login');
    expect(res.headers.get('set-cookie') ?? '').toContain(
      `${SESSION_COOKIE}=;`,
    );
    expect(getSession(old.id)).toBeNull();
  });
});
