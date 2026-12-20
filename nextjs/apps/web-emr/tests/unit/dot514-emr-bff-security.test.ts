import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { CATALOG_KINDS, parseCatalogQuery } from '@/lib/common-catalog';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { buildEmrEnvelope, identityFromOperator } from '@/lib/emr-api';
import {
  emrAction, emrBffGet, emrBffPost, emrContextFromSession, emrDocData, emrEntity,
  emrEntityList, emrReqStr,
} from '@/lib/emr-bff';
import {
  clearSessionCookieHeader, createSession, destroySession, getSession, sessionCookieHeader,
} from '@/lib/session';
import { isSsoAdminReadAction, ssoAdminIdentity } from '@/lib/sso-admin';
import { resolveStaffOrganizeId } from '@/lib/staff';
import { resolveOrganizeId } from '@/lib/catalog';
import { buildSysUserPageBody, resolveUserOrganizeId, resolveVendorSort } from '@/lib/users';

/**
 * dot-514 — khóa tĩnh BFF security web-emr (đối chiếu code EMR tại base
 * caac49cc1, không copy số portal khác). Text-only round: test này KHÔNG gọi
 * upstream/external ngoài, không chạm nội dung template; handler dispatch
 * dùng stub cục bộ. Hai nhóm kỳ vọng bảo mật hiện CHƯA đạt được ghi rõ là
 * carry (prototype bypass + sanitize lồng/case-variant) — chúng phải đỏ cho
 * tới vòng sửa production riêng, không được nới test để xanh giả.
 * dot-1270: thêm health/route.ts unauth của dot-1265 vào inventory +
 * EXCEPTIONS (33→34 route), khóa middleware exempt exact-match
 * '/api/health' và health hằng số không session/env.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const apiRoot = join(appRoot, 'src', 'app', 'api');

function walkRoutes(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walkRoutes(p);
    return e.name === 'route.ts' ? [relative(apiRoot, p).split('\\').join('/')] : [];
  }).sort();
}

function src(rel: string): string {
  return readFileSync(join(appRoot, 'src', rel), 'utf8');
}

function routeSrc(rel: string): string {
  return readFileSync(join(apiRoot, rel), 'utf8');
}

/** Phần handler từ export đầu tiên (bỏ import/comment/schema khai trước). */
function handlerSlice(text: string): string {
  const idx = text.search(/export (async function|const (GET|POST))/);
  expect(idx).toBeGreaterThanOrEqual(0);
  return text.slice(idx);
}

function expectBefore(text: string, first: string, second: string, label: string): void {
  const a = text.indexOf(first);
  const b = text.indexOf(second);
  expect(a, `${label}: thiếu "${first}"`).toBeGreaterThanOrEqual(0);
  expect(b, `${label}: thiếu "${second}"`).toBeGreaterThanOrEqual(0);
  expect(a, `${label}: "${first}" phải trước "${second}"`).toBeLessThan(b);
}

const EXPECTED_ROUTES = [
  'auth/login/route.ts', 'auth/logout/route.ts', 'auth/session/route.ts',
  'auth/sso-adopt/route.ts', 'benh-an/diag/route.ts', 'benh-an/mau/route.ts',
  'benh-an/mrqc-score/route.ts', 'benh-an/patients/route.ts',
  'benh-an/trang-bia/route.ts', 'benh-an/tree/route.ts', 'cau-hinh/route.ts',
  'connection-status/route.ts', 'danh-muc/route.ts', 'drug-formulations/route.ts',
  'drug-usage/route.ts', 'emr/blctgl/route.ts', 'emr/blys/route.ts',
  'emr/home/route.ts', 'emr/nursing/route.ts', 'emr/outpatient/route.ts',
  'emr/patients/route.ts', 'emr/print/route.ts', 'emr/records/route.ts',
  'emr/rules/route.ts', 'emr/structure/route.ts', 'emr/template-duty/route.ts',
  'health/route.ts', 'menu/route.ts', 'nguoi-dung/[account]/route.ts',
  'nguoi-dung/route.ts',
  'nhan-vien/route.ts', 'nhan-vien/sys-staff/route.ts', 'sso-admin/route.ts',
  'xem-y-lenh/route.ts',
];

