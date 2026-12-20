import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as parityPOST } from '@/app/api/sett/parity/route';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import { SETT_PARITY_ACTIONS, sanitizeParityParams } from '@/lib/sett-parity';

/**
 * dot-507 khóa tĩnh BFF Sett parity allowlist/session (chỉ test, không đổi
 * production/auth/F-API-01/money). Bổ sung gap của sett-parity.test (415/strip
 * cơ bản), dot244 (sanitize đệ quy), dot469 (error mapping):
 * - Guard parity: không/bogus/đã hủy session -> 401, KHÔNG gọi Sett.API.
 * - Allowlist: ngoài list / sai case / non-string / thiếu -> 403, không fetch.
 * - Identity end-to-end: params client khai OrganizeId/user/AppId/... bị strip
 *   khỏi body gửi Sett.API; OrganizeId/user lấy từ session, AppId cố định.
 * - Session: TTL 30 phút sliding, destroy, cookie HttpOnly/SameSite=Lax.
 * - Khóa tĩnh: mọi BFF route (trừ 3 entry login/logout/sso-adopt và health
 *   dot-1275 unauth hằng số) phải có session guard + 401 — thêm route mới
 *   quên guard là test đỏ.
 * Mock fetch, không gọi Sett.API thật, không secret (org/user giả lập).
 */

