import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as parityPOST } from '@/app/api/or/parity/route';
import { SSO_COOKIE } from '@/lib/cookies';
import { findParityEndpoint, PARITY_ENDPOINTS } from '@/lib/or-parity-allowlist';
import { OR_TOKEN_TYPE, parityEnvelope, sanitizeParityParams } from '@/lib/or-api';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * dot-509 khóa tĩnh BFF OR parity allowlist/session (chỉ test, không đổi
 * production/auth; theo mẫu dot-506/507/508 nhưng đối chiếu code OR thật).
 * Bổ sung gap của or-parity-dot152 (allowlist lõi/envelope cơ bản), dot244
 * (sanitize đệ quy 1 case), dot464 (error mapping):
 * - Guard parity: không/bogus/đã hủy session -> 401 trước cả parse body,
 *   KHÔNG gọi OR.API (callParity mock; endpoint cấm chỉ assert BFF chặn
 *   403 tại chỗ, không probe upstream).
 * - Allowlist exact-match (65 endpoint thật): ngoài list / sai case /
 *   trailing slash / query / path-injection -> 403; body sai schema -> 400.
 * - Identity: đủ 10 khóa identity/envelope mọi case + lồng nhau bị strip;
 *   Token/TokenType "OR"/Timestamp/OrganizeId/TopOrganizeId/UserCode/rygh
 *   từ server/session, envelope không có AppId.
 * - Session: TTL 30 phút sliding, destroy, cookie HttpOnly/SameSite=Lax.
 * - Khóa tĩnh: mọi BFF route (trừ 3 entry login/logout/sso-adopt) phải có
 *   session guard + 401, kể cả route dùng helper lib (users/charge/staff)
 *   — thêm route mới quên guard là test đỏ.
 * Mock callParity, không fetch/token thật, không secret (org/user giả lập).
 * Carry ngoài allowed (không khóa thành expected): sanitize không đệ quy
 * mảng-lồng-mảng; envelope fallback org demo khi session thiếu org;
 * stripSensitive case-sensitive.
 */

const mockCallParity = vi.hoisted(() => vi.fn());
vi.mock('@/lib/or-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/or-api')>();
  return { ...mod, callParity: mockCallParity };
});

const ORG = '00000000-0000-4000-8000-000000000509';
const TOP_ORG = '00000000-0000-4000-8000-000000000510';
const OPERATOR = {
  userId: 'dot509-user',
  userCode: 'dot509-op',
  organizeId: ORG,
  topOrganizeId: TOP_ORG,
};
const VALID_ENDPOINT = '/api/OpRoom/GetGridList';

