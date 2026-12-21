import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { MANAGE_APP_ID, MANAGE_TOKEN_TARGET, manageEnvelope } from '@/lib/manage-api';
import { normalizeSysUser } from '@/lib/menu-admin';
import { normalizeRegApp } from '@/lib/reg-apps';
import {
  clearSessionCookieHeader, createSession, destroySession, getSession, sessionCookieHeader,
} from '@/lib/session';
import { SSO_ADMIN_ACTIONS, isSsoAdminAction, ssoAdminIdentity } from '@/lib/sso-admin';
import {
  normalizeNotice, normalizeRole, normalizeShortcutMenu, normalizeSysLogGrid,
  normalizeTreeNode, redactLogDescription,
} from '@/lib/sso-admin-shared';
import {
  REDIS_KEY_PREFIX, SSO_SESSION_TTL_SECONDS, adoptTargetFromRequest, normalizeOperator,
  resolveAdoptTarget, ssoRedisKey, validateSsoToken,
} from '@/lib/sso-adopt';
import { BFF_APP_ID, BASE_API_LICENSE } from '@/lib/user-token';

/**
 * dot-518 — khóa tĩnh BFF security web-sso (đối chiếu code SSO Next.js thật
 * tại base caac49cc1, không copy số portal khác). Text-only round: test
 * không gọi upstream/Redis thật (validateSsoToken dùng fake client), không
 * login/probe. Nhóm kỳ vọng bảo mật hiện CHƯA đạt ghi rõ CARRY — phải đỏ
 * tới vòng sửa production riêng, không nới test để xanh giả:
 *  (1) sso-admin params: body null / params mảng-lồng / khóa identity
 *      case-variant + prototype sống sót vào Data gửi BaseAPI;
 *  (2) normalize dùng chung: field cast nhận mảng lồng/object, redact
 *      không che dạng JSON "password":"...";
 *  (3) open-redirect: ký tự điều khiển trong adopt target + LoginForm
 *      router.push(next) không sanitize;
 *  (4) clear-cookie thiếu Secure ở production; decodeURIComponent appId
 *      ngoài try (URIError -> 500 thay 400).
 * dot-1278: inventory 16 -> 17 route khi dot-1274 thêm health/route.ts
 * (sync GET, unauth, hằng số {ok, app:'web-sso', port:3520}, middleware
 * exempt exact-match '/api/health'). Health vào EXCEPTIONS nên GUARDED
 * vẫn 13. Thứ tự merge parent: dot-530 -> dot-518 -> dot-1278 -> dot-1274;
 * trước dot-1274 test này đỏ đúng ở inventory/health/middleware (chưa có
 * health), sau dot-1274 mới xanh — không nới guard cho route khác.
 * dot-1354: sửa lock sso-adopt cho khớp cấu trúc thật — `status: 302` nằm
 * ở helper `redirectTo()` TRƯỚC handler GET (ngoài handlerSlice), handler
 * chỉ gọi `redirectTo(...)`. Assert 302 + Location tương đối trên helper/
 * toàn file và khóa từng lời gọi redirectTo + điều kiện trong handler;
 * không đổi hành vi route, không nới khóa 302/đích.
 * dot-2000: gỡ clients-data/route.ts (503 chết, không consumer trong
 * web-sso) — inventory 17 -> 16 route, GUARDED 13 -> 12; các khóa còn
 * lại giữ nguyên, không nới guard route nào.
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
  const idx = text.search(/export ((async )?function|const (GET|POST))/);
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

/** 16 route BFF thật của web-sso sau dot-2000 (đếm bằng walk, khóa cứng danh sách). */
const EXPECTED_ROUTES = [
  'apps/[appId]/route.ts', 'apps/route.ts', 'auth/login/route.ts',
  'auth/logout/route.ts', 'auth/session/route.ts', 'auth/sso-adopt/route.ts',
  'connection-status/route.ts',
  'drug-formulations/route.ts', 'drug-usage/route.ts', 'health/route.ts',
  'menu/route.ts',
  'quan-tri/menu-cay/route.ts', 'quan-tri/menu-dong-bo/route.ts',
  'quan-tri/menu-luoi/route.ts', 'quan-tri/nguoi-dung/route.ts',
  'quan-tri/sso-admin/route.ts',
];

const EXCEPTIONS = [
  'auth/login/route.ts', 'auth/logout/route.ts', 'auth/sso-adopt/route.ts',
  'health/route.ts',
];
const GUARDED = EXPECTED_ROUTES.filter((r) => !EXCEPTIONS.includes(r));

