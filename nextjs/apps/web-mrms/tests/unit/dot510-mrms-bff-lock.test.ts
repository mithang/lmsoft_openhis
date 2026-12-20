import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { catalogEnvelope } from '@/lib/catalog-api';
import { manageEnvelope, parsePageParams } from '@/lib/manage-api';
import {
  MRMS_TOKEN_TYPE,
  parityEnvelope,
  sanitizeParityParams,
  stripSensitive,
} from '@/lib/mrms-api';
import { findParityEndpoint, PARITY_ENDPOINTS } from '@/lib/mrms-parity-allowlist';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';
import {
  isSsoAdminReadAction,
  SSO_ADMIN_READ_ACTIONS,
  ssoAdminIdentity,
} from '@/lib/sso-admin';
import { buildSysUserPageBody, resolveVendorSort, toPublicUser } from '@/lib/users';

/**
 * dot-510 — khóa tĩnh BFF security web-mrms (đối chiếu code MRMS tại base
 * caac49cc1, không copy số portal khác).
 *
 * HARD-BAN: file này KHÔNG gọi/probe MedicalRecordExportQuery — chỉ khóa
 * tĩnh rằng endpoint đó vắng mặt trong allowlist và route records/export
 * trả 451 mà không gọi upstream.
 *
 * Carry KHÔNG khóa thành expected (ghi ở dot-510-report.md): sanitize mảng
 * lồng mảng, fallback DEMO_ORGANIZE_ID khi session thiếu org, stripSensitive
 * ngoài set field, clear-cookie thiếu Secure, biên hết hạn session.
 *
 * dot-1279: thêm health/route.ts unauth của dot-1273 vào inventory + EXEMPT
 * (17→18 route, guarded giữ 14), khóa health hằng số { ok, app, port } và
 * middleware exempt exact-match '/api/health'. Thứ tự merge parent:
 * dot-527 → dot-538 → dot-510 → dot-1279 → dot-1273 (1279+1273 là một cặp:
 * lock này chỉ xanh sau khi health của dot-1273 đã vào).
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

function walkRoutes(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkRoutes(full));
    else if (entry.name === 'route.ts') out.push(relative(root, full).split(sep).join('/'));
  }
  return out.sort();
}

const ROUTES = walkRoutes(join(root, 'src/app/api'));

/** Inventory exact: 18 route (17 tại base + health dot-1273), mỗi route đúng 1 handler. */
const EXPECTED_METHOD: Record<string, string> = {
  'src/app/api/auth/login/route.ts': 'POST',
  'src/app/api/auth/logout/route.ts': 'POST',
  'src/app/api/auth/session/route.ts': 'GET',
  'src/app/api/auth/sso-adopt/route.ts': 'GET',
  'src/app/api/connection-status/route.ts': 'GET',
  'src/app/api/danh-muc/khoa/route.ts': 'GET',
  'src/app/api/danh-muc/phi/route.ts': 'GET',
  'src/app/api/drug-formulations/route.ts': 'GET',
  'src/app/api/drug-usage/route.ts': 'GET',
  'src/app/api/health/route.ts': 'GET',
  'src/app/api/menu/route.ts': 'GET',
  'src/app/api/mrms/parity/route.ts': 'POST',
  'src/app/api/nguoi-dung/[account]/route.ts': 'GET',
  'src/app/api/nguoi-dung/route.ts': 'GET',
  'src/app/api/records/export/route.ts': 'POST',
  'src/app/api/records/patients/route.ts': 'GET',
  'src/app/api/records/receive/route.ts': 'GET',
  'src/app/api/sso-admin/route.ts': 'POST',
};

/**
 * Ngoại lệ không session-guard-401: login/logout/sso-adopt + health
 * (dot-1273: unauth, hằng số { ok, app, port }, không đọc session/env;
 * khóa riêng bên dưới). Thêm ngoại lệ mới phải sửa test này có chủ đích.
 */
const EXEMPT = new Set([
  'src/app/api/auth/login/route.ts',
  'src/app/api/auth/logout/route.ts',
  'src/app/api/auth/sso-adopt/route.ts',
  'src/app/api/health/route.ts',
]);