/**
 * Ngoại lệ không session-guard-401: login/logout/sso-adopt + health
 * (dot-1265: unauth, hằng số { ok, app, port }, không đọc session/env;
 * khóa riêng bên dưới). Thêm ngoại lệ mới phải sửa test này có chủ đích.
 */
const EXCEPTIONS = [
  'auth/login/route.ts', 'auth/logout/route.ts', 'auth/sso-adopt/route.ts',
  'health/route.ts',
];

/** Guard token thật của từng route guarded không qua emr dispatch. */
const DIRECT_GUARDS: Record<string, string> = {
  'auth/session/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'benh-an/diag/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'benh-an/mau/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'benh-an/mrqc-score/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'benh-an/patients/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'benh-an/trang-bia/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'benh-an/tree/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'cau-hinh/route.ts': 'emrContextFromSession(req)',
  'connection-status/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'danh-muc/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'drug-formulations/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'drug-usage/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'menu/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'nguoi-dung/[account]/route.ts': 'getUsersOperator(req)',
  'nguoi-dung/route.ts': 'getUsersOperator(req)',
  'nhan-vien/route.ts': 'getStaffOperator(req)',
  'nhan-vien/sys-staff/route.ts': 'emrContextFromSession(req)',
  'sso-admin/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
  'xem-y-lenh/route.ts': 'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
};

const EMR_ROUTES = EXPECTED_ROUTES.filter((r) => r.startsWith('emr/'));

/** Allowlist action thật từng route emr/* (chỉ liệt kê tĩnh, không gọi). */
const EMR_ACTIONS: Record<string, { GET: string[]; POST: string[] }> = {
  'emr/blctgl/route.ts': { GET: ['tree', 'diag'], POST: ['submit', 'delete'] },
  'emr/blys/route.ts': { GET: ['tree', 'grid'], POST: ['submit', 'delete'] },
  'emr/home/route.ts': {
    GET: ['list', 'main', 'diag', 'op', 'settlement', 'fee', 'insurance-fee', 'basy-report'],
    POST: ['submit-basic', 'submit-diag', 'submit-op'],
  },
  'emr/nursing/route.ts': {
    GET: ['pat-tree', 'grid', 'form', 'srlscl', 'hljl'],
    POST: ['submit', 'delete', 'save-srlscl', 'submit-hljl', 'delete-hljl'],
  },
  'emr/outpatient/route.ts': { GET: ['list', 'pat', 'tree'], POST: [] },
  'emr/patients/route.ts': { GET: ['my', 'ward', 'discharged', 'list'], POST: [] },
  'emr/print/route.ts': { GET: ['cqyz', 'lsyz', 'inpat', 'hljl'], POST: [] },
  'emr/records/route.ts': {
    GET: ['tree', 'out-tree', 'meta', 'content', 'template-content', 'lis', 'pacs', 'advice'],
    POST: ['create', 'save', 'delete', 'merge', 'lock', 'commit', 'back'],
  },
  'emr/rules/route.ts': { GET: ['bllx-tree', 'list', 'item'], POST: ['submit', 'delete'] },
  'emr/structure/route.ts': {
    // dot-1992: 'table-columns' là action thật của dot-1573 (selector
    // Table_Column_Code, qua emrBffGet guard + zod tableName/keyword,
    // backend chỉ trả cột của bảng đã cấu hình trong tổ chức) — allowlist
    // dot-514 chưa cập nhật nên lệch 1 action, không phải action lạ.
    GET: ['tree', 'detail', 'bl-table', 'blys-list', 'blysmx', 'table-columns'],
    POST: ['submit', 'delete', 'submit-detail', 'delete-detail'],
  },
  'emr/template-duty/route.ts': { GET: ['duty'], POST: ['assign'] },
};