const EXPECTED_METHODS: Record<string, string[]> = {
  'apps/[appId]/route.ts': ['GET'],
  'apps/route.ts': ['GET'],
  'auth/login/route.ts': ['POST'],
  'auth/logout/route.ts': ['POST'],
  'auth/session/route.ts': ['GET'],
  'auth/sso-adopt/route.ts': ['GET'],
  'connection-status/route.ts': ['GET'],
  'drug-formulations/route.ts': ['GET'],
  'drug-usage/route.ts': ['GET'],
  'health/route.ts': ['GET'],
  'menu/route.ts': ['GET'],
  'quan-tri/menu-cay/route.ts': ['GET'],
  'quan-tri/menu-dong-bo/route.ts': ['GET'],
  'quan-tri/menu-luoi/route.ts': ['GET'],
  'quan-tri/nguoi-dung/route.ts': ['GET'],
  'quan-tri/sso-admin/route.ts': ['POST'],
};

/** Token parse/upstream đầu tiên phải nằm SAU guard ở từng route guarded. */
const AFTER_GUARD: Record<string, string[]> = {
  'apps/[appId]/route.ts': ['ctx.params', 'decodeURIComponent', 'getAppDetail('],
  'apps/route.ts': ['getRegAppList('],
  'auth/session/route.ts': [],
  'connection-status/route.ts': ['getOrgList(', 'getRegAppList('],
  'drug-formulations/route.ts': ['getDrugFormulationUsageList('],
  'drug-usage/route.ts': ['searchParams', 'getMediUsageList('],
  'menu/route.ts': ['getMenuList('],
  'quan-tri/menu-cay/route.ts': ['searchParams', 'getMenuListbyAppId('],
  'quan-tri/menu-dong-bo/route.ts': ['searchParams', 'getMenuListbyAppId(', 'getMenuList('],
  'quan-tri/menu-luoi/route.ts': ['searchParams', 'getMenuList('],
  'quan-tri/nguoi-dung/route.ts': ['searchParams', 'getSysUserPage('],
  'quan-tri/sso-admin/route.ts': ['req.json()', 'isSsoAdminAction(', 'callSsoAdmin(', 'addApplication(', 'delApplication('],
};

const OPERATOR = {
  userId: 'u-1', staffId: 's-1', userCode: '000000', userName: 'Quản trị',
  topOrganizeId: 'org-1', organizeId: 'org-1', roleIdList: ['r-1'],
  isRoot: false, isAdministrator: true, isHospAdministrator: false,
};

