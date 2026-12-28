import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as legacyRedirectGET } from '@/app/api/legacy-redirect/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { middleware } from '@/middleware';

/**
 * dot-2997 review172 slice1b (residual live r171): GET
 * /LoGiN/UaLoGiN/?Access_Token=... trả 308 chuẩn hoá slash của
 * router Next (trailingSlash mac dinh false) trước middleware,
 * Access_Token còn nguyên trong Location hop đầu. Fix senior
 * approve: next.config skipTrailingSlashRedirect:true để router
 * không tự sinh 308, middleware tự xử lý slash-cuối — UALogin/
 * legacy như cũ (rewrite nội bộ, không Location ở middleware),
 * page thường qua legacy handler trả 307 tương đối canonical
 * (cắt access_token khỏi query), /api/* rewrite nội bộ canonical
 * giữ method/body (308 cũ giữ POST /api/auth/login/; handler
 * redirect GET-only sẽ làm hỏng login slash-variant), exempt
 * phân loại theo canonical (/api/health/ không 401 oan).
 */
const GUID = 'b245a633-1976-4dae-9153-58afed9d2b70';
const ORIGIN = 'http://127.0.0.1:3533';

function req(
  path: string,
  init: { method?: string; cookie?: string; headers?: Record<string, string> } = {},
) {
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      host: '127.0.0.1:3533',
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.headers ?? {}),
    },
  });
}

const session = `${SESSION_COOKIE}=sess-1`;
const sso = `${SSO_COOKIE}=sso-1`;

describe('dot2997 skipTrailingSlashRedirect + slash-cuối không lộ token', () => {
  it('next.config tắt 308 slash của router', () => {
    const config = readFileSync(
      new URL('../../next.config.ts', import.meta.url),
      'utf8',
    );
    expect(config).toContain('skipTrailingSlashRedirect: true');
  });

  it('UALogin slash-cuối + Access_Token: rewrite adopt, không Location', () => {
    const res = middleware(
      req(`/LoGiN/UaLoGiN/?Access_Token=${GUID}&ReturnUrl=%2FHome%2FIndex`),
    );
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(res.headers.get('x-middleware-rewrite')).not.toContain(GUID);
    expect(res.headers.get('x-middleware-request-x-ua-login-token')).toBe(
      GUID,
    );
  });

  it('page thường slash-cuối có session: qua legacy handler, target cắt token', () => {
    const res = middleware(
      req(`/to-chuc/?x=1&Access_Token=${GUID}`, { cookie: session }),
    );
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/legacy-redirect',
    );
    expect(res.headers.get('x-middleware-request-x-legacy-path')).toBe(
      '/to-chuc/',
    );
    expect(
      res.headers.get('x-middleware-request-x-legacy-slash-target'),
    ).toBe('/to-chuc?x=1');
  });

  it('/login/?next= giữ next qua slash handler, không ép next=/', () => {
    const res = middleware(req('/login/?next=/to-chuc'));
    expect(res.headers.get('location')).toBeNull();
    expect(
      res.headers.get('x-middleware-request-x-legacy-slash-target'),
    ).toBe('/login?next=/to-chuc');
  });

  it('legacy table slash-cuối vẫn 307 đích cũ ở handler', () => {
    const res = middleware(req('/Duty/Index/'));
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/legacy-redirect',
    );
    const handlerRes = legacyRedirectGET(
      req('/api/legacy-redirect', {
        headers: { 'x-legacy-path': '/Duty/Index/' },
      }) as never,
    );
    expect(handlerRes.status).toBe(307);
    expect(handlerRes.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('handler slash: 307 canonical tương đối, không token', () => {
    const res = legacyRedirectGET(
      req('/api/legacy-redirect', {
        headers: {
          'x-legacy-path': '/to-chuc/',
          'x-legacy-slash-target': '/to-chuc?x=1',
        },
      }) as never,
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('/to-chuc?x=1');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('handler slash fail-closed: target lệch/api/auth/open-redirect', () => {
    for (const [legacyPath, target] of [
      ['/to-chuc/', '/vai-tro'],
      ['/api/auth/logout/', '/api/auth/logout'],
      ['/to-chuc/', '//evil.example/to-chuc'],
      ['/Login/UALogin/', '/Login/UALogin'],
      ['/to-chuc/', '/to-chuc\\@evil.example'],
    ] as const) {
      const res = legacyRedirectGET(
        req('/api/legacy-redirect', {
          headers: {
            'x-legacy-path': legacyPath,
            'x-legacy-slash-target': target,
          },
        }) as never,
      );
      expect(res.status).toBe(404);
      expect(res.headers.get('location')).toBeNull();
    }
    // Header giả kèm token: Location vẫn sạch token.
    const res = legacyRedirectGET(
      req('/api/legacy-redirect', {
        headers: {
          'x-legacy-path': '/to-chuc/',
          'x-legacy-slash-target': `/to-chuc?access_token=${GUID}&x=1`,
        },
      }) as never,
    );
    expect(res.headers.get('location')).toBe('/to-chuc?x=1');
    expect(res.headers.get('location')).not.toContain(GUID);
  });

  it('/api/health/ exempt theo canonical, rewrite nội bộ không 401', () => {
    const res = middleware(req('/api/health/'));
    expect(res.status).not.toBe(401);
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/health');
    expect(res.headers.get('x-middleware-rewrite')).not.toContain(
      '/api/health/',
    );
  });

  it('POST /api/auth/login/ same-origin rewrite canonical giữ method', () => {
    const res = middleware(
      req('/api/auth/login/', {
        method: 'POST',
        headers: { origin: ORIGIN },
      }),
    );
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/login',
    );
    expect(res.headers.get('x-middleware-rewrite')).not.toContain(
      '/api/auth/login/',
    );
  });

  it('api ghi slash-cuối cross-origin vẫn CSRF 403 trước rewrite', () => {
    const res = middleware(
      req('/api/to-chuc/', {
        method: 'POST',
        cookie: session,
        headers: { origin: 'http://evil.example' },
      }),
    );
    expect(res.status).toBe(403);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('api slash-cuối không cookie vẫn 401, có SSO rewrite canonical', () => {
    expect(middleware(req('/api/to-chuc/')).status).toBe(401);
    const res = middleware(req('/api/to-chuc/', { cookie: sso }));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/to-chuc');
    expect(res.headers.get('x-middleware-rewrite')).not.toContain(
      '/api/to-chuc/',
    );
  });

  it('page slash-cuối chỉ có cookie SSO: adopt next canonical sạch token', () => {
    const res = middleware(
      req(`/to-chuc/?Access_Token=${GUID}&x=1`, { cookie: sso }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBe(
      '/to-chuc?x=1',
    );
  });

  it('/api/legacy-redirect/ giữ exempt exact-match dot2555: 401 không cookie', () => {
    expect(middleware(req('/api/legacy-redirect/')).status).toBe(401);
  });

  it('không slash không đổi: page session next, root không redirect', () => {
    const page = middleware(req('/to-chuc', { cookie: session }));
    expect(page.headers.get('x-middleware-rewrite')).toBeNull();
    const root = middleware(req('/', { cookie: session }));
    expect(root.headers.get('x-middleware-rewrite')).toBeNull();
    expect(root.headers.get('location')).toBeNull();
  });
});
