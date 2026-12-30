import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { baseBffGet, baseBffPost, baseContextFromSession } from '@/lib/base-bff';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';
import { middleware } from '@/middleware';

/**
 * dot-516: khóa tĩnh BFF security web-base-hosp — session guard 401 trước
 * parse/allowlist/upstream cho mọi BFF route trừ login/logout/sso-adopt
 * và health, middleware lớp 1, session TTL/cookie. Đối chiếu code thật
 * tại caac49cc1 (37 route.ts); dot-1280: thêm health/route.ts unauth
 * hằng số của dot-1271 vào inventory + EXEMPT (38 route.ts), khóa
 * middleware exempt exact-match '/api/health'. dot-1293: sửa typecheck
 * env (NODE_ENV readonly của Next types — TS2540/2704 khi gán/xoá trực
 * tiếp process.env) bằng vi.stubEnv/vi.unstubAllEnvs, giữ nguyên assert.
 * dot-1297: sửa TS2345 signal ở reqWithSession — RequestInit của DOM có
 * signal?: AbortSignal | null, còn RequestInit của Next (constructor
 * NextRequest) ghi đè signal?: AbortSignal (không null), nên init lấy
 * đúng kiểu constructor NextRequest thay vì RequestInit toàn cục; chỉ
 * đổi kiểu, runtime/assert không đổi.
 * dot-2087: 38 -> 35 route KHÔNG phải mất route thật — dot-1998
 * (80c2a2800) chủ đích prune 3 route luôn-503 BLOCKED-NO-API không
 * caller: clients-data, hosp/organize, hosp/staff (tổ chức/nhân viên
 * đọc thật qua BaseCrudClient Organize_GetTreeGridJson/
 * Staff_GetGridJson trong /api/base; ROUTE-INVENTORY §6 đã ghi) nhưng
 * quên cập nhật count ở đây. Khóa vắng mặt tường minh 3 route đã prune
 * thay vì chỉ hạ count mù; thêm/xóa route vẫn phải sửa test có chủ đích.
 */

const apiRoot = resolve(__dirname, '../../src/app/api');
// Ngoại lệ không session-guard-401: login/logout/sso-adopt + health
// (dot-1271: unauth, hằng số { ok, app, port }, không đọc session/DB/env;
// khóa riêng bên dưới). Thêm ngoại lệ mới phải sửa test này có chủ đích.
const EXEMPT = new Set([
  'auth/login/route.ts',
  // A093 GetWebClientIp anonymous đúng gốc [HandlerLogin], chỉ echo
  // IP caller, middleware exempt /api/auth/* (thêm trước dot-2555,
  // lock này chưa cập nhật — dot-2555 recount thật).
  'auth/client-ip/route.ts',
  // A096 ReturnSSOHome kiểu logout: hủy phiên + redirect, không
  // 401 theo thiết kế (thêm trước dot-2555, lock chưa cập nhật).
  'auth/return-sso-home/route.ts',
  'auth/logout/route.ts',
  'auth/sso-adopt/route.ts',
  'health/route.ts',
  // dot-2555: legacy-redirect unauth như health — chỉ re-resolve
  // bảng legacy, trả 307 tương đối/404, không session/data/upstream.
  'legacy-redirect/route.ts',
]);

function listRoutes(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listRoutes(full));
    else if (entry.name === 'route.ts') out.push(relative(apiRoot, full));
  }
  return out.sort();
}

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};

function reqWithSession(
  path: string,
  init: NonNullable<ConstructorParameters<typeof NextRequest>[1]> = {},
): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3533${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string> | undefined), cookie: `${SESSION_COOKIE}=${id}` },
  });
}