beforeEach(() => {
  mockCallParity.mockReset();
  mockCallParity.mockResolvedValue({ rows: [{ roomCode: 'P509' }], total: 1 });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

function parityRequest(body: unknown, cookieId?: string, ssoToken?: string) {
  const cookies = [
    ...(cookieId ? [`${SESSION_COOKIE}=${cookieId}`] : []),
    ...(ssoToken ? [`${SSO_COOKIE}=${ssoToken}`] : []),
  ];
  return new NextRequest('http://127.0.0.1/api/or/parity', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(cookies.length ? { cookie: cookies.join('; ') } : {}),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('dot-509 session guard parity route', () => {
  it('không cookie -> 401 và không gọi OR.API', async () => {
    const res = await parityPOST(parityRequest({ endpoint: VALID_ENDPOINT, params: {} }));
    expect(res.status).toBe(401);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('cookie bogus -> 401 và không gọi OR.API', async () => {
    const res = await parityPOST(
      parityRequest({ endpoint: VALID_ENDPOINT, params: {} }, 'khong-ton-tai'),
    );
    expect(res.status).toBe(401);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('session đã destroy (logout) -> 401', async () => {
    const { id } = createSession(OPERATOR);
    destroySession(id);
    const res = await parityPOST(parityRequest({ endpoint: VALID_ENDPOINT, params: {} }, id));
    expect(res.status).toBe(401);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('guard chạy trước body/allowlist: chưa login + JSON hỏng/endpoint lạ vẫn 401', async () => {
    expect((await parityPOST(parityRequest('{khong-phai-json'))).status).toBe(401);
    const res = await parityPOST(parityRequest({ endpoint: '/api/Admin/Delete', params: {} }));
    expect(res.status).toBe(401);
    expect(mockCallParity).not.toHaveBeenCalled();
  });
});

describe('dot-509 allowlist + body schema parity', () => {
  it.each([
    ['ngoài allowlist', '/api/OpRoom/GetSecretList'],
    ['sai case', VALID_ENDPOINT.toLowerCase()],
    ['trailing slash', `${VALID_ENDPOINT}/`],
    ['kèm query', `${VALID_ENDPOINT}?x=1`],
    ['path-injection ..', `${VALID_ENDPOINT}/../DeleteData`],
    ['thiếu tiền tố /api', 'OpRoom/GetGridList'],
    ['URL tuyệt đối', `http://127.0.0.1${VALID_ENDPOINT}`],
    // Endpoint cấm sinh mã: chỉ assert BFF chặn tại chỗ (mock không được
    // gọi), tuyệt đối không probe upstream.
    ['endpoint cấm sinh mã duy nhất', '/api/Common/GetNewFieldUniqueValueDB'],
  ])('%s -> 403 và không gọi OR.API', async (_label, endpoint) => {
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(parityRequest({ endpoint, params: {} }, id));
    expect(res.status).toBe(403);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it.each([
    ['thiếu endpoint', { params: {} }],
    ['endpoint rỗng', { endpoint: '', params: {} }],
    ['endpoint non-string', { endpoint: 123, params: {} }],
    ['endpoint null', { endpoint: null, params: {} }],
    ['params mảng', { endpoint: VALID_ENDPOINT, params: [{ OrganizeId: 'x' }] }],
    ['params chuỗi', { endpoint: VALID_ENDPOINT, params: 'OrganizeId=x' }],
    ['params null', { endpoint: VALID_ENDPOINT, params: null }],
  ])('%s -> 400 và không gọi OR.API', async (_label, body) => {
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(parityRequest(body, id));
    expect(res.status).toBe(400);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('JSON hỏng khi đã login -> 400, không gọi OR.API', async () => {
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(parityRequest('{khong-phai-json', id));
    expect(res.status).toBe(400);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('endpoint hợp lệ -> 200, identity từ session, SSO cookie forward, params mặc định {}', async () => {
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(
      parityRequest({ endpoint: VALID_ENDPOINT }, id, 'sso-token-gia-lap'),
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ok: true,
      data: { rows: [{ roomCode: 'P509' }], total: 1 },
    });
    expect(mockCallParity).toHaveBeenCalledTimes(1);
    expect(mockCallParity).toHaveBeenCalledWith(
      { organizeId: ORG, topOrganizeId: TOP_ORG, userCode: OPERATOR.userCode },
      VALID_ENDPOINT,
      {},
      'sso-token-gia-lap',
    );
  });

  it('khóa thừa top-level (OrganizeId client tự khai) bị zod bỏ, không tới callParity', async () => {
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(
      parityRequest({ endpoint: VALID_ENDPOINT, OrganizeId: 'org-gia-mao' }, id),
    );
    expect(res.status).toBe(200);
    expect(mockCallParity).toHaveBeenCalledWith(
      { organizeId: ORG, topOrganizeId: TOP_ORG, userCode: OPERATOR.userCode },
      VALID_ENDPOINT,
      {},
      undefined,
    );
  });

  it('session thiếu organizeId -> organizeId lùi về topOrganizeId', async () => {
    const { id } = createSession({ userCode: OPERATOR.userCode, topOrganizeId: TOP_ORG });
    const res = await parityPOST(parityRequest({ endpoint: VALID_ENDPOINT, params: {} }, id));
    expect(res.status).toBe(200);
    expect(mockCallParity).toHaveBeenCalledWith(
      { organizeId: TOP_ORG, topOrganizeId: TOP_ORG, userCode: OPERATOR.userCode },
      VALID_ENDPOINT,
      {},
      undefined,
    );
  });

  it('65 endpoint đúng format path an toàn, không trùng cả khi bỏ case, không endpoint cấm', () => {
    expect(PARITY_ENDPOINTS.length).toBeGreaterThanOrEqual(65);
    for (const e of PARITY_ENDPOINTS) {
      expect(e.path).toMatch(/^\/api\/[A-Za-z0-9_]+\/[A-Za-z0-9_]+$/);
      expect(e.path).not.toContain('GetNewFieldUniqueValue');
      expect(e.path).not.toContain('SystemManage');
    }
    const lowered = PARITY_ENDPOINTS.map((e) => e.path.toLowerCase());
    expect(new Set(lowered).size).toBe(PARITY_ENDPOINTS.length);
    expect(findParityEndpoint(VALID_ENDPOINT)).not.toBeUndefined();
    expect(findParityEndpoint(`${VALID_ENDPOINT} `)).toBeUndefined();
    expect(findParityEndpoint('/api/Common/GetNewFieldUniqueValueDB')).toBeUndefined();
  });
});

describe('dot-509 sanitize identity + envelope', () => {
  it('đủ 10 khóa identity/envelope mọi case + lồng object/mảng bị strip', () => {
    expect(
      sanitizeParityParams({
        AppId: 'AppKhac',
        TOKEN: 'token-gia-mao',
        TokenType: 'PDS',
        Timestamp: '2000-01-01T00:00:00',
        OrganizeId: 'org-gia-mao',
        TOPORGANIZEID: 'org-gia-mao',
        UserCode: 'hacker',
        rygh: 'hacker',
        CreatorCode: 'hacker',
        lastModifierCode: 'hacker',
        keyword: 'phong-mo',
        entity: { ORGANIZEID: 'org-gia-mao', usercode: 'hacker', sl: 0, daXep: false },
        list: [{ AppId: 'AppKhac', token: 'gia-mao', tien: 0 }],
      }),
    ).toEqual({
      keyword: 'phong-mo',
      entity: { sl: 0, daXep: false },
      list: [{ tien: 0 }],
    });
  });

  it('giữ null/rỗng/0/false (dữ liệu nghiệp vụ)', () => {
    expect(
      sanitizeParityParams({
        a: null,
        b: '',
        c: 0,
        d: false,
        nested: { e: null, f: '', g: 0, h: false },
      }),
    ).toEqual({ a: null, b: '', c: 0, d: false, nested: { e: null, f: '', g: 0, h: false } });
  });

  it('envelope: Token/TokenType OR/Timestamp server + identity session thắng params client, không AppId', () => {
    const env = parityEnvelope(
      { organizeId: ORG, topOrganizeId: TOP_ORG, userCode: OPERATOR.userCode },
      'token-server-gia-lap',
      {
        AppId: 'AppKhac',
        Token: 'token-gia-mao',
        TokenType: 'PDS',
        Timestamp: '2000-01-01T00:00:00',
        OrganizeId: 'org-gia-mao',
        TopOrganizeId: 'org-gia-mao',
        UserCode: 'hacker',
        rygh: 'hacker',
        CreatorCode: 'hacker',
        keyword: 'phong-mo',
      },
    );
    expect(OR_TOKEN_TYPE).toBe('OR');
    expect(env.Token).toBe('token-server-gia-lap');
    expect(env.TokenType).toBe('OR');
    expect(env.OrganizeId).toBe(ORG);
    expect(env.TopOrganizeId).toBe(TOP_ORG);
    expect(env.UserCode).toBe(OPERATOR.userCode);
    expect(env.rygh).toBe(OPERATOR.userCode);
    expect(env.keyword).toBe('phong-mo');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(env.Timestamp).not.toBe('2000-01-01T00:00:00');
    expect('AppId' in env).toBe(false);
    expect('CreatorCode' in env).toBe(false);
  });

  it('envelope thiếu topOrganizeId -> TopOrganizeId lùi về organizeId của session', () => {
    const env = parityEnvelope(
      { organizeId: ORG, userCode: OPERATOR.userCode },
      'token-server-gia-lap',
    );
    expect(env.OrganizeId).toBe(ORG);
    expect(env.TopOrganizeId).toBe(ORG);
  });
});

describe('dot-509 session TTL/cookie', () => {
  it('hết hạn sau 30 phút không hoạt động; hoạt động thì sliding gia hạn', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T00:00:00Z'));
    const { id } = createSession(OPERATOR);
    vi.setSystemTime(new Date('2026-12-19T00:29:00Z'));
    expect(getSession(id)?.userCode).toBe(OPERATOR.userCode); // sliding -> hạn 00:59
    vi.setSystemTime(new Date('2026-12-19T00:58:00Z'));
    expect(getSession(id)?.userCode).toBe(OPERATOR.userCode); // sliding -> hạn 01:28
    vi.setSystemTime(new Date('2026-12-19T01:29:00Z'));
    expect(getSession(id)).toBeNull();
    expect(getSession(undefined)).toBeNull();
    expect(getSession(null)).toBeNull();
    expect(getSession('')).toBeNull();
  });

  it('cookie session riêng cổng OR, HttpOnly/SameSite=Lax/Path=/, Secure ở production, clear Max-Age=0', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_or');
    const header = sessionCookieHeader('sid-dot509', Date.now() + 30 * 60 * 1000);
    expect(header).toContain('ohis_next_session_or=sid-dot509');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toMatch(/Max-Age=(179\d|1800)\b/);
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid-dot509', Date.now() + 30 * 60 * 1000)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('Max-Age=0');
    expect(clearSessionCookieHeader()).toContain('HttpOnly');
  });
});

describe('dot-509 khóa tĩnh mọi BFF route OR', () => {
  // Entry không guard 401: login (tạo session), logout (hủy session),
  // sso-adopt (nhận phiên SSO, redirect), health (dot-1266: unauth, hằng số
  // { ok, app, port }, không đọc session/DB/env). Thêm exempt mới phải sửa
  // test này có chủ đích — đó là điểm khóa.
  const ENTRY_EXEMPT = new Set([
    'auth/login/route.ts',
    'auth/logout/route.ts',
    'auth/sso-adopt/route.ts',
    'health/route.ts',
  ]);
  // Route dùng helper lib thay vì getSession trực tiếp (đã đối chiếu:
  // users.ts/charge-items.ts/staff.ts đều getSession + status 401 thật,
  // khóa thêm ở test dưới để helper không bị làm yếu lén).
  const GUARD_RE =
    /getSession\(|getUsersOperator\(|getChargeOperator\(|getStaffOperator\(/;
  const UNAUTHORIZED_RE =
    /status: 401|usersUnauthorized\(|chargeUnauthorized\(|staffUnauthorized\(/;

  function walkRoutes(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walkRoutes(p, out);
      else if (name === 'route.ts') out.push(p);
    }
    return out;
  }

  it('route ngoài exempt đều có session guard + 401; sso-adopt vẫn check session', () => {
    const apiDir = join(process.cwd(), 'src', 'app', 'api');
    const routes = walkRoutes(apiDir);
    expect(routes.length).toBeGreaterThanOrEqual(14);
    const violations: string[] = [];
    for (const file of routes) {
      const rel = relative(apiDir, file);
      const src = readFileSync(file, 'utf8');
      const hasGuard = GUARD_RE.test(src);
      const has401 = UNAUTHORIZED_RE.test(src);
      if (rel === 'auth/sso-adopt/route.ts' && !hasGuard) violations.push(`${rel}: thiếu getSession`);
      if (ENTRY_EXEMPT.has(rel)) continue;
      if (!hasGuard) violations.push(`${rel}: thiếu session guard`);
      if (!has401) violations.push(`${rel}: thiếu 401`);
    }
    expect(violations).toEqual([]);
  });

  it('helper guard lib (users/charge-items/staff) vẫn là getSession + 401 thật', () => {
    for (const lib of ['users.ts', 'charge-items.ts', 'staff.ts']) {
      const src = readFileSync(join(process.cwd(), 'src', 'lib', lib), 'utf8');
      expect(src, lib).toContain('return getSession(req.cookies.get(SESSION_COOKIE)?.value);');
      expect(src, lib).toContain('{ status: 401 }');
    }
  });

  it('parity route: thứ tự guard 401 -> schema 400 -> allowlist 403 -> callParity, identity từ operator', () => {
    const src = readFileSync(
      join(process.cwd(), 'src', 'app', 'api', 'or', 'parity', 'route.ts'),
      'utf8',
    );
    const guardAt = src.indexOf('status: 401');
    const schemaAt = src.indexOf('status: 400');
    const allowlistAt = src.indexOf('status: 403');
    const callAt = src.indexOf('await callParity(');
    expect(guardAt).toBeGreaterThanOrEqual(0);
    expect(schemaAt).toBeGreaterThan(guardAt);
    expect(allowlistAt).toBeGreaterThan(schemaAt);
    expect(callAt).toBeGreaterThan(allowlistAt);
    // dot-1982: needle cũ 'operator.organizeId ?? ...' stale sau
    // dot-1750 trim-pick (org toàn khoảng trắng không che org thật)
    // + dot-1833 trim userCode; identity vẫn chỉ từ session operator.
    expect(src).toContain(
      'organizeId: operator.organizeId?.trim() || operator.topOrganizeId?.trim() || undefined',
    );
    expect(src).toContain(
      'topOrganizeId: operator.topOrganizeId?.trim() || operator.organizeId?.trim() || undefined',
    );
    expect(src).toContain('userCode: operator.userCode?.trim() || undefined');
  });
});