function parseEmrActions(text: string, method: 'GET' | 'POST'): string[] {
  const m = text.match(new RegExp(`export const ${method} = emrBff(?:Get|Post)\\(\\{([\\s\\S]*?)\\n\\}\\);`));
  if (!m) return [];
  return [...m[1].matchAll(/^ {2}(?:'([^']+)'|([A-Za-z][\w-]*)):/gm)].map((x) => x[1] ?? x[2]);
}

const OPERATOR = {
  userId: 'u-1', userCode: '000000', userName: 'Admin', rygh: 'ry-1',
  departmentCode: 'K01', staffId: 'st-1', topOrganizeId: 'org-top', organizeId: 'org-1',
};

function mockReq(opts: {
  sessionId?: string; url?: string; body?: unknown; rawJsonError?: boolean;
} = {}): NextRequest {
  return {
    cookies: {
      get: (name: string) =>
        name === SESSION_COOKIE && opts.sessionId ? { value: opts.sessionId } : undefined,
    },
    nextUrl: new URL(opts.url ?? 'http://127.0.0.1/api/emr/x'),
    json: async () => {
      if (opts.rawJsonError) throw new Error('bad json');
      return opts.body;
    },
  } as unknown as NextRequest;
}

describe('dot514 inventory BFF route EMR', () => {
  it('đúng 34 route file; route mới chưa phân loại guard/ngoại lệ sẽ làm test đỏ', () => {
    expect(walkRoutes(apiRoot)).toEqual(EXPECTED_ROUTES);
    expect(EXPECTED_ROUTES).toHaveLength(34);
    expect(EXCEPTIONS).toHaveLength(4);
    expect(EMR_ROUTES).toHaveLength(11);
    expect(Object.keys(DIRECT_GUARDS)).toHaveLength(19);
    // 19 guard trực tiếp/helper + 11 emr dispatch + 4 ngoại lệ = 34.
    expect(19 + 11 + 4).toBe(34);
    expect(19 + EMR_ROUTES.length + EXCEPTIONS.length).toBe(EXPECTED_ROUTES.length);
  });

  it('mọi route guarded có guard session + 401 (trực tiếp, helper hoặc dispatch)', () => {
    for (const [rel, guard] of Object.entries(DIRECT_GUARDS)) {
      const text = routeSrc(rel);
      expect(text, rel).toContain(guard);
      const viaHelper401 = text.includes('usersUnauthorized()') || text.includes('staffUnauthorized()');
      expect(text.includes('{ status: 401 }') || viaHelper401, `${rel} thiếu 401`).toBe(true);
    }
    // Helper 401 thật trong lib (nguoi-dung/nhan-vien không ghi 401 tại route).
    expect(src('lib/users.ts')).toContain('export function usersUnauthorized()');
    expect(src('lib/users.ts')).toContain('{ status: 401 }');
    expect(src('lib/staff.ts')).toContain('export function staffUnauthorized()');
    expect(src('lib/staff.ts')).toContain('{ status: 401 }');
    // Helper guard thật đọc đúng cookie session qua getSession.
    for (const lib of ['lib/users.ts', 'lib/staff.ts', 'lib/emr-bff.ts']) {
      expect(src(lib), lib).toContain('getSession(req.cookies.get(SESSION_COOKIE)?.value)');
    }
    for (const rel of EMR_ROUTES) {
      expect(routeSrc(rel), rel).toMatch(/export const GET = emrBffGet\(/);
    }
    expect(src('lib/emr-bff.ts')).toContain('{ status: 401 }');
  });

  it('middleware lớp 1: /api/* không cookie session -> 401, chỉ trừ /api/auth/* + /api/health exact-match', () => {
    const mw = src('middleware.ts');
    expect(mw).toContain("pathname.startsWith('/api/auth/')");
    // Health exempt exact-match duy nhất — prefix '/api/health*' không được exempt.
    expect(mw).toContain("pathname === '/api/health'");
    expect(mw).not.toContain("startsWith('/api/health");
    expectBefore(mw, 'if (!req.cookies.get(SESSION_COOKIE)?.value)', "pathname.startsWith('/api/')", 'middleware');
    expect(mw).toContain('{ status: 401 }');
  });

  it('health (dot-1265): unauth hằng số {ok,web-emr,3535}, không session/env', () => {
    const health = routeSrc('health/route.ts');
    expect(health).toContain('export function GET()');
    expect(health).toContain("NextResponse.json({ ok: true, app: 'web-emr', port: 3535 })");
    // Unauth thật: không session/cookie/query/env/upstream, không 401-guard giả.
    expect(health).not.toMatch(/getSession|SESSION_COOKIE|cookies|searchParams|process\.env|fetch\(/);
    expect(health).not.toContain('{ status: 401 }');
  });
});

describe('dot514 session guard 401 trước parse/allowlist/upstream', () => {
  it('route trực tiếp/helper: guard trước searchParams/req.json/safeParse/params và await đầu tiên', () => {
    for (const [rel, guard] of Object.entries(DIRECT_GUARDS)) {
      const body = handlerSlice(routeSrc(rel));
      const guardIdx = body.indexOf(guard);
      expect(guardIdx, `${rel} guard trong handler`).toBeGreaterThanOrEqual(0);
      for (const token of ['req.nextUrl.searchParams', 'req.json()', '.safeParse(', 'await params', 'parseCatalogQuery', 'parseZyhQuery', 'parsePatientQuery', 'parseDoctorAdviceQuery']) {
        const idx = body.indexOf(token);
        if (idx >= 0) expect(guardIdx, `${rel}: guard trước ${token}`).toBeLessThan(idx);
      }
      const awaitIdx = body.indexOf('await ');
      if (awaitIdx >= 0) expect(guardIdx, `${rel}: guard trước await/upstream`).toBeLessThan(awaitIdx);
    }
    // cau-hinh có 2 handler: cả GET lẫn POST đều guard trước parse/upstream.
    const cauHinh = routeSrc('cau-hinh/route.ts');
    expect(cauHinh.match(/emrContextFromSession\(req\)/g)).toHaveLength(2);
    expectBefore(cauHinh, 'export async function POST', 'SubmitSchema.safeParse', 'cau-hinh POST');
    const post = cauHinh.slice(cauHinh.indexOf('export async function POST'));
    expectBefore(post, 'emrContextFromSession(req)', 'req.json()', 'cau-hinh POST guard');
  });

  it('sso-admin thứ tự thật: guard 401 -> parse 400 -> allowlist 403 -> upstream', () => {
    const body = handlerSlice(routeSrc('sso-admin/route.ts'));
    expectBefore(body, 'getSession(', 'BodySchema.safeParse', 'sso-admin');
    expectBefore(body, 'BodySchema.safeParse', 'isSsoAdminReadAction(', 'sso-admin');
    expectBefore(body, 'isSsoAdminReadAction(', 'callSsoAdmin(', 'sso-admin');
    expect(body).toContain('{ status: 400 }');
    expect(body).toContain('{ status: 403 }');
  });

  it('danh-muc: guard 401 -> parse kind 400 -> loadRows upstream; drug yplx exact 1|2', () => {
    const body = handlerSlice(routeSrc('danh-muc/route.ts'));
    expectBefore(body, 'getSession(', 'parseCatalogQuery(', 'danh-muc');
    expectBefore(body, 'parseCatalogQuery(', 'loadRows(', 'danh-muc');
    for (const rel of ['drug-formulations/route.ts', 'drug-usage/route.ts']) {
      const t = routeSrc(rel);
      expect(t, rel).toContain("rawYplx === '1' || rawYplx === '2' ? rawYplx : ''");
      expectBefore(handlerSlice(t), 'getSession(', 'req.nextUrl.searchParams', rel);
    }
  });

  it('emr dispatch tĩnh: session 401 -> allowlist 403 -> zod 400 -> handler.run', () => {
    const lib = src('lib/emr-bff.ts');
    const dispatch = lib.slice(lib.indexOf('async function dispatch'), lib.indexOf('export function emrBffGet'));
    expectBefore(dispatch, 'emrContextFromSession(req)', 'handlers[action]', 'dispatch');
    expectBefore(dispatch, 'handlers[action]', 'handler.schema.safeParse', 'dispatch');
    expectBefore(dispatch, 'handler.schema.safeParse', 'handler.run(', 'dispatch');
    expectBefore(dispatch, '{ status: 401 }', '{ status: 403 }', 'dispatch status');
    expectBefore(dispatch, '{ status: 403 }', '{ status: 400 }', 'dispatch status');
  });

  it('emr dispatch hành vi: chưa login luôn 401 trước 403/400, run không được gọi', async () => {
    const run = vi.fn(async () => ({ ok: 1 }));
    const get = emrBffGet({ tree: emrAction(z.object({ zyh: emrReqStr }), run) });
    const post = emrBffPost({ submit: emrAction(z.object({ zyh: emrReqStr }), run) });
    // Action ngoài allowlist + schema sai nhưng chưa login -> 401, không lộ 403/400.
    expect((await get(mockReq({ url: 'http://127.0.0.1/x?action=evil' }))).status).toBe(401);
    expect((await get(mockReq({ url: 'http://127.0.0.1/x?action=tree' }))).status).toBe(401);
    expect((await post(mockReq({ body: { action: 'evil' } }))).status).toBe(401);
    // Body hỏng / không phải object nhưng chưa login -> vẫn 401 trước 400.
    expect((await post(mockReq({ rawJsonError: true }))).status).toBe(401);
    expect((await post(mockReq({ body: [1, 2] }))).status).toBe(401);
    expect((await post(mockReq({ body: 'x' }))).status).toBe(401);
    expect(run).not.toHaveBeenCalled();

    const { id } = createSession(OPERATOR);
    try {
      expect((await get(mockReq({ sessionId: id, url: 'http://127.0.0.1/x?action=evil&zyh=1' }))).status).toBe(403);
      expect((await get(mockReq({ sessionId: id, url: 'http://127.0.0.1/x?action=tree' }))).status).toBe(400);
      expect((await post(mockReq({ sessionId: id, rawJsonError: true }))).status).toBe(400);
      expect((await post(mockReq({ sessionId: id, body: [1] }))).status).toBe(400);
      expect((await post(mockReq({ sessionId: id, body: { action: 'submit' } }))).status).toBe(400);
      expect(run).not.toHaveBeenCalled();
      const ok = await get(mockReq({ sessionId: id, url: 'http://127.0.0.1/x?action=tree&zyh=01000' }));
      expect(ok.status).toBe(200);
      expect(run).toHaveBeenCalledTimes(1);
    } finally {
      destroySession(id);
    }
  });
});

describe('dot514 ngoại lệ login/logout/sso-adopt', () => {
  it('login: parse 400 trước checkPwd, createSession chỉ sau khi verify user.id', () => {
    const body = handlerSlice(routeSrc('auth/login/route.ts'));
    expectBefore(body, 'BodySchema.safeParse', 'checkPwd(', 'login');
    expectBefore(body, 'checkPwd(', 'createSession(', 'login');
    expect(body).toContain('if (!user?.id)');
    expect(body).toContain('sessionCookieHeader(session.id, session.expiresAt)');
    expect(body).not.toContain('getSession(');
  });

  it('logout: destroy session + clear cookie, không mint mới/không upstream', () => {
    const body = handlerSlice(routeSrc('auth/logout/route.ts'));
    expect(body).toContain('destroySession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(body).toContain('clearSessionCookieHeader()');
    expect(body).not.toContain('createSession');
    expect(body).not.toContain('await ');
  });

  it('sso-adopt: session sẵn/SSO thiếu xử lý trước, validateSsoToken trước createSession', () => {
    const body = handlerSlice(routeSrc('auth/sso-adopt/route.ts'));
    expectBefore(body, 'getSession(', 'validateSsoToken(', 'sso-adopt');
    expectBefore(body, 'if (!ssoToken)', 'validateSsoToken(', 'sso-adopt');
    expectBefore(body, 'validateSsoToken(', 'createSession(', 'sso-adopt');
    expect(body).toContain('if (!operator) return redirectTo(loginLocation)');
  });
});

describe('dot514 allowlist exact-match', () => {
  it('emr/* đúng 46 action GET + 26 action POST theo từng route', () => {
    let getTotal = 0;
    let postTotal = 0;
    for (const rel of EMR_ROUTES) {
      const text = routeSrc(rel);
      expect(parseEmrActions(text, 'GET'), `${rel} GET`).toEqual(EMR_ACTIONS[rel].GET);
      expect(parseEmrActions(text, 'POST'), `${rel} POST`).toEqual(EMR_ACTIONS[rel].POST);
      getTotal += EMR_ACTIONS[rel].GET.length;
      postTotal += EMR_ACTIONS[rel].POST.length;
      // Route chỉ-GET không được có POST handler.
      if (EMR_ACTIONS[rel].POST.length === 0) expect(text, rel).not.toContain('emrBffPost');
    }
    expect(getTotal).toBe(46);
    expect(postTotal).toBe(26);
  });

  it('dispatch khớp chính xác từng ký tự: sai hoa-thường/space/rỗng/chéo GET-POST đều 403', async () => {
    const run = vi.fn(async () => 1);
    const get = emrBffGet({ tree: emrAction(z.object({}), run) });
    const post = emrBffPost({ submit: emrAction(z.object({}), run) });
    const { id } = createSession(OPERATOR);
    try {
      for (const bad of ['Tree', 'TREE', ' tree', 'tree ', '', 'submit', 'tree/extra']) {
        const res = await get(mockReq({
          sessionId: id, url: `http://127.0.0.1/x?action=${encodeURIComponent(bad)}`,
        }));
        expect(res.status, `GET action=${JSON.stringify(bad)}`).toBe(403);
      }
      for (const bad of ['Submit', ' submit', 'submit ', '', 'tree', 123, null]) {
        const res = await post(mockReq({ sessionId: id, body: { action: bad } }));
        expect(res.status, `POST action=${JSON.stringify(bad)}`).toBe(403);
      }
      expect(run).not.toHaveBeenCalled();
    } finally {
      destroySession(id);
    }
  });

  it('CARRY prototype bypass: constructor/toString/__proto__/hasOwnProperty/valueOf phải 403', async () => {
    const run = vi.fn(async () => 1);
    const get = emrBffGet({ tree: emrAction(z.object({}), run) });
    const post = emrBffPost({ submit: emrAction(z.object({}), run) });
    const { id } = createSession(OPERATOR);
    try {
      for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf', 'isPrototypeOf']) {
        const g = await get(mockReq({
          sessionId: id, url: `http://127.0.0.1/x?action=${encodeURIComponent(bad)}`,
        }));
        expect(g.status, `GET action=${bad}`).toBe(403);
        const p = await post(mockReq({ sessionId: id, body: { action: bad } }));
        expect(p.status, `POST action=${bad}`).toBe(403);
      }
      expect(run).not.toHaveBeenCalled();
    } finally {
      destroySession(id);
    }
  });

  it('CARRY prototype sort: resolveVendorSort(constructor/toString/__proto__) phải fallback Account', () => {
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('khong-co')).toBe('Account');
    for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) {
      expect(resolveVendorSort(bad), `sort=${bad}`).toBe('Account');
    }
  });

  it('sso-admin allowlist đúng 2 action đọc, exact-match kể cả prototype name', () => {
    expect(isSsoAdminReadAction('GetSysLogGridJson')).toBe(true);
    expect(isSsoAdminReadAction('GetRoleGridJson')).toBe(true);
    for (const bad of [
      'getsysloggridjson', ' GetSysLogGridJson', 'GetSysLogGridJson ', '',
      'constructor', 'toString', '__proto__', 'SubmitRoleForm', null, 1, undefined,
    ]) {
      expect(isSsoAdminReadAction(bad), JSON.stringify(bad)).toBe(false);
    }
  });

  it('danh-muc kind đúng 9 loại, enum exact-match, kind lạ/prototype -> null (route 400)', () => {
    expect([...CATALOG_KINDS]).toEqual([
      'khoa', 'khu-benh', 'dan-toc', 'quoc-tich', 'chuc-vu', 'bac-si',
      'loai-benh-an', 'chan-doan', 'phau-thuat',
    ]);
    const sp = (kind: string) => new URLSearchParams({ kind });
    expect(parseCatalogQuery(sp('khoa'))?.kind).toBe('khoa');
    for (const bad of ['KHOA', ' khoa', 'khoa ', '', 'constructor', '__proto__', 'toString', 'evil']) {
      expect(parseCatalogQuery(sp(bad)), `kind=${JSON.stringify(bad)}`).toBeNull();
    }
  });
});

describe('dot514 sanitize identity/envelope', () => {
  it('zod strip khóa identity/envelope lạ ở top-level trước khi run', async () => {
    let captured: unknown;
    const post = emrBffPost({
      submit: emrAction(z.object({ zyh: emrReqStr }), async (input) => {
        captured = input;
        return 1;
      }),
    });
    const { id } = createSession(OPERATOR);
    try {
      const res = await post(mockReq({
        sessionId: id,
        body: {
          action: 'submit', zyh: '01000', userCode: 'evil', OrganizeId: 'evil-org',
          Token: 'evil-token', AppId: 'evil-app', staffId: 'evil-staff',
        },
      }));
      expect(res.status).toBe(200);
      expect(captured).toEqual({ zyh: '01000' });
    } finally {
      destroySession(id);
    }
  });

  it('buildEmrEnvelope ghi đè exact-case envelope/identity của payload', () => {
    const env = buildEmrEnvelope(
      {
        zyh: '01000', AppId: 'evil', OrganizeId: 'evil-org', Token: 'evil-token',
        TokenType: 'evil', Timestamp: 'evil', userCode: 'evil', rygh: 'evil',
        userName: 'evil', deptCode: 'evil', deptName: 'evil', staffId: 'evil',
      },
      'svc-token',
      { userCode: '000000', rygh: 'ry-1', userName: 'Admin', deptCode: 'K01', deptName: 'Khoa', staffId: 'st-1' },
      'org-top',
      new Date(2026, 11, 19, 10, 0, 0),
    );
    expect(env).toMatchObject({
      zyh: '01000', AppId: 'His.NextJS', OrganizeId: 'org-top', Token: 'svc-token',
      TokenType: 'EMR', userCode: '000000', rygh: 'ry-1', userName: 'Admin',
      deptCode: 'K01', deptName: 'Khoa', staffId: 'st-1',
    });
    expect(env.Timestamp).not.toBe('evil');
  });

  it('identity chỉ từ session: identityFromOperator/emrContextFromSession/ssoAdminIdentity', () => {
    expect(identityFromOperator(OPERATOR)).toEqual({
      userCode: '000000', rygh: 'ry-1', userName: 'Admin',
      deptCode: 'K01', deptName: '', staffId: 'st-1',
    });
    expect(identityFromOperator({})).toEqual({
      userCode: '', rygh: '', userName: '', deptCode: '', deptName: '', staffId: '',
    });
    const { id } = createSession(OPERATOR);
    try {
      const ctx = emrContextFromSession(mockReq({ sessionId: id }));
      expect(ctx?.organizeId).toBe('org-top');
      expect(ctx?.identity.userCode).toBe('000000');
      expect(emrContextFromSession(mockReq())).toBeNull();
    } finally {
      destroySession(id);
    }
    expect(ssoAdminIdentity(OPERATOR)).toMatchObject({
      userCode: '000000', userId: 'u-1', staffId: 'st-1', topOrganizeId: 'org-top',
    });
    // callSsoAdmin: params khai trước, identity spread sau nên identity thắng.
    const lib = src('lib/sso-admin.ts');
    expectBefore(lib, 'rows: params.rows ?? 20,', '...identity,', 'sso-admin identity spread');
    expect(lib).toContain('OrganizeId: identity.topOrganizeId');
  });

  it('envelope users/staff/catalog: OrganizeId từ session, body không nhận org client', () => {
    expect(resolveUserOrganizeId(OPERATOR)).toBe('org-top');
    expect(resolveOrganizeId(OPERATOR)).toBe('org-top');
    expect(resolveStaffOrganizeId(OPERATOR)).toBe('org-top');
    const body = buildSysUserPageBody('org-top', { offset: 0, limit: 20, keyword: 'a' });
    expect(body.AppId).toBe('His.NextJS');
    expect(body.OrganizeId).toBe('org-top');
    expect(Object.keys(body.Data as Record<string, unknown>).sort())
      .toEqual(['limit', 'offset', 'order', 'queryParams', 'sort']);
  });

  it('CARRY sanitize lồng nhau: identity/envelope trong entity/list/mảng-lồng-mảng phải bị strip', async () => {
    let captured: unknown;
    const post = emrBffPost({
      submit: emrAction(
        z.object({ entity: emrEntity, list: emrEntityList, docData: emrDocData }),
        async (input) => {
          captured = input;
          return 1;
        },
      ),
    });
    const { id } = createSession(OPERATOR);
    try {
      const res = await post(mockReq({
        sessionId: id,
        body: {
          action: 'submit',
          entity: { zyh: '01000', OrganizeId: 'evil-org', userCode: 'evil', nested: { Token: 'evil' } },
          list: [{ bah: 'b1', staffId: 'evil', deep: [[{ AppId: 'evil' }]] }],
          docData: [[{ rygh: 'evil', Timestamp: 'evil' }]],
        },
      }));
      expect(res.status).toBe(200);
      const text = JSON.stringify(captured);
      for (const evil of ['evil-org', '"userCode":"evil"', '"Token":"evil"', '"staffId":"evil"',
        '"AppId":"evil"', '"rygh":"evil"', '"Timestamp":"evil"']) {
        expect(text, `không còn ${evil}`).not.toContain(evil);
      }
      expect(text).toContain('01000');
    } finally {
      destroySession(id);
    }
  });

  it('CARRY case-variant envelope: khóa USERCODE/organizeid/token/appid không được sống sót', () => {
    const env = buildEmrEnvelope(
      { zyh: '01000', USERCODE: 'evil', organizeid: 'evil-org', token: 'evil-token', APPID: 'evil-app' },
      'svc-token',
      { userCode: '000000', rygh: '', userName: '', deptCode: '', deptName: '', staffId: '' },
      'org-top',
    );
    const keys = Object.keys(env).map((k) => k.toLowerCase());
    for (const k of ['usercode', 'organizeid', 'token', 'appid']) {
      expect(keys.filter((x) => x === k), `chỉ 1 khóa ${k}`).toHaveLength(1);
    }
    expect(JSON.stringify(env)).not.toContain('evil');
  });
});

describe('dot514 session TTL/cookie', () => {
  it('cookie riêng EMR + cookie SSO đúng tên; HttpOnly/Lax/Path/Max-Age, Secure chỉ production', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_emr');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
    try {
      vi.stubEnv('NODE_ENV', 'development');
      const dev = sessionCookieHeader('sid-1', Date.now() + 30 * 60 * 1000);
      expect(dev).toContain('ohis_next_session_emr=sid-1');
      expect(dev).toContain('HttpOnly');
      expect(dev).toContain('SameSite=Lax');
      expect(dev).toContain('Path=/');
      expect(dev).toMatch(/Max-Age=17(9\d|8\d)|Max-Age=1800/);
      expect(dev).not.toContain('Secure');
      vi.stubEnv('NODE_ENV', 'production');
      expect(sessionCookieHeader('sid-1', Date.now() + 1000)).toContain('; Secure');
    } finally {
      vi.unstubAllEnvs();
    }
    const clear = clearSessionCookieHeader();
    expect(clear).toContain('ohis_next_session_emr=;');
    expect(clear).toContain('Max-Age=0');
    expect(clear).toContain('HttpOnly');
  });

  it('TTL trượt 30 phút: còn hạn gia hạn, quá hạn xóa, destroy mất ngay', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-19T10:00:00'));
      const { id, expiresAt } = createSession(OPERATOR);
      expect(expiresAt - Date.now()).toBe(30 * 60 * 1000);
      vi.advanceTimersByTime(29 * 60 * 1000);
      expect(getSession(id)?.userCode).toBe('000000');
      // Đã gia hạn trượt: thêm 29 phút nữa vẫn còn.
      vi.advanceTimersByTime(29 * 60 * 1000);
      expect(getSession(id)?.userCode).toBe('000000');
      vi.advanceTimersByTime(31 * 60 * 1000);
      expect(getSession(id)).toBeNull();
      const second = createSession(OPERATOR);
      destroySession(second.id);
      expect(getSession(second.id)).toBeNull();
      expect(getSession(undefined)).toBeNull();
      expect(getSession('khong-ton-tai')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