const DIRECT_GUARD = 'getSession(req.cookies.get(SESSION_COOKIE)?.value)';
const USERS_GUARD = 'getUsersOperator(req)';
const USERS_ROUTES = new Set([
  'src/app/api/nguoi-dung/route.ts',
  'src/app/api/nguoi-dung/[account]/route.ts',
]);

/**
 * Marker parse/allowlist/query/upstream phải nằm SAU guard trong từng route
 * guarded — khóa thứ tự 401-trước-parse/allowlist, không chỉ sự hiện diện.
 * Marker là call-site cụ thể để không khớp dòng import ở đầu file.
 */
const AFTER_GUARD: Record<string, string[]> = {
  'src/app/api/auth/session/route.ts': ['{ status: 401 }', 'operator.userCode'],
  'src/app/api/connection-status/route.ts': [
    '{ status: 401 }',
    'Promise.allSettled([',
    'getOrgList(operator)',
    'getSysUserPage(1, 1, undefined, operator)',
  ],
  'src/app/api/danh-muc/khoa/route.ts': [
    '{ status: 401 }',
    'resolveOrganizeId(operator)',
    'await getDepartList(organizeId)',
  ],
  'src/app/api/danh-muc/phi/route.ts': [
    '{ status: 401 }',
    'parsePageParams(req.nextUrl.searchParams)',
    '{ status: 400 }',
    'await getChargeItemPage(organizeId, {',
  ],
  'src/app/api/drug-formulations/route.ts': [
    '{ status: 401 }',
    'await getDrugFormulationUsageList()',
  ],
  'src/app/api/drug-usage/route.ts': [
    '{ status: 401 }',
    'req.nextUrl.searchParams',
    'await getMediUsageList(undefined, yplx)',
  ],
  'src/app/api/menu/route.ts': [
    '{ status: 401 }',
    'getMenuListbyAppId(operator)',
    'getOrgList(operator)',
  ],
  'src/app/api/mrms/parity/route.ts': [
    '{ status: 401 }',
    'BodySchema.safeParse(await req.json().catch(() => null))',
    '{ status: 400 }',
    'findParityEndpoint(endpoint)',
    '{ status: 403 }',
    'await callParity(',
  ],
  'src/app/api/nguoi-dung/route.ts': [
    'usersUnauthorized()',
    'QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams.entries()))',
    '{ status: 400 }',
    'await fetchSysUserPage(operator, {',
  ],
  'src/app/api/nguoi-dung/[account]/route.ts': [
    'usersUnauthorized()',
    '(await params).account',
    '{ status: 400 }',
    'await fetchSysUserPage(operator, {',
    '{ status: 404 }',
  ],
  'src/app/api/records/export/route.ts': [
    '{ status: 401 }',
    "findBlocked('mrms-export')",
    "kind: 'HARD-BAN',",
    '{ status: 451 }',
  ],
  'src/app/api/records/patients/route.ts': [
    '{ status: 401 }',
    'req.nextUrl.searchParams',
    'await callParity(',
    "'/api/MainRecord/GetGridList', params,",
  ],
  'src/app/api/records/receive/route.ts': [
    '{ status: 401 }',
    'req.nextUrl.searchParams',
    'await callParity(',
    "'/api/Record/PatList', params,",
  ],
  'src/app/api/sso-admin/route.ts': [
    '{ status: 401 }',
    'BodySchema.safeParse(await req.json().catch(() => null))',
    '{ status: 400 }',
    'isSsoAdminReadAction(parsed.data.action)',
    '{ status: 403 }',
    'await callSsoAdmin(operator, action, { keyword, page, rows, targetUserId })', // dot-2026
  ],
};