describe('dot518 inventory BFF route web-sso', () => {
  it('đúng 16 route, đúng method, không route lạ/thiếu', () => {
    expect(walkRoutes(apiRoot)).toEqual(EXPECTED_ROUTES);
    for (const rel of EXPECTED_ROUTES) {
      // Special-case duy nhất: health là sync `export function GET()`
      // (dot-1274, hằng số, không upstream) — 15 route còn lại bắt buộc
      // `export async function`, không nới regex async cho route khác.
      const pattern = rel === 'health/route.ts'
        ? /export function (\w+)\(\)/g
        : /export async function (\w+)/g;
      const methods = [...routeSrc(rel).matchAll(pattern)].map((m) => m[1]);
      expect(methods, rel).toEqual(EXPECTED_METHODS[rel]);
      if (rel === 'health/route.ts') {
        expect(routeSrc(rel), rel).not.toMatch(/export async function/);
      }
    }
    expect(EXCEPTIONS).toHaveLength(4);
    expect(GUARDED).toHaveLength(12);
  });

  it('không route nào tự mint JWT / đọc secret / trả token ra browser', () => {
    for (const rel of EXPECTED_ROUTES) {
      const text = routeSrc(rel);
      expect(text, rel).not.toMatch(/AppSecret|BFF_SESSION_SECRET|getAppToken\(|getUserToken\(|getServiceToken\(/);
      expect(text, rel).not.toMatch(/Authorization/);
    }
  });
});

describe('dot518 session guard 401 trước parse/allowlist/upstream', () => {
  it('12 route guarded: getSession(SESSION_COOKIE) + 401 đứng trước parse/upstream', () => {
    for (const rel of GUARDED) {
      const h = handlerSlice(routeSrc(rel));
      expectBefore(h, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'status: 401', rel);
      for (const token of AFTER_GUARD[rel] ?? []) {
        expectBefore(h, 'status: 401', token, `${rel} guard-trước-${token}`);
      }
    }
  });

  it('guard không dựa header/query danh tính do client gửi', () => {
    for (const rel of GUARDED) {
      const h = handlerSlice(routeSrc(rel));
      expect(h, rel).not.toMatch(/headers\.get\(['"](x-user|authorization|cookie)/i);
      expect(h, rel).not.toMatch(/searchParams\.get\(['"](userCode|userId|roleId|isRoot|isAdministrator)/);
    }
  });

  it('apps/[appId]: appId rỗng 400 sau guard, không gọi upstream khi rỗng', () => {
    const h = handlerSlice(routeSrc('apps/[appId]/route.ts'));
    expectBefore(h, 'status: 401', 'status: 400', 'apps/[appId]');
    expectBefore(h, 'status: 400', 'getAppDetail(', 'apps/[appId]');
    expect(h).toContain(".trim()");
  });

  it('CARRY apps/[appId]: decodeURIComponent hỏng (%) phải 400, không ném URIError 500', () => {
    const h = handlerSlice(routeSrc('apps/[appId]/route.ts'));
    // decode phải nằm trong try/catch hoặc có guard URIError tường minh.
    const decodeAt = h.indexOf('decodeURIComponent');
    const tryAt = h.indexOf('try {');
    const guarded = (tryAt >= 0 && tryAt < decodeAt) || /URIError|safeDecode/.test(h);
    expect(guarded, 'decodeURIComponent đang ngoài try -> appId "%" ném 500').toBe(true);
  });
});

describe('dot518 ngoại lệ login/logout/sso-adopt/health', () => {
  it('login: zod username/password bắt buộc, 400 trước CheckPwd, 401 sai, session chỉ sau verify', () => {
    const text = routeSrc('auth/login/route.ts');
    const h = handlerSlice(text);
    expect(text).toContain('z.object({ username: z.string().min(1), password: z.string().min(1) })');
    expectBefore(h, 'BodySchema.safeParse', 'status: 400', 'login parse');
    expectBefore(h, 'status: 400', 'checkPwd(', 'login 400-trước-upstream');
    expectBefore(h, 'checkPwd(', 'createSession(', 'login verify-trước-session');
    expect(h).toContain('if (!user?.id)');
    expect(h).toContain('status: 401');
    // Response chỉ userCode/userId — không password/token/role bịa.
    expect(h).toContain('user: { userCode: user.account, userId: user.id }');
    expect(h).not.toMatch(/password:|token:|roleIdList|isRoot|isAdministrator/);
    expect(h).toContain("res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt))");
  });

  it('logout: chỉ POST, destroy session + clear cookie, không upstream', () => {
    const h = handlerSlice(routeSrc('auth/logout/route.ts'));
    expect(h).toContain('destroySession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(h).toContain("res.headers.set('Set-Cookie', clearSessionCookieHeader())");
    expect(h).not.toMatch(/fetch\(|checkPwd|validateSsoToken|createSession/);
  });

  it('sso-adopt: session sẵn -> đích; không cookie SSO/token hỏng -> /login?next=; hợp lệ mới mint', () => {
    const text = routeSrc('auth/sso-adopt/route.ts');
    const h = handlerSlice(text);
    expectBefore(h, 'adoptTargetFromRequest(req)', 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'adopt target');
    expectBefore(h, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'validateSsoToken(', 'adopt session-trước-redis');
    expect(h).toContain('req.cookies.get(SSO_COOKIE)?.value');
    expect(h).toContain('if (!ssoToken) return redirectTo(loginLocation)');
    expect(h).toContain('if (!operator) return redirectTo(loginLocation)');
    expectBefore(h, 'validateSsoToken(', 'createSession(operator)', 'adopt validate-trước-mint');
    // dot-1354: 302 nằm ở helper redirectTo() trước handler (ngoài
    // handlerSlice) — khóa helper nguyên văn: Location tương đối lấy từ
    // tham số, Set-Cookie chỉ khi có, đúng một `status: 302` toàn file.
    const helperAt = text.indexOf('function redirectTo(');
    const handlerAt = text.indexOf('export async function GET');
    expect(helperAt).toBeGreaterThanOrEqual(0);
    expect(helperAt).toBeLessThan(handlerAt);
    const helper = text.slice(helperAt, handlerAt);
    expect(helper).toContain(
      'function redirectTo(location: string, setCookie?: string): NextResponse {',
    );
    expect(helper).toContain(
      'const headers: Record<string, string> = { Location: location };',
    );
    expect(helper).toContain("if (setCookie) headers['Set-Cookie'] = setCookie;");
    expect(helper).toContain('return new NextResponse(null, { status: 302, headers });');
    expect(text.match(/status: 302/g)).toHaveLength(1);
    // Handler khóa từng đích + điều kiện gọi redirectTo: session sẵn ->
    // target; không cookie SSO / token hỏng / lỗi bất ngờ -> loginLocation
    // tương đối; hợp lệ -> target kèm Set-Cookie session mới mint.
    expect(h).toContain('const loginLocation = `/login?next=${encodeURIComponent(target)}`;');
    expect(h).toContain('return redirectTo(target);');
    expect(h).toContain(
      'return redirectTo(\n      target,\n      sessionCookieHeader(session.id, session.expiresAt),\n    );',
    );
    expect(h.match(/redirectTo\(loginLocation\)/g)).toHaveLength(3);
    // Không redirect tuyệt đối theo Host/client ở bất cứ đâu trong file.
    expect(text).not.toMatch(/NextResponse\.redirect|headers\.get\(['"]host|req\.nextUrl\.origin/);
  });

  it('health: sync GET unauth, hằng số đúng {ok:true, app:web-sso, port:3520}, không session/upstream/env', () => {
    const text = routeSrc('health/route.ts');
    const h = handlerSlice(text);
    expect(h).toContain('export function GET() {');
    expect(h).not.toMatch(/export async function|export const (GET|POST)|export function (POST|PUT|PATCH|DELETE)/);
    expect(h).toContain("return NextResponse.json({ ok: true, app: 'web-sso', port: 3520 });");
    // Hằng số thuần: không đọc session/cookie/header/query, không upstream,
    // không lộ version/env/DB/secret qua health.
    expect(h).not.toMatch(
      /getSession|SESSION_COOKIE|SSO_COOKIE|cookies|headers|searchParams|fetch\(|process\.env|AppSecret|BFF_SESSION_SECRET|version/i,
    );
    expect(text).not.toMatch(/process\.env|AppSecret|BFF_SESSION_SECRET/);
  });

  it('middleware: exempt đúng /login + /api/health exact-match + /api/auth/ + asset; API không cookie 401; adopt rewrite kèm header', () => {
    const text = src('middleware.ts');
    expect(text).toContain("pathname === '/login'");
    // Health exempt exact-match duy nhất — prefix '/api/health/' hay
    // '/api/healthXYZ' không được lọt qua startsWith.
    expect(text).toContain("pathname === '/api/health'");
    expect(text).not.toContain("pathname.startsWith('/api/health");
    expectBefore(text, "pathname === '/api/health'", "pathname.startsWith('/api/')", 'middleware health-trước-api-401');
    expect(text).toContain("pathname.startsWith('/api/auth/')");
    expect(text).toContain("pathname.startsWith('/_next/')");
    expect(text).toContain("pathname === '/favicon.ico'");
    expectBefore(text, "pathname.startsWith('/api/')", 'status: 401', 'middleware api-401');
    expect(text).toContain("requestHeaders.set('x-adopt-next', pathname + req.nextUrl.search)");
    expect(text).toContain('NextResponse.rewrite(adopt');
    // Middleware chỉ kiểm có cookie — route/page vẫn tự getSession (lớp 2).
    expect(text).not.toMatch(/import \{[^}]*getSession/);
    expect(src('lib/require-operator.ts')).toContain("if (!operator) redirect('/login')");
  });
});

const EXPECTED_ACTIONS = [
  'GetShortcutMenuList', 'SaveShortcutMenu', 'GetUserDutyList', 'GetDutyTotalList',
  'GetOrgTreeSelectJson', 'GetNoticeList', 'NoticeStuRead', 'GetPermissionTree',
  'GetMenuTreeSelectJson', 'GetAppMenuTreeGridJson', 'GetTreeGridJson',
  'GetMenuFormJson', 'SubmitMenuForm', 'DeleteMenuForm', 'SubmitMenuSync',
  'GetRoleList', 'GetRoleGridJson', 'GetRoleFormJson', 'SubmitRoleForm',
  'SubmitRoleUser', 'DeleteRoleForm', 'GetUserGridJson', 'GetSysUserSelectorTree',
  'UpdateUserRole', 'GetSysLogGridJson',
];

describe('dot518 allowlist exact-match sso-admin (25 + 2 manage)', () => {
  it('SSO_ADMIN_ACTIONS đúng 25 action thật, không trùng, không action auth/token', () => {
    expect([...SSO_ADMIN_ACTIONS]).toEqual(EXPECTED_ACTIONS);
    expect(new Set(SSO_ADMIN_ACTIONS).size).toBe(25);
    for (const banned of ['CheckPwd', 'GetUserToken', 'GetAppToken', 'AddApplication', 'DelApplication']) {
      expect(isSsoAdminAction(banned), banned).toBe(false);
    }
  });

  it('exact-match: case-variant / khoảng trắng / tiền-hậu tố / prototype / mảng / object đều false', () => {
    for (const ok of EXPECTED_ACTIONS) expect(isSsoAdminAction(ok), ok).toBe(true);
    for (const bad of [
      'getrolegridjson', 'GETROLEGRIDJSON', 'GetRoleGridJson ', ' GetRoleGridJson',
      'GetRoleGridJson/extra', '../GetRoleGridJson', 'GetRoleGridJson\u0000',
      'constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf', 'prototype',
      '', null, undefined, 42, true, ['GetRoleGridJson'], [['GetRoleGridJson']],
      { toString: () => 'GetRoleGridJson' }, { action: 'GetRoleGridJson' },
    ]) {
      expect(isSsoAdminAction(bad), String(bad)).toBe(false);
    }
  });

  it('route: guard 401 -> parse 400 -> Add/Del === -> allowlist 403 -> upstream; thứ tự khóa cứng', () => {
    const h = handlerSlice(routeSrc('quan-tri/sso-admin/route.ts'));
    expectBefore(h, 'status: 401', 'req.json()', 'sso-admin guard-trước-parse');
    expectBefore(h, 'req.json()', 'status: 400', 'sso-admin parse-400');
    expect(h).toContain("body.action === 'AddApplication' || body.action === 'DelApplication'");
    expectBefore(h, "body.action === 'AddApplication'", 'isSsoAdminAction(body.action)', 'sso-admin manage-trước-allowlist');
    expectBefore(h, 'isSsoAdminAction(body.action)', 'status: 403', 'sso-admin allowlist-403');
    expectBefore(h, 'status: 403', 'callSsoAdmin(operator, body.action, gridParams)', 'sso-admin 403-trước-upstream');
    // Không dispatch động theo chuỗi client ngoài allowlist.
    expect(h).not.toMatch(/\[body\.action\]|\$\{body\.action\}/);
    expect(src('lib/sso-admin.ts')).toContain('`/api/ssoadmin/${action}`');
  });

  it('CARRY sso-admin body/params: null/mảng/chuỗi phải 400, không ném ngoài try / không String() mảng lồng', () => {
    const h = handlerSlice(routeSrc('quan-tri/sso-admin/route.ts'));
    // body=null hiện tại: `body.params` nằm ngoài try -> TypeError 500.
    const hasBodyGuard = /body === null|!body|Array\.isArray\(body\)|typeof body|safeParse/.test(h);
    expect(hasBodyGuard, 'thiếu guard body null/mảng/chuỗi trước body.params').toBe(true);
    // params.appId=[['x']] / {} hiện qua String(...) thành 'x'/'[object Object]' gửi Manage.
    expect(h, 'không được String() ép kiểu params manage').not.toMatch(/String\(params\.(appId|appName|domain|host|authId)/);
  });
});

describe('dot518 sanitize identity/envelope', () => {
  it('ssoAdminIdentity đúng 8 field từ session, mặc định an toàn, không token/password', () => {
    expect(ssoAdminIdentity(OPERATOR)).toEqual({
      userCode: '000000', userId: 'u-1', staffId: 's-1', topOrganizeId: 'org-1',
      roleIdList: ['r-1'], isRoot: false, isAdministrator: true, isHospAdministrator: false,
    });
    expect(ssoAdminIdentity({})).toEqual({
      userCode: '', userId: '', staffId: '', topOrganizeId: '',
      roleIdList: [], isRoot: false, isAdministrator: false, isHospAdministrator: false,
    });
    const withSecrets = ssoAdminIdentity({
      ...OPERATOR,
      ...({ token: 't', access_token: 'a', password: 'p' } as Record<string, unknown>),
    } as typeof OPERATOR);
    expect(Object.keys(withSecrets)).not.toContain('token');
    expect(JSON.stringify(withSecrets)).not.toContain('access_token');
  });

  it('callSsoAdmin: identity spread SAU params, envelope AppId/OrganizeId/Timestamp server-side', () => {
    const text = src('lib/sso-admin.ts');
    expect(text).toContain('const data = { ...params, ...ssoAdminIdentity(full) }');
    expect(text).toContain('{ AppId: BFF_APP_ID, OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: data }');
    expect(text).toContain("if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức')");
    expect(BFF_APP_ID).toBe('His.NextJS');
    expect(BASE_API_LICENSE).toBe('HIS.BaseAPI');
  });

  it('CARRY case-variant/prototype params: khóa UserCode/IsRoot/USERCODE/__proto__ không được sống vào Data', () => {
    const text = src('lib/sso-admin.ts') + routeSrc('quan-tri/sso-admin/route.ts');
    // .NET binding không phân biệt case: chỉ spread identity camelCase là
    // chưa đủ — phải strip khóa identity/envelope mọi case + prototype.
    const strips = /__proto__|constructor|toLowerCase\(\)|delete\s+\w+\[|sanitize|stripIdentity|IDENTITY_KEYS/.test(text);
    expect(strips, 'params case-variant/prototype chưa bị strip trước upstream').toBe(true);
  });

  it('manageEnvelope: AppId caller mặc định His.NextJS, OrganizeId/Data đúng vị trí, khóa exact-case', () => {
    expect(MANAGE_APP_ID).toBe('His.NextJS');
    expect(MANAGE_TOKEN_TARGET).toBe('API.Manage');
    const env = manageEnvelope({ AppId: 'evil', OrganizeId: 'evil' }, 'org-1');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(Object.keys(env)).toEqual(['AppId', 'OrganizeId', 'Timestamp', 'Data']);
    // Chỉ getAppDetail được đặt envelope AppId = appId tra cứu (có chủ đích).
    const manage = src('lib/manage-api.ts');
    expect(manage).toContain('manageEnvelope(\'\', organizeId, cleanId)');
    expect(manage).not.toMatch(/manageEnvelope\([^)]*,\s*organizeId,\s*app\./);
  });

  it('normalizeOperator: map PascalCase tường minh, case-variant lạ bị bỏ, mảng lồng bị lọc', () => {
    const op = normalizeOperator({
      UserId: 'u-1', UserCode: '000000', UserName: 'Quản trị', TopOrganizeId: 'org-1',
      RoleIdList: ['r-1', ['r-evil'], { id: 'r-2' }, 42, null],
      yfbmCodeList: [['kho-1'], 'kho-2'],
      IsRoot: 'true', IsAdministrator: 1,
      userid: 'evil', USERCODE: 'evil', isroot: true, password: 'p', userPassword: 'p',
    });
    expect(op?.userId).toBe('u-1');
    expect(op?.userCode).toBe('000000');
    expect(op?.roleIdList).toEqual(['r-1']);
    expect(op?.yfbmCodeList).toEqual(['kho-2']);
    expect(op?.isRoot).toBeUndefined();
    expect(op?.isAdministrator).toBeUndefined();
    expect(JSON.stringify(op)).not.toContain('evil');
    expect(JSON.stringify(op)).not.toContain('userPassword');
    // camelCase thuần (không phải JSON Redis PascalCase) không tự thành danh tính.
    const camel = normalizeOperator({ userId: 'u-9', userCode: '999999', isRoot: true });
    expect(camel?.userId).toBeNull();
    expect(camel?.userCode).toBeNull();
    expect(normalizeOperator(null)).toBeNull();
    // Mảng lồng không tự thành danh tính (validateSsoToken từ chối tiếp theo).
    expect(normalizeOperator([['UserId', 'u-1']])?.userId).toBeNull();
    expect(normalizeOperator('UserId=u-1')).toBeNull();
  });

  it('validateSsoToken: SIDELINED/rỗng/hỏng/thiếu danh tính -> null; sống -> expire đúng OHIS: 1800', async () => {
    const expire = vi.fn().mockResolvedValue(1);
    expect(await validateSsoToken('', { get: vi.fn(), expire })).toBeNull();
    expect(await validateSsoToken('tok', { get: vi.fn().mockResolvedValue('SIDELINED'), expire })).toBeNull();
    expect(await validateSsoToken('tok', { get: vi.fn().mockResolvedValue('{hong'), expire })).toBeNull();
    expect(await validateSsoToken('tok', {
      get: vi.fn().mockResolvedValue(JSON.stringify({ UserId: null, UserCode: null })), expire,
    })).toBeNull();
    expect(expire).not.toHaveBeenCalled();
    const get = vi.fn().mockResolvedValue(JSON.stringify({ UserId: 'u-1', UserCode: '000000' }));
    const op = await validateSsoToken('tok-1', { get, expire });
    expect(op?.userCode).toBe('000000');
    expect(get).toHaveBeenCalledWith('OHIS:tok-1');
    expect(expire).toHaveBeenCalledWith('OHIS:tok-1', 1800);
    expect(REDIS_KEY_PREFIX).toBe('OHIS');
    expect(ssoRedisKey('abc')).toBe('OHIS:abc');
    expect(SSO_SESSION_TTL_SECONDS).toBe(1800);
  });

  it('normalizeSysUser/RegApp: chỉ field an toàn, secret + field lạ + case-variant secret bị loại', () => {
    const user = normalizeSysUser({
      id: 'u-1', account: '000000', name: 'Quản trị', locked: false,
      userPassword: 'p1', userSecretkey: 's1', UserPassword: 'p2', USERSECRETKEY: 's2',
      token: 't', __proto__: { isRoot: true },
    });
    for (const key of Object.keys(user)) {
      expect([
        'account', 'departmentCode', 'departmentName', 'gh', 'id', 'languageType',
        'locked', 'name', 'organizeId', 'organizeName', 'topOrganizeId', 'zt',
      ]).toContain(key);
    }
    expect(user).toMatchObject({ id: 'u-1', account: '000000', name: 'Quản trị', locked: false });
    expect(JSON.stringify(user)).not.toMatch(/p1|s1|p2|s2|userPassword|userSecretkey/);
    expect(() => normalizeSysUser({ id: [['u-1']], account: '000000' })).toThrow();
    expect(() => normalizeSysUser({ id: 'u-1', account: { x: 1 } })).toThrow();

    const app = normalizeRegApp({
      AuthId: 'a-1', AppId: 'His.NextJS', AppName: 'BFF', Domain: '', Host: '', AuthType: 2,
      AppSecret: 'secret', appSecret: 'secret2', zt: '1',
    });
    expect(app).toEqual({ authId: 'a-1', appId: 'His.NextJS', appName: 'BFF', domain: '', host: '', authType: 2 });
    expect(normalizeRegApp({ AppId: [['His.NextJS']], AuthType: '2' }))
      .toEqual({ authId: '', appId: '', appName: '', domain: '', host: '', authType: null });
  });

  it('redactLogDescription: che password/token/secret/Bearer mọi case thường', () => {
    expect(redactLogDescription('password=abc123 xong')).toBe('password=*** xong');
    expect(redactLogDescription('Password : abc123')).toBe('Password : ***');
    expect(redactLogDescription('token: abc secret=xyz appsecret=q')).toBe('token: *** secret=*** appsecret=***');
    expect(redactLogDescription('Bearer abc.def')).toBe('Bearer ***');
    expect(redactLogDescription(null)).toBeNull();
    const grid = normalizeSysLogGrid({
      rows: [{ Id: '1', Account: '000000', Description: 'pwd=abc123' }], total: 1, page: 1, records: 1,
    });
    expect(grid.rows[0]?.description).toBe('pwd=***');
    expect(() => normalizeSysLogGrid({ rows: 'khong-phai-mang' })).toThrow('không đúng định dạng'); // dot-2164
  });

  it('CARRY sanitize mảng lồng/object + redact JSON: field string phải string|null, secret JSON phải che', () => {
    // Cast `as string|null` hiện nhận nguyên mảng lồng/object từ upstream.
    expect(normalizeShortcutMenu({ id: '1', appId: [['CIS']], menuUrl: { href: '/x' } }).appId).toBeNull();
    expect(normalizeShortcutMenu({ id: [['1']], menuName: { x: 1 } }).id).toBe('');
    expect(normalizeRole({ id: 'r1', code: [['QT']], organizeId: { id: 'org' } }).code).toBeNull();
    expect(normalizeTreeNode({ id: 'n1', parentId: [['p']], value: { v: 1 } }).parentId).toBeNull();
    expect(normalizeNotice({ id: 'n1', content: [['noi-dung']], createTime: { t: 1 } }).content).toBeNull();
    // Dạng JSON trong Sys_Log description hiện lọt nguyên secret;
    // "Authorization: Bearer <token>" chỉ che chữ Bearer, token còn nguyên.
    expect(redactLogDescription('{"password":"abc123"}')).not.toContain('abc123');
    expect(redactLogDescription('{"token": "abc123"}')).not.toContain('abc123');
    expect(redactLogDescription('Authorization: Bearer abc.def')).not.toContain('abc.def');
  });
});

describe('dot518 session TTL/cookie', () => {
  it('cookie riêng SSO + cookie SSO .NET đúng tên; HttpOnly/Lax/Path/Max-Age, Secure chỉ production', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_sso');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
    try {
      vi.stubEnv('NODE_ENV', 'development');
      const dev = sessionCookieHeader('sid-1', Date.now() + 30 * 60 * 1000);
      expect(dev).toContain('ohis_next_session_sso=sid-1');
      expect(dev).toContain('HttpOnly');
      expect(dev).toContain('SameSite=Lax');
      expect(dev).toContain('Path=/');
      expect(dev).toMatch(/Max-Age=(179\d|1800)/);
      expect(dev).not.toContain('Secure');
      vi.stubEnv('NODE_ENV', 'production');
      expect(sessionCookieHeader('sid-1', Date.now() + 1000)).toContain('; Secure');
    } finally {
      vi.unstubAllEnvs();
    }
    const clear = clearSessionCookieHeader();
    expect(clear).toContain('ohis_next_session_sso=;');
    expect(clear).toContain('Max-Age=0');
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('SameSite=Lax');
    expect(clear).toContain('Path=/');
  });

  it('CARRY clear-cookie production phải có Secure như set-cookie', () => {
    try {
      vi.stubEnv('NODE_ENV', 'production');
      expect(clearSessionCookieHeader()).toContain('; Secure');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('TTL trượt 30 phút: còn hạn gia hạn, quá hạn xóa, destroy mất ngay, khóa prototype không trúng', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-19T10:00:00'));
      const { id, expiresAt } = createSession(OPERATOR);
      expect(expiresAt - Date.now()).toBe(30 * 60 * 1000);
      expect(id).toMatch(/^[0-9a-f-]{36}$/);
      vi.advanceTimersByTime(29 * 60 * 1000);
      expect(getSession(id)?.userCode).toBe('000000');
      vi.advanceTimersByTime(29 * 60 * 1000);
      expect(getSession(id)?.userCode).toBe('000000');
      vi.advanceTimersByTime(31 * 60 * 1000);
      expect(getSession(id)).toBeNull();
      const second = createSession(OPERATOR);
      destroySession(second.id);
      expect(getSession(second.id)).toBeNull();
      for (const bad of [undefined, null, '', 'khong-ton-tai', '__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
        expect(getSession(bad), String(bad)).toBeNull();
      }
      destroySession('__proto__');
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
    expect(src('lib/session.ts')).toContain('const SESSION_TTL_MS = 30 * 60 * 1000');
    expect(src('lib/session.ts')).toContain('randomUUID()');
  });

  it('session route chỉ trả userCode/userName/userId, 401 khi không phiên', () => {
    const h = handlerSlice(routeSrc('auth/session/route.ts'));
    expect(h).toContain('user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId }');
    expect(h).toContain('{ ok: false, user: null }, { status: 401 }');
    expect(h).not.toMatch(/token|roleIdList|isRoot|topOrganizeId/);
  });
});

describe('dot518 open-redirect adopt/login', () => {
  it('resolveAdoptTarget: chỉ path tương đối cùng origin', () => {
    expect(resolveAdoptTarget('/')).toBe('/');
    expect(resolveAdoptTarget('/workspace')).toBe('/workspace');
    expect(resolveAdoptTarget('/quan-tri/menu?x=1')).toBe('/quan-tri/menu?x=1');
    for (const bad of [
      null, undefined, '', '//evil.example', '///evil.example', 'https://evil.example',
      'http://evil.example/x', '/\\evil.example', '\\\\evil.example', 'javascript:alert(1)',
      'data:text/html,x', ' //evil.example', '\t//evil.example', 'workspace',
      '／／evil.example',
    ]) {
      expect(resolveAdoptTarget(bad), String(bad)).toBe('/');
    }
  });

  it('adoptTargetFromRequest: cả query/raw URL/header đều qua resolveAdoptTarget', () => {
    const mk = (next: string | null, header: string | null = null) => ({
      nextUrl: { searchParams: new URLSearchParams(next === null ? '' : { next }) },
      url: 'http://127.0.0.1:3520/api/auth/sso-adopt',
      headers: { get: (name: string) => (name === 'x-adopt-next' ? header : null) },
    });
    expect(adoptTargetFromRequest(mk('/workspace'))).toBe('/workspace');
    expect(adoptTargetFromRequest(mk('//evil.example'))).toBe('/');
    expect(adoptTargetFromRequest(mk(null, '/quan-tri'))).toBe('/quan-tri');
    expect(adoptTargetFromRequest(mk(null, 'https://evil.example'))).toBe('/');
    expect(adoptTargetFromRequest(mk(null, '//evil.example'))).toBe('/');
    expect(adoptTargetFromRequest({
      nextUrl: { searchParams: new URLSearchParams() },
      url: 'http://127.0.0.1:3520/api/auth/sso-adopt?next=%2F%2Fevil.example',
      headers: { get: () => null },
    })).toBe('/');
  });

  it('CARRY open-redirect: ký tự điều khiển trong next phải về /, LoginForm phải sanitize next', () => {
    for (const bad of ['/\r\nLocation: https://evil.example', '/\n/evil', '/\0/evil', '/\t/evil']) {
      expect(resolveAdoptTarget(bad), JSON.stringify(bad)).toBe('/');
    }
    const form = src('components/LoginForm.tsx');
    expect(form, 'LoginForm không được router.push(next thô)').not.toContain("router.push(searchParams.get('next') ?? '/')");
    expect(form).toMatch(/resolveAdoptTarget|safeNext|sanitizeNext|startsWith\('\/'\)/);
  });
});
