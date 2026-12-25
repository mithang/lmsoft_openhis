import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { resolveAdoptTarget } from '@/lib/login-target';
import { validateSsoToken } from '@/lib/sso-adopt';
import { SESSION_COOKIE, createSession } from '@/lib/session';
import { SSO_COOKIE } from '@/lib/cookies';
import { GET as sessionGET } from '@/app/api/auth/session/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as returnSsoHomeGET } from '@/app/api/auth/return-sso-home/route';

/**
 * dot-2691 review127 slice1 — session/return-url residual (kế hoạch
 * dot-2689 r126 bị blocked, respawn trên base V2.2 5cdaa104e).
 *
 * Defect trên base (FAIL-on-base):
 * 1. Open-redirect lách dot-2684 bằng tổ hợp encoded dot-segment +
 *    encoded slash: `/%2e%2e/%2fevil.com` decode một lớp thành
 *    `/..//evil.com`, chuẩn hoá dot-segment thành path `//evil.com`
 *    (client/proxy giải tiếp thành host ngoài). Kiểm tra cũ chỉ chuẩn
 *    hoá chuỗi gốc (pathname `/%2fevil.com`) và chỉ xét decoded bắt
 *    đầu `//` nên lọt.
 * 2. `validateSsoToken` throw thay vì trả null khi thiếu REDIS_URL:
 *    `redisClient()` nằm ngoài try, trái hợp đồng "null khi
 *    không có/hết hạn/bị đá/lỗi". Caller return-sso-home không bọc
 *    try nên 500, không hủy session BFF/redirect như A096.
 * 3. `GET /api/auth/session` (200 danh tính + có thể Set-Cookie
 *    adopt/refresh, 401) và `POST /api/auth/logout` (Set-Cookie xóa
 *    phiên) thiếu `Cache-Control: no-store` — residual cùng loại
 *    dot-2684 đã sửa cho login/sso-adopt/return-sso-home/client-ip.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot2691 resolveAdoptTarget — encoded dot-segment + encoded slash', () => {
  it.each([
    '/%2e%2e/%2fevil.com',
    '/.%2e/%2fevil.com',
    '/%2e./%2fevil.com',
    '/..%2f%2fevil.com',
    '/%2e%2e%2f%2fevil.com',
    '/a/%2e%2e/%2fevil.com',
    '/a/b/%2e%2e/%2e%2e/%2fevil.com',
    '/%2E%2E/%2Fevil.com',
    '/%2e%2e/%2fevil.com?x=1',
  ])('đích độc %s -> /', (next) => {
    expect(resolveAdoptTarget(next)).toBe('/');
  });

  it.each([
    '/',
    '/to-chuc',
    '/a/b/../c', // dot-segment nội bộ không tạo // vẫn giữ
    '/a/%2e%2e/c', // encoded dot-segment nội bộ, chuẩn hoá /c
    '/tim-kiem?q=%2Ffoo%5Cbar', // encoded trong QUERY là dữ liệu
    '/benh-nhan/%C4%91%E1%BB%A9c',
  ])('đích hợp lệ %s giữ nguyên', (next) => {
    expect(resolveAdoptTarget(next)).toBe(next);
  });
});

describe('dot2691 validateSsoToken — thiếu REDIS_URL fail-closed null, không throw', () => {
  it('thiếu REDIS_URL -> null (không throw, không 500 ở caller)', async () => {
    vi.stubEnv('REDIS_URL', '');
    await expect(validateSsoToken('token-bat-ky')).resolves.toBeNull();
  });

  it('return-sso-home + cookie SSO + thiếu REDIS_URL -> vẫn 302 /login, xóa cookie, no-store', async () => {
    vi.stubEnv('REDIS_URL', '');
    delete process.env.SSO_URL;
    const req = new NextRequest('http://127.0.0.1:3533/api/auth/return-sso-home', {
      headers: { cookie: `${SSO_COOKIE}=token-bat-ky` },
    });
    const res = await returnSsoHomeGET(req);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login');
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.getSetCookie().join('\n')).toContain(`${SESSION_COOKIE}=`);
  });
});

describe('dot2691 session/logout — Cache-Control no-store', () => {
  it('GET /api/auth/session không phiên -> 401 kèm no-store', async () => {
    const res = await sessionGET(
      new NextRequest('http://127.0.0.1:3533/api/auth/session'),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toContain('no-store');
    await expect(res.json()).resolves.toEqual({ ok: false, user: null });
  });

  it('GET /api/auth/session có phiên -> 200 danh tính kèm no-store', async () => {
    const { id } = createSession({
      userId: 'u2691',
      userCode: '000000',
      userName: 'Quản trị',
      topOrganizeId: 'o1',
    });
    const res = await sessionGET(
      new NextRequest('http://127.0.0.1:3533/api/auth/session', {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.user.userCode).toBe('000000');
  });

  it('POST /api/auth/logout -> 200, xóa cookie phiên, kèm no-store', async () => {
    const { id } = createSession({
      userId: 'u2691b',
      userCode: '000000',
      userName: 'Quản trị',
      topOrganizeId: 'o1',
    });
    const res = await logoutPOST(
      new NextRequest('http://127.0.0.1:3533/api/auth/logout', {
        method: 'POST',
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.getSetCookie().join('\n')).toContain('Max-Age=0');
  });
});
