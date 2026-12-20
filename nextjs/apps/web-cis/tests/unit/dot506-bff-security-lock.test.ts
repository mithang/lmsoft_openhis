import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-506: khóa TĨNH bảo mật BFF web-cis (chỉ đọc text, không import
 * production code, không secret). Khóa 3 lớp theo evidence tại base:
 * 1) session guard mọi route trừ login/logout công khai có chủ đích;
 * 2) allowlist invoke/write (403) sau guard (401), trước upstream;
 * 3) sanitize identity: identity từ session, không trả token/password.
 * Thêm route mới / bỏ guard / nới allowlist / lộ identity đều làm đỏ —
 * muốn đổi phải sửa test này có chủ đích kèm quyết định auth tương ứng.
 * Giới hạn: khóa tĩnh theo text; alias/import vòng hoặc guard đặt trong
 * helper mới nằm ngoài khóa (sẽ đỏ để người sửa khai báo lại ở đây).
 * LƯU Ý: viết khi cổng tài nguyên đóng — CHƯA chạy, queued cho verifier.
 * dot-1276: thêm health/route.ts unauth vào inventory + ngoại lệ riêng
 * (35→36 route), khóa middleware exempt exact-match '/api/health' và
 * dot-2027: thêm sso-admin/route.ts guard trực tiếp GetRoleList đọc.
 * Lưu ý số thật: base 6eb6d5f5e chỉ có 35 route (khóa cũ ghi 36 đã đỏ
 * sẵn trước dot-2027); thêm sso-admin → 36 route/27 trực tiếp.
 * health hằng số không session/env.
 */
const APP = process.cwd();
const read = (rel: string) => readFileSync(join(APP, rel), 'utf8');

function routeFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...routeFiles(full));
    else if (entry.name === 'route.ts') {
      out.push(relative(APP, full).split(sep).join('/'));
    }
  }
  return out.sort();
}

const ROUTES = routeFiles(join(APP, 'src/app/api'));
const PUBLIC = ['src/app/api/auth/login/route.ts', 'src/app/api/auth/logout/route.ts'];
const SSO_ADOPT = 'src/app/api/auth/sso-adopt/route.ts';
/**
 * Ngoại lệ không session-guard: health (dot-1276: unauth, hằng số
 * { ok, app, port }, không đọc session/env; khóa riêng bên dưới).
 * Thêm ngoại lệ mới phải sửa test này có chủ đích.
 */
const HEALTH = 'src/app/api/health/route.ts';
const CATALOG = [
  'src/app/api/danh-muc/[slug]/route.ts',
  'src/app/api/danh-muc/khoa/route.ts',
  'src/app/api/quan-ly-giuong/route.ts',
];
const USERS = [
  'src/app/api/nguoi-dung/[account]/route.ts',
  'src/app/api/nguoi-dung/route.ts',
];
const DIRECT = ROUTES.filter(
  (r) =>
    !PUBLIC.includes(r) && r !== SSO_ADOPT && r !== HEALTH && !CATALOG.includes(r) && !USERS.includes(r),
);
const GUARD = 'getSession(req.cookies.get(SESSION_COOKIE)?.value)';