describe('dot516 quét tĩnh mọi BFF route', () => {
  const routes = listRoutes(apiRoot);

  it('đúng 41 route (39 + 2 route in dot-2769/dot-2775), miễn trừ đúng login/logout/sso-adopt/health/legacy-redirect/client-ip', () => {
    // Mẫu 3 S5 (nền ddef155e1): 39 -> 41 do print/bieu-mau
    // (dot-2769) + print/bhyt-xml-mau (dot-2775), cả hai đều
    // getOrAdoptSession + 401 như route thường (khóa tĩnh dưới).
    expect(routes).toHaveLength(41);
    expect(routes).toContain('print/bieu-mau/route.ts');
    expect(routes).toContain('print/bhyt-xml-mau/route.ts');
    for (const exempt of EXEMPT) expect(routes).toContain(exempt);
    // dot-1998 prune có chủ đích, không được hồi sinh route 503 chết.
    for (const pruned of ['clients-data/route.ts', 'hosp/organize/route.ts', 'hosp/staff/route.ts']) {
      expect(routes).not.toContain(pruned);
    }
  });

  it('mọi route không miễn trừ đều có session guard + đường 401', () => {
    const guardRe =
      // dot-2416: getOrAdoptSession là guard tương đương getSession
      // (BFF sống hoặc adopt từ SSO còn sống, SSO chết vẫn 401).
      /(getSession|getOrAdoptSession|getCatalogOperator|getUsersOperator|getStaffOperator|baseContextFromSession)\(|baseBff(Get|Post)/;
    for (const route of routes) {
      if (EXEMPT.has(route)) continue;
      const src = readFileSync(join(apiRoot, route), 'utf8');
      expect(guardRe.test(src), route).toBe(true);
      const has401 =
        src.includes('401') ||
        /(catalog|users|staff)Unauthorized\(\)/.test(src) ||
        src.includes('baseBff');
      expect(has401, route).toBe(true);
    }
  });

  it('guard đứng trước mọi parse tham số/body/params trong từng route', () => {
    const guardRe =
      /(getSession|getOrAdoptSession|getCatalogOperator|getUsersOperator|getStaffOperator|baseContextFromSession)\(|baseBff(Get|Post)/;
    const parseRe =
      /req\.json\(|searchParams|await params|safeParse\(|parsePageParams\(|parseDictionaryQuery\(/;
    for (const route of routes) {
      if (EXEMPT.has(route)) continue;
      const src = readFileSync(join(apiRoot, route), 'utf8');
      const guardAt = src.search(guardRe);
      const parseAt = src.search(parseRe);
      expect(guardAt, route).toBeGreaterThanOrEqual(0);
      if (parseAt >= 0) expect(guardAt, route).toBeLessThan(parseAt);
    }
  });

  it('route miễn trừ không tự mint session ngoài login/sso-adopt', () => {
    const logout = readFileSync(join(apiRoot, 'auth/logout/route.ts'), 'utf8');
    expect(logout).toContain('destroySession');
    expect(logout).not.toContain('createSession');
    const login = readFileSync(join(apiRoot, 'auth/login/route.ts'), 'utf8');
    expect(login).toContain('checkPwd');
    expect(login).toContain('status: 400');
    expect(login).toContain('status: 401');
  });

  it('health (dot-1271): unauth hằng số {ok,app,port 3533}, không session/env/upstream', () => {
    const src = readFileSync(join(apiRoot, 'health/route.ts'), 'utf8');
    expect(src).toContain('export function GET()');
    expect(src).toContain("{ ok: true, app: 'web-base-hosp', port: 3533 }");
    // Unauth thật: không session/cookie/query/env/upstream, không 401-guard giả.
    expect(src).not.toMatch(/getSession|SESSION_COOKIE|cookies|searchParams|process\.env|fetch\(/);
    expect(src).not.toContain('{ status: 401 }');
    expect(src).not.toContain('createSession');
  });
});

describe('dot516 middleware lớp 1', () => {
  it('API không cookie session -> 401 JSON, không rewrite login', async () => {
    const res = middleware(new NextRequest('http://127.0.0.1:3533/api/base?action=X_Y'));
    expect(res.status).toBe(401);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(false);
  });

  it('page không session, không cookie SSO -> handler 307 /login?next (dot-3054 pilot 95)', () => {
    const res = middleware(new NextRequest('http://127.0.0.1:3533/to-chuc'));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/legacy-redirect');
    expect(res.headers.get('x-middleware-request-x-guest-login-next')).toBe('/to-chuc');
  });

  it('page không session nhưng có cookie SSO -> rewrite sso-adopt kèm next', () => {
    const res = middleware(
      new NextRequest('http://127.0.0.1:3533/to-chuc', {
        headers: { cookie: `${SSO_COOKIE}=guid-1` },
      }),
    );
    const rewrite = res.headers.get('x-middleware-rewrite') ?? '';
    expect(rewrite).toContain('/api/auth/sso-adopt');
    expect(decodeURIComponent(rewrite)).toContain('next=/to-chuc');
  });

  it('/login và /api/auth/* đi qua không cần session', () => {
    for (const path of ['/login', '/api/auth/login', '/api/auth/logout', '/api/auth/sso-adopt']) {
      const res = middleware(new NextRequest(`http://127.0.0.1:3533${path}`));
      expect(res.status, path).toBe(200);
      expect(res.headers.get('x-middleware-rewrite'), path).toBeNull();
    }
  });

  it('/api/health exempt canonical exact-match (dot-1271 + dot-2997): slash-cuối qua, prefix vẫn 401', () => {
    const ok = middleware(new NextRequest('http://127.0.0.1:3533/api/health'));
    expect(ok.status).toBe(200);
    expect(ok.headers.get('x-middleware-rewrite')).toBeNull();
    // dot-2997 chủ đích: phân loại theo canonical nên biến thể
    // slash-cuối /api/health/ giữ bề mặt exempt của dạng không
    // slash (rewrite nội bộ canonical), không 401 oan.
    const slash = middleware(new NextRequest('http://127.0.0.1:3533/api/health/'));
    expect(slash.status).toBe(200);
    expect(slash.headers.get('x-middleware-rewrite')).toContain('/api/health');
    // Ngoài slash-cuối, biến thể prefix/suffix không được exempt.
    for (const path of ['/api/health/extra', '/api/healthx']) {
      const res = middleware(new NextRequest(`http://127.0.0.1:3533${path}`));
      expect(res.status, path).toBe(401);
    }
    const mw = readFileSync(resolve(__dirname, '../../src/middleware.ts'), 'utf8');
    expect(mw).toContain("canonicalPath === '/api/health'");
    expect(mw).not.toContain("pathname.startsWith('/api/health')");
    expect(mw).not.toContain("canonicalPath.startsWith('/api/health')");
    // Các exempt cũ giữ nguyên, không nới guard khác nhân tiện health.
    expect(mw).toContain("canonicalPath === '/login'");
    expect(mw).toContain("pathname.startsWith('/api/auth/')");
  });

  it('có cookie session (dù chưa validate ở lớp 1) -> đi qua, lớp 2 validate', () => {
    const res = middleware(
      new NextRequest('http://127.0.0.1:3533/api/menu', {
        headers: { cookie: `${SESSION_COOKIE}=bat-ky` },
      }),
    );
    expect(res.status).toBe(200);
  });
});

describe('dot516 session TTL/cookie', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('tên cookie riêng của cổng Base HOSP + cookie SSO đúng hợp đồng', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_base_hosp');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
  });

  it('TTL 30 phút, sliding khi dùng, hết hạn thì null, destroy thì null', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T10:00:00'));
    const { id, expiresAt } = createSession(operator);
    expect(expiresAt - Date.now()).toBe(30 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('000000');

    vi.setSystemTime(new Date('2026-12-19T10:29:00'));
    expect(getSession(id)).not.toBeNull(); // chạm -> gia hạn trượt
    vi.setSystemTime(new Date('2026-12-19T10:58:00'));
    expect(getSession(id)).not.toBeNull();
    vi.setSystemTime(new Date('2026-12-19T11:29:00'));
    expect(getSession(id)).toBeNull(); // quá 30 phút không chạm

    const second = createSession(operator);
    destroySession(second.id);
    expect(getSession(second.id)).toBeNull();
    expect(getSession(undefined)).toBeNull();
    expect(getSession(null)).toBeNull();
    expect(getSession('khong-ton-tai')).toBeNull();
  });

  it('cookie header HttpOnly/SameSite=Lax/Path=/, Secure chỉ production', () => {
    const { id, expiresAt } = createSession(operator);
    vi.stubEnv('NODE_ENV', 'test');
    const dev = sessionCookieHeader(id, expiresAt);
    expect(dev).toContain(`${SESSION_COOKIE}=${id}`);
    expect(dev).toContain('HttpOnly');
    expect(dev).toContain('SameSite=Lax');
    expect(dev).toContain('Path=/');
    expect(dev).not.toContain('Secure');
    const maxAge = Number(/Max-Age=(\d+)/.exec(dev)?.[1]);
    expect(maxAge).toBeGreaterThan(1700);
    expect(maxAge).toBeLessThanOrEqual(1800);

    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');

    const cleared = clearSessionCookieHeader();
    expect(cleared).toContain(`${SESSION_COOKIE}=;`);
    expect(cleared).toContain('Max-Age=0');
    expect(cleared).toContain('HttpOnly');
  });
});

describe('dot516 /api/base 401 thắng allowlist/parse', () => {
  it('GET chưa login + action ngoài allowlist -> 401 (không phải 403)', async () => {
    const res = await baseBffGet(
      new NextRequest('http://127.0.0.1:3533/api/base?action=KhongCo_ActionNay'),
    );
    expect(res.status).toBe(401);
  });

  it('GET chưa login + action hợp lệ -> vẫn 401, không gọi upstream', async () => {
    const res = await baseBffGet(
      new NextRequest('http://127.0.0.1:3533/api/base?action=Organize_GetGridJson'),
    );
    expect(res.status).toBe(401);
  });

  it('POST chưa login + body hỏng -> 401 (không phải 400)', async () => {
    const res = await baseBffPost(
      new NextRequest('http://127.0.0.1:3533/api/base', { method: 'POST', body: '{hong' }),
    );
    expect(res.status).toBe(401);
  });

  it('POST chưa login + body mảng/action lạ -> 401', async () => {
    const arr = await baseBffPost(
      new NextRequest('http://127.0.0.1:3533/api/base', {
        method: 'POST',
        body: JSON.stringify([{ action: 'Organize_SubmitForm' }]),
      }),
    );
    expect(arr.status).toBe(401);
    const unknown = await baseBffPost(
      new NextRequest('http://127.0.0.1:3533/api/base', {
        method: 'POST',
        body: JSON.stringify({ action: 'KhongCo_ActionNay' }),
      }),
    );
    expect(unknown.status).toBe(401);
  });

  it('POST đã login + body hỏng/không phải object -> 400', async () => {
    const broken = await baseBffPost(reqWithSession('/api/base', { method: 'POST', body: '{hong' }));
    expect(broken.status).toBe(400);
    const arr = await baseBffPost(
      reqWithSession('/api/base', { method: 'POST', body: JSON.stringify([1, 2]) }),
    );
    expect(arr.status).toBe(400);
    const str = await baseBffPost(
      reqWithSession('/api/base', { method: 'POST', body: JSON.stringify('chuoi') }),
    );
    expect(str.status).toBe(400);
  });

  it('baseContextFromSession: identity/org từ session, thiếu org fail-closed (dot-2405 D3)', () => {
    expect(baseContextFromSession(new NextRequest('http://127.0.0.1:3533/api/base'))).toBeNull();
    const ctx = baseContextFromSession(reqWithSession('/api/base'));
    expect(ctx?.identity).toEqual({ userCode: '000000', userName: 'Quan tri vien' });
    expect(ctx?.organizeId).toBe('org-top'); // topOrganizeId trước organizeId

    const { id } = createSession({ userId: 'u2', userCode: '000001', userName: 'B' });
    const fallback = baseContextFromSession(
      new NextRequest('http://127.0.0.1:3533/api/base', {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(fallback).toBeNull(); // dot-2405: không fallback org demo
  });
});
