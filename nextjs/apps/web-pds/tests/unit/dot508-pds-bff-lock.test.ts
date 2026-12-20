import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as parityPOST } from '@/app/api/pds/parity/route';
import { SSO_COOKIE } from '@/lib/cookies';
import { findParityEndpoint, PARITY_ENDPOINTS } from '@/lib/pds-parity-allowlist';
import { parityEnvelope, sanitizeParityParams } from '@/lib/pds-parity';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * dot-508 khóa tĩnh BFF PDS parity allowlist/session (chỉ test, không đổi
 * production/auth/#106). Bổ sung gap của pds-parity-dot150 (envelope/allowlist
 * cơ bản), dot244 (sanitize đệ quy 1 case), dot465 (error mapping):
 * - Guard parity: không/bogus/đã hủy session -> 401 trước cả parse body,
 *   KHÔNG gọi PDS.API (callParity mock).
 * - Allowlist exact-match: ngoài list / sai case / trailing slash / query /
 *   path-injection -> 403; body sai schema -> 400; đều không gọi upstream.
 * - Identity: đủ 10 khóa identity/envelope mọi case + lồng nhau bị strip;
 *   OrganizeId/TopOrganizeId/UserCode/AppId/Timestamp từ session/server.
 * - Session: TTL 30 phút sliding, destroy, cookie HttpOnly/SameSite=Lax.
 * - #106: đường token AppId "PDS" -> "API.Manage" khóa tĩnh, không đổi lén
 *   khi chưa có quyết user về friend row His.NextJS->PDS.
 * - Khóa tĩnh: mọi BFF route (trừ 3 entry login/logout/sso-adopt và health
 *   dot-1277 unauth hằng số) phải có session guard + 401 — thêm route mới
 *   quên guard là test đỏ.
 * Mock callParity, không fetch/token thật, không secret (org/user giả lập).
 */

const mockCallParity = vi.hoisted(() => vi.fn());
vi.mock('@/lib/pds-parity', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/pds-parity')>();
  return { ...mod, callParity: mockCallParity };
});

const ORG = '00000000-0000-4000-8000-000000000508';
const TOP_ORG = '00000000-0000-4000-8000-000000000509';
const OPERATOR = {
  userId: 'dot508-user',
  userCode: 'dot508-op',
  organizeId: ORG,
  topOrganizeId: TOP_ORG,
};
const VALID_ENDPOINT = '/api/AntibioticType/SelectGridList';