describe('dot-506 khóa tĩnh session guard BFF web-cis', () => {
  it('đúng 36 route; phân loại guard khớp evidence (27 trực tiếp + sso-adopt + health + 3 catalog + 2 users + 2 công khai)', () => {
    expect(ROUTES).toHaveLength(36);
    expect(DIRECT).toHaveLength(27);
    expect(27 + 1 + 1 + 3 + 2 + 2).toBe(36);
    for (const r of [...PUBLIC, SSO_ADOPT, HEALTH, ...CATALOG, ...USERS]) {
      expect(ROUTES, r).toContain(r);
    }
  });

  it('health (dot-1276): unauth hằng số {ok,web-cis,3534}; middleware exempt exact-match /api/health', () => {
    const health = read(HEALTH);
    expect(health).toContain('export function GET()');
    expect(health).toContain("NextResponse.json({ ok: true, app: 'web-cis', port: 3534 })");
    // Unauth thật: không session/cookie/query/env/upstream, không 401-guard giả.
    expect(health).not.toMatch(/getSession|SESSION_COOKIE|cookies|searchParams|process\.env|fetch\(/);
    expect(health).not.toContain('status: 401');

    const mw = read('src/middleware.ts');
    // Exact-match duy nhất cho health — prefix '/api/health*' không được exempt.
    expect(mw).toContain("pathname === '/api/health'");
    expect(mw).not.toContain("startsWith('/api/health");
    // Các exempt cũ giữ nguyên, không nới guard khác nhân tiện health.
    expect(mw).toContain("pathname === '/login'");
    expect(mw).toContain("pathname.startsWith('/api/auth/')");
  });

  it('mọi route trực tiếp: getSession từ SESSION_COOKIE và trả 401 khi không có session', () => {
    for (const r of DIRECT) {
      const src = read(r);
      expect(src, r).toContain(GUARD);
      expect(src, r).toMatch(/if \(!operator\)|if \(!getSession\(/);
      expect(src, r).toContain('status: 401');
    }
  });

  it('route catalog/users: guard qua helper + unauthorized helper; helper thật sự gọi getSession và trả 401', () => {
    for (const r of CATALOG) {
      expect(read(r), r).toContain('getCatalogOperator(req)');
      expect(read(r), r).toContain('catalogUnauthorized()');
    }
    for (const r of USERS) {
      expect(read(r), r).toContain('getUsersOperator(req)');
      expect(read(r), r).toContain('usersUnauthorized()');
    }
    const catalog = read('src/lib/catalog.ts');
    const users = read('src/lib/users.ts');
    expect(catalog).toContain(`return ${GUARD};`);
    expect(users).toContain(`return ${GUARD};`);
    expect(catalog).toMatch(/catalogUnauthorized\(\)[\s\S]*?status: 401/);
    expect(users).toMatch(/usersUnauthorized\(\)[\s\S]*?status: 401/);
  });

  it('sso-adopt: đã có session thì qua, chưa có phải validate token SSO, hỏng thì về /login (không mint session mù)', () => {
    const src = read(SSO_ADOPT);
    expect(src).toContain(`if (${GUARD})`);
    expect(src).toContain('validateSsoToken(ssoToken)');
    expect(src).toContain('if (!operator) return redirectTo(loginLocation)');
    expect(src.indexOf('await validateSsoToken(ssoToken)')).toBeLessThan(src.indexOf('createSession(operator)'));
  });

  it('login/logout công khai đúng vai: login verify CheckPwd mới createSession; logout destroy + clear cookie', () => {
    const login = read(PUBLIC[0]);
    expect(login).toContain('checkPwd(parsed.data.username, parsed.data.password)');
    expect(login.indexOf('await checkPwd(')).toBeLessThan(login.indexOf('createSession({'));
    const logout = read(PUBLIC[1]);
    expect(logout).toContain('destroySession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(logout).toContain('clearSessionCookieHeader()');
  });
});

describe('dot-506 khóa tĩnh allowlist invoke/write', () => {
  it('invoke: guard 401 → allowlist CIS_WORKSPACES 403 → invokeCis; không gọi service/method client khai ngoài danh sách', () => {
    const src = read('src/app/api/cis/invoke/route.ts');
    expect(src).toContain('Object.values(CIS_WORKSPACES).map((w) => `${w.service}.${w.method}`)');
    expect(src).toContain('INVOKE_ALLOWLIST.has(`${parsed.data.service}.${parsed.data.method}`)');
    const guard = src.indexOf('status: 401');
    const allow = src.indexOf('status: 403');
    const upstream = src.indexOf('await invokeCis(');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(allow);
    expect(allow).toBeLessThan(upstream);
  });

  it('write: guard 401 → findCisWriteAction 403 → invokeCis bằng service/method từ allowlist server-side', () => {
    const src = read('src/app/api/cis/write/route.ts');
    expect(src).toContain('findCisWriteAction(parsed.data.slug, parsed.data.action)');
    expect(src).toContain('invokeCis(cfg.service, cfg.method,');
    const guard = src.indexOf('status: 401');
    const allow = src.indexOf('status: 403');
    const upstream = src.indexOf('await invokeCis(');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(allow);
    expect(allow).toBeLessThan(upstream);
  });
});

describe('dot-506 khóa tĩnh sanitize identity', () => {
  it('Body invoke/write không nhận identity từ client; identity tiêm từ operator của session', () => {
    const invoke = read('src/app/api/cis/invoke/route.ts');
    const write = read('src/app/api/cis/write/route.ts');
    expect(invoke).toMatch(/const Body = z\.object\(\{\s*\/\/ dot-1597:[^\n]*\n\s*service: z\.string\(\)\.trim\(\)\.min\(1\),\s*method: z\.string\(\)\.trim\(\)\.min\(1\),\s*args: z\.record\(z\.unknown\(\)\)\.optional\(\),\s*\}\);/);
    expect(write).toMatch(/const Body = z\.object\(\{\s*\/\/ dot-1597:[^\n]*\n\s*slug: z\.string\(\)\.trim\(\)\.min\(1\),\s*action: z\.string\(\)\.trim\(\)\.min\(1\),\s*args: z\.record\(z\.unknown\(\)\)\.optional\(\),\s*\}\);/);
    for (const src of [invoke, write]) {
      expect(src).toContain('cleanOperatorIdentity(operator)');
      expect(src).not.toContain('parsed.data.account');
      expect(src).not.toContain('parsed.data.userId');
      expect(src).not.toContain('parsed.data.organizeId');
    }
    const identity = read('src/lib/operator-identity.ts');
    expect(identity).toContain(
      'account: orUndefined(firstNonBlank(operator.userCode))',
    );
    expect(identity).toContain(
      'userId: orUndefined(firstNonBlank(operator.userId))',
    );
    expect(identity).toContain(
      'firstNonBlank(operator.organizeId, operator.topOrganizeId)',
    );
  });

  it('auth/session chỉ trả userCode/userName/userId; không route nào trả token/password/secret trong JSON', () => {
    const session = read('src/app/api/auth/session/route.ts');
    expect(session).toContain(
      'user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId }',
    );
    expect(session).not.toContain('...operator');
    for (const r of ROUTES) {
      for (const line of read(r).split('\n')) {
        if (line.includes('NextResponse.json')) {
          expect(line, `${r}: ${line.trim()}`).not.toMatch(/token|password|secret/i);
        }
      }
    }
  });

  it('toPublicUser xóa userPassword/userSecretkey và schema không chứa 2 field đó', () => {
    const users = read('src/lib/users.ts');
    // dot-1376: strip denylist case-insensitive thay xóa đúng-case
    expect(users).toContain('stripCisSensitive(parsed');
    const schema = users.slice(
      users.indexOf('export const SysUserRowSchema'),
      users.indexOf('export function toPublicUser'),
    );
    expect(schema.length).toBeGreaterThan(0);
    expect(schema).not.toContain('userPassword:');
    expect(schema).not.toContain('userSecretkey:');
  });

  it('cookie session HttpOnly + SameSite=Lax + Secure ở production; clear cookie Max-Age=0', () => {
    const session = read('src/lib/session.ts');
    expect(session).toContain('HttpOnly; SameSite=Lax; Path=/; Max-Age=');
    expect(session).toContain("process.env.NODE_ENV === 'production' ? '; Secure' : ''");
    expect(session).toContain('HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  });
});
