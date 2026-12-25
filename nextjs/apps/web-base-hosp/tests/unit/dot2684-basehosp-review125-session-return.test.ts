import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  adoptTargetFromRequest,
  resolveAdoptTarget,
  resolveSsoHomeUrl,
  resolveSsoLoginUrl,
} from '@/lib/login-target';
import {
  clearSessionCookieHeader,
  createSession,
  sessionCookieHeader,
} from '@/lib/session';
import { GET as returnSsoHomeGET } from '@/app/api/auth/return-sso-home/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2684 review125 slice6 — session residual tiếp dot-2676:
 * audit returnUrl/return-sso-home open-redirect + cookie attrs.
 *
 * Lỗ hổng trên base ab890e1df (FAIL-on-base):
 * 1. resolveAdoptTarget chỉ chặn `//` thô: `/..//evil.com`, `/.//evil.com`,
 *    `/%2e%2e//evil.com` chuẩn hoá dot-segment thành path `//evil.com`
 *    (một số client/proxy/router giải tiếp thành host ngoài), còn
 *    `/%2f%2fevil.com`, `/%5cevil.com`, `/%09/evil` mang slash/backslash/
 *    control mã hoá mà lớp decode phía sau (router.push/Location) có thể
 *    biến thành `//evil` / `/\evil`. ASP.NET IsLocalUrl gốc cũng chỉ
 *    chặn thô, nhưng Next có thêm lớp decode của router nên fail-closed
 *    chặt hơn là đúng hướng, đích hợp lệ không đổi.
 * 2. parseSsoBaseUrl: prefix `//evil` / backslash thô trong SSO_URL
 *    lọt qua (backslash bị parser đổi thành `/` lặng lẽ). Query/hash
 *    bị cắt là chủ đích dot-2475, giữ nguyên.
 * 3. return-sso-home: cookie flag xóa thiếu `Secure` ở production
 *    (không khớp session cookie dot-539) và appId từ env BASE_API_APP_ID
 *    chèn thẳng vào tên cookie không kiểm token — `;`/CRLF trong env là
 *    header injection/chia tách Set-Cookie (userCode đã kiểm, appId chưa).
 * 4. sso-adopt 302 mang Set-Cookie phiên nhưng thiếu Cache-Control
 *    no-store (return-sso-home đã có) — response chứa cookie phiên
 *    không được cache trung gian giữ lại.
 */

afterEach(() => {
  delete process.env.SSO_URL;
  delete process.env.BASE_API_APP_ID;
  vi.unstubAllEnvs();
});

describe('dot2684 resolveAdoptTarget — dot-segment/encoded open-redirect', () => {
  it.each([
    '/..//evil.com',
    '/.//evil.com',
    '/%2e%2e//evil.com',
    '/%2E.//evil.com',
    '/.%2e//evil.com',
    '/%2f%2fevil.com',
    '/%2Fevil.com',
    '/%5cevil.com',
    '/%5C/evil.com',
    '/%09/evil.com',
    '/%0a/evil.com',
    '/%0d%0aLocation:%20https://evil.com',
    '/%zz', // mã hoá hỏng -> fail-closed
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
  ])('đích độc %s -> /', (next) => {
    expect(resolveAdoptTarget(next)).toBe('/');
  });

  it.each([
    '/',
    '/to-chuc',
    '/du-lieu-co-ban/danh-muc-thuoc?x=1',
    '/tim-kiem?q=%2Ffoo%5Cbar', // encoded trong QUERY là dữ liệu, giữ nguyên
    '/benh-nhan/%C4%91%E1%BB%A9c', // path UTF-8 mã hoá hợp lệ
    '/a/b/../c', // dot-segment nội bộ không tạo // vẫn giữ (chuẩn hoá nội bộ)
    '/login?next=%2Fto-chuc',
  ])('đích hợp lệ %s giữ nguyên', (next) => {
    expect(resolveAdoptTarget(next)).toBe(next);
  });

  it('adoptTargetFromRequest: header x-adopt-next độc cũng về /', () => {
    const req = {
      nextUrl: { searchParams: new URLSearchParams() },
      url: 'http://127.0.0.1:3533/api/auth/sso-adopt',
      headers: { get: (n: string) => (n === 'x-adopt-next' ? '/..//evil.com' : null) },
    };
    expect(adoptTargetFromRequest(req)).toBe('/');
  });
});

