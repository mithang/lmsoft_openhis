import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { herpBffGet, herpBffPost } from '@/lib/herp-bff';
import { createSession, destroySession, getSession, SESSION_COOKIE } from '@/lib/session';
import { GET as sessionGet } from '@/app/api/auth/session/route';
import { GET as adoptGet } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-1282 (residual dot-533 / carry dot-511 #7b): wiring
 * refreshSessionCookieHeader vào response sau guard — dispatch BFF
 * /api/herp (403/200/502 + POST 400 parse), GET /api/auth/session,
 * sso-adopt nhánh đã-có-session. Khóa: chỉ session sống mới được
 * Set-Cookie refresh (cùng id, Max-Age ~1800); 401 không Set-Cookie,
 * không mint/hồi sinh; guard/allowlist không đổi. callHerp mock —
 * không gọi external/DB; session thật qua createSession.
 */

const mockCallHerp = vi.hoisted(() => vi.fn());
vi.mock('@/lib/herp-api', () => ({
  callHerp: mockCallHerp,
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    rygh: op.userCode ?? '',
    userName: op.userName ?? '',
    deptCode: '',
    deptName: '',
    staffId: '',
    warehouseId: '',
  }),
}));

const operator = {
  userId: 'user-dot1282',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-session',
};

function authedGet(action: string): { req: NextRequest; id: string } {
  const { id } = createSession(operator);
  const req = new NextRequest(
    `http://127.0.0.1:3536/api/herp?action=${encodeURIComponent(action)}`,
    { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
  );
  return { req, id };
}

function expectRefreshCookie(res: { headers: Headers }, id: string): void {
  const setCookie = res.headers.get('set-cookie');
  expect(setCookie).toContain(`${SESSION_COOKIE}=${id};`);
  expect(setCookie).toContain('HttpOnly; SameSite=Lax; Path=/');
  const maxAge = Number(/Max-Age=(\d+)/.exec(setCookie ?? '')?.[1]);
  // Refresh về gần đủ TTL 1800s (không phải phần còn lại theo mốc mint).
  expect(maxAge).toBeGreaterThan(1700);
  expect(maxAge).toBeLessThanOrEqual(1800);
}

beforeEach(() => {
  mockCallHerp.mockReset();
  mockCallHerp.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dot1282 dispatch /api/herp refresh cookie sau guard', () => {
  it('GET action hợp lệ -> 200 + Set-Cookie refresh cùng id', async () => {
    const { req, id } = authedGet('ProductList');
    const res = await herpBffGet(req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, id);
    destroySession(id);
  });

  it('POST action ghi hợp lệ -> 200 + Set-Cookie refresh', async () => {
    const { id } = createSession(operator);
    const req = new NextRequest('http://127.0.0.1:3536/api/herp', {
      method: 'POST',
      headers: { cookie: `${SESSION_COOKIE}=${id}`, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'ProductSubmit', name: 'x' }),
    });
    const res = await herpBffPost(req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, id);
    destroySession(id);
  });

  it('GET action ngoài allowlist -> 403 vẫn refresh (đã qua guard, server đã slide), upstream không gọi', async () => {
    const { req, id } = authedGet('KhongCoActionNay');
    const res = await herpBffGet(req);
    expect(res.status).toBe(403);
    expectRefreshCookie(res, id);
    expect(mockCallHerp).not.toHaveBeenCalled();
    destroySession(id);
  });

  it('upstream lỗi -> 502 vẫn refresh (phiên còn sống)', async () => {
    mockCallHerp.mockRejectedValue(new Error('upstream down'));
    const { req, id } = authedGet('ProductList');
    const res = await herpBffGet(req);
    expect(res.status).toBe(502);
    expectRefreshCookie(res, id);
    destroySession(id);
  });

  it('POST body hỏng + session sống -> 400 + refresh; không session -> 401 không Set-Cookie', async () => {
    const { id } = createSession(operator);
    const authed = new NextRequest('http://127.0.0.1:3536/api/herp', {
      method: 'POST',
      headers: { cookie: `${SESSION_COOKIE}=${id}`, 'content-type': 'application/json' },
      body: 'khong-phai-json',
    });
    const res = await herpBffPost(authed);
    expect(res.status).toBe(400);
    expectRefreshCookie(res, id);
    destroySession(id);

    const anon = new NextRequest('http://127.0.0.1:3536/api/herp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: 'khong-phai-json',
    });
    const anonRes = await herpBffPost(anon);
    expect(anonRes.status).toBe(401);
    expect(anonRes.headers.get('set-cookie')).toBeNull();
  });

  it('không cookie / cookie lạ -> 401, không Set-Cookie, không mint session, upstream không gọi', async () => {
    const noCookie = await herpBffGet(
      new NextRequest('http://127.0.0.1:3536/api/herp?action=ProductList'),
    );
    expect(noCookie.status).toBe(401);
    expect(noCookie.headers.get('set-cookie')).toBeNull();

    const bogus = await herpBffGet(
      new NextRequest('http://127.0.0.1:3536/api/herp?action=ProductList', {
        headers: { cookie: `${SESSION_COOKIE}=id-la-khong-ton-tai` },
      }),
    );
    expect(bogus.status).toBe(401);
    expect(bogus.headers.get('set-cookie')).toBeNull();
    expect(getSession('id-la-khong-ton-tai')).toBeNull();
    expect(mockCallHerp).not.toHaveBeenCalled();
  });

  it('session hết hạn -> 401, không Set-Cookie, không hồi sinh', async () => {
    vi.useFakeTimers();
    const t0 = new Date('2026-12-19T23:00:00+07:00').getTime();
    vi.setSystemTime(t0);
    const { id } = createSession(operator);
    vi.setSystemTime(t0 + 31 * 60 * 1000);
    const res = await herpBffGet(
      new NextRequest('http://127.0.0.1:3536/api/herp?action=ProductList', {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(id)).toBeNull();
    expect(mockCallHerp).not.toHaveBeenCalled();
  });
});

describe('dot1282 GET /api/auth/session + sso-adopt refresh', () => {
  it('session sống -> 200 + refresh; lạ -> 401 không Set-Cookie', async () => {
    const { id } = createSession(operator);
    const res = await sessionGet(
      new NextRequest('http://127.0.0.1:3536/api/auth/session', {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expectRefreshCookie(res, id);
    destroySession(id);

    const anon = await sessionGet(
      new NextRequest('http://127.0.0.1:3536/api/auth/session', {
        headers: { cookie: `${SESSION_COOKIE}=id-la` },
      }),
    );
    expect(anon.status).toBe(401);
    expect(anon.headers.get('set-cookie')).toBeNull();
  });

  it('sso-adopt đã có session -> 302 về đích + refresh cùng id', async () => {
    const { id } = createSession(operator);
    const res = await adoptGet(
      new NextRequest('http://127.0.0.1:3536/api/auth/sso-adopt?next=/kho', {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/kho');
    expectRefreshCookie(res, id);
    destroySession(id);
  });
});

describe('dot1282 source-lock: không refresh mù ở middleware/RSC', () => {
  it('middleware + require-operator không gọi refreshSessionCookieHeader', () => {
    const middleware = readFileSync(join(process.cwd(), 'src/middleware.ts'), 'utf8');
    const requireOperator = readFileSync(
      join(process.cwd(), 'src/lib/require-operator.ts'),
      'utf8',
    );
    expect(middleware).not.toContain('refreshSessionCookieHeader');
    expect(requireOperator).not.toContain('refreshSessionCookieHeader');
  });

  it('dispatch: 401 trả trần (không bọc refresh), refresh chỉ sau guard', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/herp-bff.ts'), 'utf8');
    const dispatchAt = src.indexOf('async function dispatch');
    const guardAt = src.indexOf('herpContextFromSession(req)', dispatchAt);
    const unauthorizedAt = src.indexOf('{ status: 401 }', dispatchAt);
    const firstRefreshAt = src.indexOf('withSessionRefresh(', dispatchAt);
    expect(dispatchAt).toBeGreaterThan(-1);
    expect(guardAt).toBeGreaterThan(dispatchAt);
    expect(unauthorizedAt).toBeGreaterThan(guardAt);
    expect(firstRefreshAt).toBeGreaterThan(unauthorizedAt);
  });
});
