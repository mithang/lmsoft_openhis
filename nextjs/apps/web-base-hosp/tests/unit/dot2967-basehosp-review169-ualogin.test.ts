import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  LEGACY_NEXT_HEADER,
  UA_LOGIN_TOKEN_HEADER,
  getUaLoginParam,
  resolveUaLoginTarget,
} from '@/lib/legacy-route-redirects';
import { middleware } from '@/middleware';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2967 review169 slice2 (UALogin audit so gốc SSO/MVC):
 * model binding ASP.NET Core khớp tên query KHÔNG phân biệt
 * hoa/thường — UALogin(string access_token, string returnUrl)
 * gốc nhận ?Access_Token=…&ReturnUrl=…. Trước dot này Next
 * searchParams.get khớp exact: token hợp lệ khác hoa/thường bị
 * bỏ về login oan, returnUrl mất, và ?Access_Token=GUID lọt
 * nguyên vào đích sau đăng nhập (chỉ cắt exact access_token).
 * Khóa: khớp case-insensitive như gốc; trùng giá trị KHÁC nhau
 * (mơ hồ) fail-closed '' — token không validate/không rơi xuống
 * cookie, returnUrl về `/`; cắt token mọi hoa/thường của khóa.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));
vi.mock('@/lib/sso-adopt', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/sso-adopt')>('@/lib/sso-adopt');
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const GUID = 'b245a633-1976-4dae-9153-58afed9d2b70';
const GUID2 = 'c245a633-1976-4dae-9153-58afed9d2b71';

function mw(path: string) {
  return middleware(new NextRequest(`http://127.0.0.1:3533${path}`));
}

function adoptReq(
  cookies: Record<string, string>,
  url: string,
) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
    headers: { get: () => null },
    nextUrl: new URL(url),
    url,
  } as never;
}

afterEach(() => {
  vi.restoreAllMocks();
  mocks.validateSsoToken.mockReset();
});

describe('dot2967 getUaLoginParam', () => {
  it('khớp khóa case-insensitive như binding MVC; vắng -> null', () => {
    const params = new URLSearchParams(
      `Access_Token=${GUID}&RETURNURL=%2FHome%2FIndex`,
    );
    expect(getUaLoginParam(params, 'access_token')).toBe(GUID);
    expect(getUaLoginParam(params, 'returnUrl')).toBe('/Home/Index');
    expect(getUaLoginParam(params, 'khong-co')).toBeNull();
    expect(getUaLoginParam(new URLSearchParams(''), 'access_token')).toBeNull();
  });

  it('trùng cùng giá trị giữ giá trị; trùng khác giá trị -> hỏng tường minh', () => {
    expect(
      getUaLoginParam(
        new URLSearchParams(`access_token=${GUID}&ACCESS_TOKEN=${GUID}`),
        'access_token',
      ),
    ).toBe(GUID);
    expect(
      getUaLoginParam(
        new URLSearchParams(`access_token=${GUID}&Access_Token=${GUID2}`),
        'access_token',
      ),
    ).toBe('');
    expect(
      getUaLoginParam(
        new URLSearchParams('returnUrl=%2Fto-chuc&ReturnUrl=%2Fvai-tro'),
        'returnUrl',
      ),
    ).toBe('');
  });

  it('resolveUaLoginTarget cắt access_token mọi hoa/thường của khóa', () => {
    expect(
      resolveUaLoginTarget(`/to-chuc?Access_Token=${GUID}&x=1`),
    ).toBe('/to-chuc?x=1');
    expect(
      resolveUaLoginTarget(`/to-chuc?ACCESS_TOKEN=${GUID}`),
    ).toBe('/to-chuc');
    expect(resolveUaLoginTarget('/to-chuc?x=1')).toBe('/to-chuc?x=1');
  });
});

describe('dot2967 middleware UALogin case-insensitive', () => {
  it('Access_Token/ReturnUrl khác hoa/thường: token qua header, đích đã map', () => {
    const res = mw(
      `/Login/UALogin?Access_Token=${GUID}&ReturnUrl=${encodeURIComponent('/Duty/Index')}`,
    );
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(
      res.headers.get(`x-middleware-request-${UA_LOGIN_TOKEN_HEADER}`),
    ).toBe(GUID);
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBe(
      '/to-chuc/chuc-vu',
    );
  });

  it('trùng token khác giá trị: header rỗng tường minh, không chọn bừa', () => {
    const res = mw(
      `/Login/UALogin?access_token=${GUID}&ACCESS_TOKEN=${GUID2}&returnUrl=/Home/Index`,
    );
    expect(
      res.headers.get(`x-middleware-request-${UA_LOGIN_TOKEN_HEADER}`),
    ).toBe('');
  });

  it('/Login/Index?ReturnUrl=… mang đích đã map như returnUrl exact', () => {
    const res = mw('/Login/Index?ReturnUrl=%2FDuty%2FIndex');
    expect(
      res.headers.get(`x-middleware-request-${LEGACY_NEXT_HEADER}`),
    ).toBe('/to-chuc/chuc-vu');
  });
});

describe('dot2967 sso-adopt gọi thẳng case-insensitive', () => {
  it('?Access_Token=&ReturnUrl=/Duty/Index: validate + mint + đích map, token không lọt Location', async () => {
    mocks.validateSsoToken.mockResolvedValue({
      userId: 'u-ua169',
      userCode: '000000',
    });
    const res = await ssoAdoptGET(
      adoptReq(
        {},
        `http://127.0.0.1:3533/api/auth/sso-adopt?Access_Token=${GUID}&ReturnUrl=${encodeURIComponent('/Duty/Index')}`,
      ),
    );
    expect(mocks.validateSsoToken).toHaveBeenCalledWith(GUID);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/to-chuc/chuc-vu');
    expect(res.headers.get('location')).not.toContain(GUID);
    expect(res.headers.get('set-cookie') ?? '').toContain(
      `${SESSION_COOKIE}=`,
    );
  });

  it('trùng token khác giá trị: không validate, không rơi xuống cookie SSO, về login', async () => {
    const res = await ssoAdoptGET(
      adoptReq(
        { [SSO_COOKIE]: GUID },
        `http://127.0.0.1:3533/api/auth/sso-adopt?access_token=${GUID}&Access_Token=${GUID2}&returnUrl=${encodeURIComponent('/Duty/Index')}`,
      ),
    );
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    expect(res.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/to-chuc/chuc-vu')}`,
    );
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('returnUrl chứa Access_Token: đích sạch token sau mint', async () => {
    mocks.validateSsoToken.mockResolvedValue({
      userId: 'u-ua169',
      userCode: '000000',
    });
    const inner = `/to-chuc?Access_Token=${GUID2}&x=1`;
    const res = await ssoAdoptGET(
      adoptReq(
        {},
        `http://127.0.0.1:3533/api/auth/sso-adopt?access_token=${GUID}&returnUrl=${encodeURIComponent(inner)}`,
      ),
    );
    expect(res.headers.get('location')).toBe('/to-chuc?x=1');
    expect(res.headers.get('location')).not.toContain(GUID2);
  });
});