describe('dot2684 parseSsoBaseUrl — query/hash/prefix độc fail-closed', () => {
  it.each([
    'http://127.0.0.1:5208//evil.com',
    'http://127.0.0.1:5208\\@evil.com',
    'http://user:pass@127.0.0.1:5208',
    'javascript:alert(1)',
    '//evil.com',
  ])('SSO_URL độc %s -> mặc định/null', (raw) => {
    expect(resolveSsoLoginUrl(raw)).toBe('http://127.0.0.1:5208/Login/Index');
    expect(resolveSsoHomeUrl(raw)).toBeNull();
  });

  it('SSO_URL hợp lệ có prefix giữ nguyên hành vi cũ', () => {
    expect(resolveSsoLoginUrl('http://127.0.0.1:5208/sso/')).toBe(
      'http://127.0.0.1:5208/sso/Login/Index',
    );
    expect(resolveSsoHomeUrl('https://sso.benhvien.vn')).toBe('https://sso.benhvien.vn/');
    // query/hash bị cắt (dot-2475) — đích không bị giấu qua query.
    expect(resolveSsoLoginUrl('http://127.0.0.1:5208?next=https://evil.com')).toBe(
      'http://127.0.0.1:5208/Login/Index',
    );
  });
});

describe('dot2684 cookie attrs session', () => {
  it('session + clear cookie: HttpOnly/SameSite=Lax/Path=/, Secure chỉ production', () => {
    const { id, expiresAt } = createSession({
      userId: 'u1', userCode: '000000', userName: 'x', topOrganizeId: 'o1',
    });
    const dev = sessionCookieHeader(id, expiresAt);
    expect(dev).toContain('HttpOnly');
    expect(dev).toContain('SameSite=Lax');
    expect(dev).toContain('Path=/');
    expect(dev).not.toContain('Secure');
    expect(dev).not.toContain('Domain=');
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('Max-Age=0');
  });
});

describe('dot2684 return-sso-home — Secure + appId injection', () => {
  it('production: mọi Set-Cookie xóa đều có Secure + HttpOnly/SameSite/Path', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = await returnSsoHomeGET(
      new NextRequest('http://127.0.0.1:3533/api/auth/return-sso-home'),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login');
    expect(res.headers.get('cache-control')).toContain('no-store');
    const cookies = res.headers.getSetCookie();
    expect(cookies.length).toBeGreaterThanOrEqual(2);
    for (const c of cookies) {
      expect(c).toContain('HttpOnly');
      expect(c).toContain('SameSite=Lax');
      expect(c).toContain('Path=/');
      expect(c).toContain('Max-Age=0');
      expect(c).toContain('Secure');
    }
  });

  it('BASE_API_APP_ID chứa ;/CRLF -> không chèn vào Set-Cookie, vẫn xóa session + 302', async () => {
    process.env.BASE_API_APP_ID = 'evil; Domain=evil.com\r\nSet-Cookie: x=1';
    const res = await returnSsoHomeGET(
      new NextRequest('http://127.0.0.1:3533/api/auth/return-sso-home'),
    );
    expect(res.status).toBe(302);
    const cookies = res.headers.getSetCookie();
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toContain('ohis_next_session_base_hosp=');
    expect(cookies.join('\n')).not.toContain('evil');
  });
});

describe('dot2684 sso-adopt — 302 no-store, đích độc về /', () => {
  it('không cookie SSO + next độc -> /login?next=%2F kèm no-store', async () => {
    const res = await ssoAdoptGET(
      new NextRequest('http://127.0.0.1:3533/api/auth/sso-adopt?next=/..//evil.com'),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login?next=%2F');
    expect(res.headers.get('cache-control')).toContain('no-store');
  });
});