describe('dot-510 MRMS inventory BFF route', () => {
  it('đúng 18 route, exempt đúng login/logout/sso-adopt/health, guarded 14', () => {
    expect(ROUTES).toEqual(Object.keys(EXPECTED_METHOD).sort());
    expect(ROUTES).toHaveLength(18);
    expect([...EXEMPT].sort()).toEqual([
      'src/app/api/auth/login/route.ts',
      'src/app/api/auth/logout/route.ts',
      'src/app/api/auth/sso-adopt/route.ts',
      'src/app/api/health/route.ts',
    ]);
    // 14 guarded + 4 exempt = 18; health không làm nới guard route nào khác.
    expect(14 + EXEMPT.size).toBe(ROUTES.length);
    expect(ROUTES.filter((r) => !EXEMPT.has(r))).toHaveLength(14);
    expect(Object.keys(AFTER_GUARD).sort()).toEqual(
      ROUTES.filter((r) => !EXEMPT.has(r)).sort(),
    );
  });

  it('mỗi route đúng handler với method đã đối chiếu', () => {
    for (const rel of ROUTES) {
      const src = read(rel);
      const handlers = [...src.matchAll(/export (?:async )?function (\w+)/g)].map((m) => m[1]);
      // dot-2007: records/export có POST 451 HARD-BAN gốc + GET tải CSV
      // danh sách từ lưới thật; các route khác vẫn đúng 1 handler.
      const expected =
        rel === 'src/app/api/records/export/route.ts' ? ['POST', 'GET'] : [EXPECTED_METHOD[rel]];
      expect(handlers, rel).toEqual(expected);
    }
  });
});

describe('dot-510 MRMS session guard 401 trước parse/allowlist/upstream', () => {
  it('14 route guarded đều guard session và marker sau guard đúng thứ tự', () => {
    for (const rel of ROUTES.filter((r) => !EXEMPT.has(r))) {
      const src = read(rel);
      const guard = USERS_ROUTES.has(rel) ? USERS_GUARD : DIRECT_GUARD;
      const guardAt = src.indexOf(guard);
      expect(guardAt, `${rel} thiếu guard`).toBeGreaterThanOrEqual(0);
      // Guard phải nằm trong handler, không chỉ ở import/comment đầu file.
      expect(guardAt, rel).toBeGreaterThan(src.indexOf('export async function'));
      for (const marker of AFTER_GUARD[rel] ?? []) {
        const at = src.indexOf(marker);
        expect(at, `${rel} thiếu marker ${marker}`).toBeGreaterThanOrEqual(0);
        expect(at, `${rel}: ${marker} phải sau guard`).toBeGreaterThan(guardAt);
      }
    }
  });

  it('nguoi-dung guard qua lib/users: getSession cookie + usersUnauthorized 401', () => {
    const users = read('src/lib/users.ts');
    expect(users).toContain(
      'export function getUsersOperator(req: NextRequest): OperatorModel | null {\n  return getSession(req.cookies.get(SESSION_COOKIE)?.value);',
    );
    const unauth = users.slice(users.indexOf('export function usersUnauthorized'));
    expect(unauth).toContain('{ status: 401 }');
    expect(unauth).toContain("kind: 'AUTH'");
  });

  it('records/export: POST guard rồi 451 HARD-BAN không upstream; GET chỉ đọc GetGridList', () => {
    const src = read('src/app/api/records/export/route.ts');
    const post = src.slice(src.indexOf('export async function POST'), src.indexOf('export async function GET'));
    expect(post).toContain('{ status: 451 }');
    expect(post).not.toContain('callParity');
    const get = src.slice(src.indexOf('export async function GET'));
    expect(get).toContain("'/api/MainRecord/GetGridList'");
    expect(get).toContain('organizeId: operator.organizeId ?? operator.topOrganizeId');
    expect(src).not.toContain('MedicalRecordExportQuery\'');
    expect(src).not.toContain('fetch(');
    expect(src).not.toContain('mrmsApiUrl');
    expect(findParityEndpoint('/api/MainRecord/GetGridList')).toBeDefined();
    expect(findParityEndpoint('/api/MainRecord/MedicalRecordExportQuery')).toBeUndefined();
  });

  it('patients/receive chỉ gọi endpoint parity cố định trong allowlist, identity từ session', () => {
    for (const [rel, endpoint] of [
      ['src/app/api/records/patients/route.ts', '/api/MainRecord/GetGridList'],
      ['src/app/api/records/receive/route.ts', '/api/Record/PatList'],
    ] as const) {
      const src = read(rel);
      expect(findParityEndpoint(endpoint), endpoint).toBeDefined();
      expect(src).toContain('organizeId: operator.organizeId ?? operator.topOrganizeId');
      expect(src).toContain('userCode: operator.userCode ?? operator.rygh');
      expect(src).toContain('req.cookies.get(SSO_COOKIE)?.value');
    }
    const parity = read('src/app/api/mrms/parity/route.ts');
    expect(parity).toContain('organizeId: operator.organizeId ?? operator.topOrganizeId');
    expect(parity).toContain('userCode: operator.userCode ?? operator.rygh');
  });
});