beforeEach(() => {
  mockCallParity.mockReset();
  mockCallParity.mockResolvedValue([{ ypCode: 'YP508' }]);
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
  return new NextRequest('http://127.0.0.1/api/pds/parity', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(cookies.length ? { cookie: cookies.join('; ') } : {}),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('dot-508 session guard parity route', () => {
  it('không cookie -> 401 và không gọi PDS.API', async () => {
    const res = await parityPOST(parityRequest({ endpoint: VALID_ENDPOINT, params: {} }));
    expect(res.status).toBe(401);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('cookie bogus -> 401 và không gọi PDS.API', async () => {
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

describe('dot-508 allowlist + body schema parity', () => {
  it.each([
    ['ngoài allowlist', '/api/Stock/query'],
    ['sai case', VALID_ENDPOINT.toLowerCase()],
    ['trailing slash', `${VALID_ENDPOINT}/`],
    ['kèm query', `${VALID_ENDPOINT}?x=1`],
    ['path-injection ..', `${VALID_ENDPOINT}/../DeleteData`],
    ['thiếu tiền tố /api', 'AntibioticType/SelectGridList'],
    ['URL tuyệt đối', `http://127.0.0.1${VALID_ENDPOINT}`],
  ])('%s -> 403 và không gọi PDS.API', async (_label, endpoint) => {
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
  ])('%s -> 400 và không gọi PDS.API', async (_label, body) => {
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(parityRequest(body, id));
    expect(res.status).toBe(400);
    expect(mockCallParity).not.toHaveBeenCalled();
  });

  it('JSON hỏng khi đã login -> 400, không gọi PDS.API', async () => {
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
    await expect(res.json()).resolves.toEqual({ ok: true, data: [{ ypCode: 'YP508' }] });
    expect(mockCallParity).toHaveBeenCalledTimes(1);
    expect(mockCallParity).toHaveBeenCalledWith(
      { organizeId: ORG, topOrganizeId: TOP_ORG, userCode: OPERATOR.userCode, userId: OPERATOR.userId },
      VALID_ENDPOINT,
      {},
      'sso-token-gia-lap',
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

  it('mọi endpoint đúng format path an toàn, không trùng cả khi bỏ case, không co danh sách', () => {
    expect(PARITY_ENDPOINTS.length).toBeGreaterThanOrEqual(194);
    for (const e of PARITY_ENDPOINTS) {
      expect(e.path).toMatch(/^\/api\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/);
    }
    const lowered = PARITY_ENDPOINTS.map((e) => e.path.toLowerCase());
    expect(new Set(lowered).size).toBe(PARITY_ENDPOINTS.length);
    expect(findParityEndpoint(VALID_ENDPOINT)).not.toBeNull();
    expect(findParityEndpoint(`${VALID_ENDPOINT} `)).toBeNull();
  });
});

describe('dot-508 sanitize identity + envelope', () => {
  it('đủ 10 khóa identity/envelope mọi case + lồng object/mảng bị strip', () => {
    expect(
      sanitizeParityParams({
        AppId: 'AppKhac',
        TOKEN: 'gia-mao',
        TokenType: 'PDS',
        Timestamp: '2000-01-01 00:00:00',
        OrganizeId: 'org-gia-mao',
        TOPORGANIZEID: 'org-gia-mao',
        UserCode: 'hacker',
        rygh: 'hacker',
        CreatorCode: 'hacker',
        lastModifierCode: 'hacker',
        keyword: 'paracetamol',
        entity: { ORGANIZEID: 'org-gia-mao', usercode: 'hacker', sl: 0, daPhat: false },
        list: [{ AppId: 'AppKhac', token: 'gia-mao', tien: 0 }],
      }),
    ).toEqual({
      keyword: 'paracetamol',
      entity: { sl: 0, daPhat: false },
      list: [{ tien: 0 }],
    });
  });

  it('giữ null/rỗng/0/false (dữ liệu nghiệp vụ, khác Sett không strip theo rỗng)', () => {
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

  it('envelope: identity session thắng params client, AppId PDS, không TokenType/token', () => {
    const env = parityEnvelope(
      { organizeId: ORG, topOrganizeId: TOP_ORG, userCode: OPERATOR.userCode },
      {
        AppId: 'AppKhac',
        OrganizeId: 'org-gia-mao',
        TopOrganizeId: 'org-gia-mao',
        UserCode: 'hacker',
        TokenType: 'PDS',
        token: 'gia-mao',
        Timestamp: '2000-01-01 00:00:00',
        keyword: 'paracetamol',
      },
    );
    expect(env.AppId).toBe('PDS');
    expect(env.OrganizeId).toBe(ORG);
    expect(env.TopOrganizeId).toBe(TOP_ORG);
    expect(env.UserCode).toBe(OPERATOR.userCode);
    expect(env.keyword).toBe('paracetamol');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(env.Timestamp).not.toBe('2000-01-01 00:00:00');
    expect('TokenType' in env).toBe(false);
    expect('token' in env).toBe(false);
  });
});

describe('dot-508 session TTL/cookie', () => {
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

  it('cookie session riêng cổng PDS, HttpOnly/SameSite=Lax/Path=/, Secure ở production, clear Max-Age=0', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_pds');
    const header = sessionCookieHeader('sid-dot508', Date.now() + 30 * 60 * 1000);
    expect(header).toContain('ohis_next_session_pds=sid-dot508');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toMatch(/Max-Age=(179\d|1800)\b/);
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid-dot508', Date.now() + 30 * 60 * 1000)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('Max-Age=0');
    expect(clearSessionCookieHeader()).toContain('HttpOnly');
  });
});

describe('dot-508 khóa tĩnh mọi BFF route PDS + #106', () => {
  // Entry không guard 401: login (tạo session), logout (hủy session),
  // sso-adopt (nhận phiên SSO, redirect), health (dot-1277: unauth,
  // hằng số { ok, app, port }, không đọc session/DB/env). Thêm exempt mới
  // phải sửa test này có chủ đích — đó là điểm khóa.
  const ENTRY_EXEMPT = new Set([
    'auth/login/route.ts',
    'auth/logout/route.ts',
    'auth/sso-adopt/route.ts',
    'health/route.ts',
  ]);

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
    // Inventory: comment cũ "20 + health = 21" đã stale (base V2.2
    // 6eb6d5f5e chỉ còn 19 route, test đỏ sẵn trước dot-2028);
    // dot-2028 thêm sso-admin/route.ts (GetRoleList đọc) = 20.
    expect(routes.length).toBeGreaterThanOrEqual(20);
    const violations: string[] = [];
    for (const file of routes) {
      const rel = relative(apiDir, file);
      const src = readFileSync(file, 'utf8');
      const hasGuard = /getSession\(|getUsersOperator\(/.test(src);
      const has401 = /status: 401|usersUnauthorized\(/.test(src);
      if (rel === 'auth/sso-adopt/route.ts' && !hasGuard) violations.push(`${rel}: thiếu getSession`);
      if (ENTRY_EXEMPT.has(rel)) continue;
      if (!hasGuard) violations.push(`${rel}: thiếu session guard`);
      if (!has401) violations.push(`${rel}: thiếu 401`);
    }
    expect(violations).toEqual([]);
  });

  it('parity route: thứ tự guard 401 -> schema 400 -> allowlist 403 -> callParity, identity từ operator', () => {
    const src = readFileSync(
      join(process.cwd(), 'src', 'app', 'api', 'pds', 'parity', 'route.ts'),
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
    expect(src).toContain('operator.organizeId ?? operator.topOrganizeId');
    expect(src).toContain('operator.userCode');
  });

  it('#106: đường token giữ AppId PDS -> API.Manage, chưa đổi khi chưa có quyết user', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'lib', 'pds-api.ts'), 'utf8');
    expect(src).toContain("export const PDS_APP_ID = 'PDS';");
    expect(src).toContain("export const MANAGE_TOKEN_TARGET = 'API.Manage';");
    expect(src).toContain('{ AppId: PDS_APP_ID, Data: MANAGE_TOKEN_TARGET }');
  });
});