const ORG = '00000000-0000-4000-8000-000000000507';
const OPERATOR = { userId: 'dot507-user', userCode: 'dot507-op', topOrganizeId: ORG };
const VALID_ACTION = 'OutpatientReg_GetRegListJson';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function parityRequest(body: unknown, cookieId?: string) {
  return new NextRequest('http://127.0.0.1/api/sett/parity', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(cookieId ? { cookie: `${SESSION_COOKIE}=${cookieId}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

function mockFetchCapture() {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation((async (
    url: unknown,
    init?: { body?: unknown },
  ) => {
    calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return { ok: true, status: 200, json: async () => ({ code: 10000, msg: '', data: [] }) };
  }) as unknown as typeof fetch);
  return calls;
}

describe('dot-507 session guard parity route', () => {
  it('không cookie -> 401 và không gọi Sett.API', async () => {
    const calls = mockFetchCapture();
    const res = await parityPOST(parityRequest({ action: VALID_ACTION, params: {} }));
    expect(res.status).toBe(401);
    expect(calls).toHaveLength(0);
  });

  it('cookie bogus -> 401 và không gọi Sett.API', async () => {
    const calls = mockFetchCapture();
    const res = await parityPOST(
      parityRequest({ action: VALID_ACTION, params: {} }, 'khong-ton-tai'),
    );
    expect(res.status).toBe(401);
    expect(calls).toHaveLength(0);
  });

  it('session đã destroy (logout) -> 401', async () => {
    const calls = mockFetchCapture();
    const { id } = createSession(OPERATOR);
    destroySession(id);
    const res = await parityPOST(parityRequest({ action: VALID_ACTION, params: {} }, id));
    expect(res.status).toBe(401);
    expect(calls).toHaveLength(0);
  });

  it('guard chạy trước allowlist: chưa login + action lạ vẫn 401 (không lộ allowlist)', async () => {
    const calls = mockFetchCapture();
    const res = await parityPOST(parityRequest({ action: 'KhongCo_ActionNay', params: {} }));
    expect(res.status).toBe(401);
    expect(calls).toHaveLength(0);
  });
});

describe('dot-507 allowlist parity', () => {
  it.each([
    ['ngoài allowlist', 'KhongCo_ActionNay'],
    ['sai case (lowercase)', VALID_ACTION.toLowerCase()],
    ['thêm hậu tố path', `${VALID_ACTION}/../Admin_Delete`],
    ['chuỗi rỗng', ''],
    ['non-string number', 123],
    ['non-string null', null],
    ['thiếu action', undefined],
  ])('%s -> 403 và không gọi Sett.API', async (_label, action) => {
    const calls = mockFetchCapture();
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(parityRequest({ action, params: {} }, id));
    expect(res.status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it('action trong allowlist -> 200, gọi đúng /api/Parity/<action>', async () => {
    const calls = mockFetchCapture();
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(parityRequest({ action: VALID_ACTION, params: {} }, id));
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(1);
    expect(calls[0].url.endsWith(`/api/Parity/${VALID_ACTION}`)).toBe(true);
    expect(calls[0].body.methodcode).toBe(VALID_ACTION);
  });

  it('mọi action đúng format an toàn cho path, không trùng cả khi bỏ case', () => {
    for (const action of SETT_PARITY_ACTIONS) {
      expect(action).toMatch(/^[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+$/);
    }
    const lowered = SETT_PARITY_ACTIONS.map((a) => a.toLowerCase());
    expect(new Set(lowered).size).toBe(SETT_PARITY_ACTIONS.length);
  });
});

describe('dot-507 sanitize identity end-to-end', () => {
  it('identity client khai bị strip khỏi body; OrganizeId/user từ session, AppId cố định', async () => {
    const calls = mockFetchCapture();
    const { id } = createSession(OPERATOR);
    const res = await parityPOST(
      parityRequest(
        {
          action: VALID_ACTION,
          params: {
            OrganizeId: 'org-gia-mao',
            TopOrganizeId: 'org-gia-mao',
            user: 'hacker',
            UserCode: 'hacker',
            CreatorCode: 'hacker',
            LastModifierCode: 'hacker',
            AppId: 'AppKhac',
            patid: '100000',
            entity: { ORGANIZEID: 'org-gia-mao', usercode: 'hacker', sl: 0, daThu: false },
            list: [{ AppId: 'AppKhac', tien: 0 }],
          },
        },
        id,
      ),
    );
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(1);
    expect(calls[0].body.AppId).toBe('Sett');
    expect(calls[0].body.OrganizeId).toBe(ORG);
    expect(calls[0].body.user).toBe(OPERATOR.userCode);
    // 0/false là dữ liệu nghiệp vụ (tiền/số lượng) — không được strip theo rỗng.
    expect(calls[0].body.paradata).toEqual({
      patid: '100000',
      entity: { sl: 0, daThu: false },
      list: [{ tien: 0 }],
    });
  });

  it('params không phải object (mảng/chuỗi) -> paradata rỗng, không crash, không identity', async () => {
    const calls = mockFetchCapture();
    const { id } = createSession(OPERATOR);
    for (const params of [[{ OrganizeId: 'x' }], 'OrganizeId=x', 42]) {
      const res = await parityPOST(parityRequest({ action: VALID_ACTION, params }, id));
      expect(res.status).toBe(200);
    }
    expect(calls).toHaveLength(3);
    for (const call of calls) expect(call.body.paradata).toEqual({});
  });

  it('sanitize bỏ null/undefined/rỗng nhưng giữ 0/false ở mọi độ sâu', () => {
    expect(
      sanitizeParityParams({
        a: null,
        b: undefined,
        c: '',
        d: 0,
        e: false,
        nested: { f: '', g: 0, h: false },
      }),
    ).toEqual({ d: 0, e: false, nested: { g: 0, h: false } });
  });
});

describe('dot-507 session TTL/cookie', () => {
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

  it('cookie session riêng cổng Sett, HttpOnly/SameSite=Lax/Path=/, clear Max-Age=0', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_sett');
    const header = sessionCookieHeader('sid-dot507', Date.now() + 30 * 60 * 1000);
    expect(header).toContain('ohis_next_session_sett=sid-dot507');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toMatch(/Max-Age=(179\d|1800)\b/);
    expect(clearSessionCookieHeader()).toContain('Max-Age=0');
    expect(clearSessionCookieHeader()).toContain('HttpOnly');
  });
});

describe('dot-507 khóa tĩnh mọi BFF route Sett', () => {
  // Entry không guard 401: login (tạo session), logout (hủy session),
  // sso-adopt (nhận phiên SSO, redirect 302), health (dot-1275: unauth,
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
    // Inventory: 29 route trước dot-1275 + health/route.ts = 30.
    expect(routes.length).toBeGreaterThanOrEqual(30);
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

  it('parity route: thứ tự guard 401 -> allowlist 403 -> callSettParity', () => {
    const src = readFileSync(
      join(process.cwd(), 'src', 'app', 'api', 'sett', 'parity', 'route.ts'),
      'utf8',
    );
    const guardAt = src.indexOf('status: 401');
    const allowlistAt = src.indexOf('status: 403');
    const callAt = src.indexOf('await callSettParity(');
    expect(guardAt).toBeGreaterThanOrEqual(0);
    expect(allowlistAt).toBeGreaterThan(guardAt);
    expect(callAt).toBeGreaterThan(allowlistAt);
    // Identity inject từ session, không đọc từ params client.
    // dot-1985: org qua resolveTopOrganizeId(operator) (session) thay
    // đọc thẳng operator.topOrganizeId.
    expect(src).toContain('resolveTopOrganizeId(operator)');
    expect(src).toContain('operator.userCode');
    expect(src).not.toContain('params.topOrganizeId');
    expect(src).not.toContain('body.topOrganizeId');
  });
});