describe('dot-510 MRMS route exempt giữ hình dạng an toàn', () => {
  it('health (dot-1273): unauth hằng số {ok,web-mrms,3532}; middleware exempt exact-match /api/health', () => {
    const src = read('src/app/api/health/route.ts');
    expect(src).toContain('export function GET()');
    expect(src).toContain("NextResponse.json({ ok: true, app: 'web-mrms', port: 3532 })");
    // Unauth thật: không session/cookie/query/env/upstream, không 401-guard giả.
    expect(src).not.toMatch(/getSession|SESSION_COOKIE|cookies|searchParams|process\.env|fetch\(/);
    expect(src).not.toContain('{ status: 401 }');

    const mw = read('src/middleware.ts');
    // Exact-match duy nhất cho health — prefix '/api/health*' không được exempt.
    expect(mw.split("pathname === '/api/health'")).toHaveLength(2);
    expect(mw).not.toContain("pathname.startsWith('/api/health')");
    // Các exempt cũ giữ nguyên, không nới guard khác nhân tiện health.
    expect(mw).toContain("pathname === '/login'");
    expect(mw).toContain("pathname.startsWith('/api/auth/')");
    expect(mw).toContain("pathname.startsWith('/_next/')");
    expect(mw).toContain("pathname === '/favicon.ico'");
  });

  it('login: không guard session, parse 400 trước checkPwd, mint cookie sau verify', () => {
    const src = read('src/app/api/auth/login/route.ts');
    expect(src).not.toContain('getSession(');
    const parseAt = src.indexOf('BodySchema.safeParse(await req.json().catch(() => null))');
    const checkAt = src.indexOf('await checkPwd(parsed.data.username, parsed.data.password)');
    expect(parseAt).toBeGreaterThanOrEqual(0);
    expect(src.indexOf('{ status: 400 }')).toBeGreaterThan(parseAt);
    expect(checkAt).toBeGreaterThan(parseAt);
    expect(src.indexOf('createSession({')).toBeGreaterThan(checkAt);
    expect(src).toContain("res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt))");
    // Response chỉ userCode/userId, không trả operator/session id ra body.
    expect(src).toContain('user: { userCode: user.account, userId: user.id }');
  });

  it('logout: destroy session theo cookie + clear cookie, không guard 401', () => {
    const src = read('src/app/api/auth/logout/route.ts');
    expect(src).toContain('destroySession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(src).toContain("res.headers.set('Set-Cookie', clearSessionCookieHeader())");
    expect(src).not.toContain('getSession(');
  });

  it('sso-adopt: session BFF trước, thiếu SSO cookie về login, validate rồi mới mint', () => {
    const src = read('src/app/api/auth/sso-adopt/route.ts');
    const order = [
      'if (getSession(req.cookies.get(SESSION_COOKIE)?.value))',
      'const ssoToken = req.cookies.get(SSO_COOKIE)?.value;',
      'if (!ssoToken) return redirectTo(loginLocation);',
      'const operator = await validateSsoToken(ssoToken);',
      'if (!operator) return redirectTo(loginLocation);',
      'const session = createSession(operator);',
    ].map((marker) => src.indexOf(marker));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(src).toContain('status: 302');
  });
});

describe('dot-510 MRMS allowlist parity exact-match', () => {
  it('86 endpoint (54 read + 32 write), không trùng, mọi path /api/', () => {
    expect(PARITY_ENDPOINTS).toHaveLength(86);
    expect(PARITY_ENDPOINTS.filter((e) => e.write)).toHaveLength(32);
    expect(PARITY_ENDPOINTS.filter((e) => !e.write)).toHaveLength(54);
    const paths = PARITY_ENDPOINTS.map((e) => e.path);
    expect(new Set(paths).size).toBe(86);
    for (const p of paths) {
      expect(p.startsWith('/api/'), p).toBe(true);
      expect(p, p).not.toContain(' ');
      expect(p.endsWith('/'), p).toBe(false);
    }
  });

  it('vắng MedicalRecordExportQuery (hard-ban) ở mọi dạng path', () => {
    for (const e of PARITY_ENDPOINTS) {
      expect(e.path.toLowerCase()).not.toContain('medicalrecordexportquery');
    }
    expect(findParityEndpoint('/api/MainRecord/MedicalRecordExportQuery')).toBeUndefined();
  });

  it('exact-match: case/trailing-slash/prefix/query/rỗng đều ngoài allowlist', () => {
    expect(findParityEndpoint('/api/MainRecord/GetGridList')).toEqual({
      path: '/api/MainRecord/GetGridList',
    });
    expect(findParityEndpoint('/api/MainRecord/SubmitMR')?.write).toBe(true);
    for (const bad of [
      '/api/mainrecord/getgridlist',
      '/api/MainRecord/GetGridList/',
      '/api/MainRecord/GetGridList/extra',
      '/api/MainRecord/GetGrid',
      '/api/MainRecord/GetGridList?page=1',
      'api/MainRecord/GetGridList',
      '',
      ' ',
    ]) {
      expect(findParityEndpoint(bad), bad).toBeUndefined();
    }
    const lib = read('src/lib/mrms-parity-allowlist.ts');
    expect(lib).toContain('PARITY_ENDPOINTS.find((e) => e.path === path)');
  });

  it('6 scaffold root × GetFormJson/SubmitForm/DeleteForm đúng write flag', () => {
    for (const name of ['Mrbasy', 'Mrbasyss', 'Mrbasyzd', 'Mrdicblzd', 'Mrdicdept', 'Mrreldept']) {
      expect(findParityEndpoint(`/api/${name}/GetFormJson`)?.write).toBeUndefined();
      expect(findParityEndpoint(`/api/${name}/SubmitForm`)?.write).toBe(true);
      expect(findParityEndpoint(`/api/${name}/DeleteForm`)?.write).toBe(true);
    }
  });
});

describe('dot-510 MRMS allowlist sso-admin exact-match', () => {
  it('đúng 2 action đọc, ngoài danh sách/kiểu sai đều bị loại', () => {
    expect([...SSO_ADMIN_READ_ACTIONS]).toEqual(['GetSysLogGridJson', 'GetRoleGridJson', 'GetRoleList']); // dot-2026 thêm GetRoleList đọc vai trò đang giữ
    expect(isSsoAdminReadAction('GetSysLogGridJson')).toBe(true);
    expect(isSsoAdminReadAction('GetRoleGridJson')).toBe(true);
    for (const bad of [
      'getsysloggridjson',
      'GetSysLogGridJson ',
      'GetSysLogGridJson/extra',
      'SubmitForm',
      'DeleteForm',
      '',
      null,
      undefined,
      123,
      {},
    ]) {
      expect(isSsoAdminReadAction(bad), String(bad)).toBe(false);
    }
  });

  it('identity sso-admin từ operator, spread sau params client trong lib', () => {
    expect(
      ssoAdminIdentity({
        userCode: 'op01',
        userId: 'u1',
        staffId: 's1',
        topOrganizeId: 'top-org',
        organizeId: 'org',
        roleIdList: ['r1'],
        isRoot: false,
        isAdministrator: true,
        isHospAdministrator: false,
      }),
    ).toEqual({
      userCode: 'op01',
      userId: 'u1',
      staffId: 's1',
      topOrganizeId: 'top-org',
      roleIdList: ['r1'],
      isRoot: false,
      isAdministrator: true,
      isHospAdministrator: false,
    });
    const lib = read('src/lib/sso-admin.ts');
    const dataAt = lib.indexOf('keyword: params.keyword');
    expect(lib.indexOf('...identity,')).toBeGreaterThan(dataAt);
    expect(lib).toContain('AppId: BFF_APP_ID, OrganizeId: identity.topOrganizeId');
  });
});

describe('dot-510 MRMS sanitize identity/envelope', () => {
  it('bỏ đủ 10 identity key mọi case, đệ quy object + mảng object, giữ field lành', () => {
    const out = sanitizeParityParams({
      AppId: 'x',
      TOKEN: 'x',
      TokenType: 'x',
      TimeStamp: 'x',
      OrganizeId: 'x',
      TOPORGANIZEID: 'x',
      UserCode: 'x',
      RYGH: 'x',
      CreatorCode: 'x',
      LastModifierCode: 'x',
      keyword: 'benh an',
      page: 2,
      tokenTypeX: 'giu',
      organizeId2: 'giu',
      entity: { rygh: 'x', CreatorCode: 'x', zyh: '01000', nested: { token: 'x', ok: true } },
      rows: [
        { userCode: 'x', id: 1 },
        { ORGANIZEID: 'x', id: 2 },
        'chuoi',
        3,
        null,
      ],
    });
    expect(out).toEqual({
      keyword: 'benh an',
      page: 2,
      tokenTypeX: 'giu',
      organizeId2: 'giu',
      entity: { zyh: '01000', nested: { ok: true } },
      rows: [{ id: 1 }, { id: 2 }, 'chuoi', 3, null],
    });
  });

  it('parityEnvelope: identity operator thắng extra, TokenType MR, AppId không lọt', () => {
    const env = parityEnvelope(
      { organizeId: 'org-1', topOrganizeId: 'top-1', userCode: 'op01' },
      'fake-token',
      {
        Token: 'client',
        TokenType: 'XX',
        Timestamp: 'client',
        AppId: 'client',
        OrganizeId: 'client-org',
        TopOrganizeId: 'client-top',
        UserCode: 'client-user',
        rygh: 'client-rygh',
        keyword: 'tim',
        entity: { creatorCode: 'client', zyh: '01000' },
      },
    );
    expect(MRMS_TOKEN_TYPE).toBe('MR');
    expect(env.Token).toBe('fake-token');
    expect(env.TokenType).toBe('MR');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.TopOrganizeId).toBe('top-1');
    expect(env.UserCode).toBe('op01');
    expect(env.rygh).toBe('op01');
    expect(env.AppId).toBeUndefined();
    expect(env.keyword).toBe('tim');
    expect(env.entity).toEqual({ zyh: '01000' });
    expect(String(env.Timestamp)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    // Thứ tự spread tĩnh: identity server trước sanitize(extra).
    const lib = read('src/lib/mrms-api.ts');
    expect(lib.indexOf('...sanitizeParityParams(extra)')).toBeGreaterThan(
      lib.indexOf('rygh: operator.userCode'),
    );
  });

  it('stripSensitive bỏ sfzh/sfz/cardno/zjh/sfzhm mọi case, đệ quy mảng/object', () => {
    expect(
      stripSensitive({
        SFZH: 'x',
        sfz: 'x',
        CardNo: 'x',
        ZJH: 'x',
        sfzhm: 'x',
        sfzh2: 'giu',
        xm: 'Ten',
        rows: [{ sfzh: 'x', zyh: '1' }, [{ cardno: 'x', ok: 1 }]],
        nested: { zjh: 'x', keep: null },
      }),
    ).toEqual({
      sfzh2: 'giu',
      xm: 'Ten',
      rows: [{ zyh: '1' }, [{ ok: 1 }]],
      nested: { keep: null },
    });
    expect(stripSensitive(null)).toBeNull();
    expect(stripSensitive('chuoi')).toBe('chuoi');
    // callParity strip trước khi trả data cho route.
    expect(read('src/lib/mrms-api.ts')).toContain('return stripSensitive(json.data) as T;');
  });

  it('envelope phụ: AppId cố định His.NextJS, org/body server-side', () => {
    expect(manageEnvelope({ a: 1 }, 'org-1')).toMatchObject({
      AppId: 'His.NextJS',
      OrganizeId: 'org-1',
      Data: { a: 1 },
    });
    expect(catalogEnvelope('org-1')).toMatchObject({
      AppId: 'His.NextJS',
      OrganizeId: 'org-1',
    });
    expect(catalogEnvelope('org-1')).not.toHaveProperty('Data');
    const body = buildSysUserPageBody('org-1', {
      offset: 0,
      limit: 20,
      sort: 'name',
      order: 'desc',
      keyword: 'op',
    });
    expect(body.AppId).toBe('His.NextJS');
    expect(body.OrganizeId).toBe('org-1');
    expect(body.Data).toEqual({
      offset: 0,
      limit: 20,
      sort: 'Name',
      order: 'desc',
      queryParams: { keyword: 'op' },
    });
    expect(resolveVendorSort('khong-co')).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });

  it('toPublicUser xóa userPassword/userSecretkey kể cả non-null', () => {
    const out = toPublicUser({
      account: 'op01',
      name: 'Ten',
      userPassword: 'fake',
      userSecretkey: 'fake',
    }) as Record<string, unknown>;
    expect(out.account).toBe('op01');
    expect(out).not.toHaveProperty('userPassword');
    expect(out).not.toHaveProperty('userSecretkey');
  });

  it('parsePageParams: mặc định/biên hợp lệ, sai ném lỗi để route trả 400', () => {
    expect(parsePageParams(new URLSearchParams())).toEqual({ page: 1, pageSize: 20 });
    expect(parsePageParams(new URLSearchParams('page=3&pageSize=100'))).toEqual({
      page: 3,
      pageSize: 100,
    });
    for (const bad of ['page=0', 'page=1.5', 'page=abc', 'pageSize=0', 'pageSize=101']) {
      expect(() => parsePageParams(new URLSearchParams(bad)), bad).toThrow();
    }
  });
});

describe('dot-510 MRMS session TTL/cookie', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('tên cookie riêng MRMS + SSO cookie giữ nguyên hợp đồng .NET', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_mrms');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
    const lib = read('src/lib/session.ts');
    expect(lib).toContain('const SESSION_TTL_MS = 30 * 60 * 1000;');
    expect(lib).toContain('const id = randomUUID();');
  });

  it('TTL 30 phút sliding: còn sống sau 58 phút có hoạt động, hết hạn thì null', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T09:00:00+07:00'));
    const operator = { userId: 'u1', userCode: 'op01', topOrganizeId: 'top-1' };
    const session = createSession(operator);
    expect(session.expiresAt - Date.now()).toBe(30 * 60 * 1000);
    expect(getSession(session.id)).toEqual(operator);
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(session.id)).toEqual(operator);
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(session.id)).toEqual(operator);
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(getSession(session.id)).toBeNull();
    expect(getSession(undefined)).toBeNull();
    expect(getSession(null)).toBeNull();
    expect(getSession('khong-ton-tai')).toBeNull();
  });

  it('destroySession xóa ngay, id lạ/rỗng không lỗi', () => {
    const session = createSession({ userCode: 'op02' });
    destroySession(session.id);
    expect(getSession(session.id)).toBeNull();
    expect(() => destroySession(undefined)).not.toThrow();
    expect(() => destroySession(null)).not.toThrow();
  });

  it('cookie HttpOnly/SameSite=Lax/Path=/, Max-Age theo expiresAt, Secure ở production', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T09:00:00+07:00'));
    const header = sessionCookieHeader('sid-1', Date.now() + 30 * 60 * 1000);
    expect(header).toContain('ohis_next_session_mrms=sid-1');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toContain('Max-Age=1800');
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid-1', Date.now() + 60_000)).toContain('; Secure');
    const clear = clearSessionCookieHeader();
    expect(clear).toContain('ohis_next_session_mrms=;');
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('SameSite=Lax');
    expect(clear).toContain('Path=/');
    expect(clear).toContain('Max-Age=0');
  });
});
