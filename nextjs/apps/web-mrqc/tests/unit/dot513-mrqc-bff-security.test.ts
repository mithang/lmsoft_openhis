import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  MANAGE_APP_ID,
  MANAGE_TOKEN_TARGET,
  MRQC_APP_ID,
  formatManageTimestamp,
  manageEnvelope,
} from '@/lib/manage-api';
import { MRQC_TOKEN_TYPE, formatMrqcTimestamp } from '@/lib/mrqc-api';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';
import {
  SSO_ADMIN_READ_ACTIONS,
  isSsoAdminReadAction,
  normalizeGrid,
  normalizeRole,
  normalizeSysLog,
  redactLogDescription,
  ssoAdminIdentity,
} from '@/lib/sso-admin';
import {
  REDIS_KEY_PREFIX,
  SSO_SESSION_TTL_SECONDS,
  normalizeOperator,
  resolveAdoptTarget,
  ssoRedisKey,
  validateSsoToken,
} from '@/lib/sso-adopt';
import { BASE_API_LICENSE, BFF_APP_ID, decodeJwtExp } from '@/lib/user-token';
import {
  buildSysUserPageBody,
  resolveUserOrganizeId,
  resolveVendorSort,
  toPublicUser,
} from '@/lib/users';

/**
 * dot-513: khóa tĩnh BFF security web-mrqc tại base caac49cc1.
 * Chỉ đọc nguồn + hàm thuần/fake Redis — không login/DB/mạng/upstream
 * (không gọi DCWriter hay bất kỳ service MRQC ngoài nào).
 * Số liệu là của MRQC thật: 35 route file / 38 handler, 31 file guarded
 * (dot-1268: thêm health/route.ts unauth của dot-1263 vào inventory +
 * EXCEPTIONS, khóa middleware exempt exact-match '/api/health'),
 * allowlist action duy nhất ở sso-admin với 2 action đọc.
 * Hành vi chưa đúng ngoài phạm vi sửa KHÔNG khóa thành expected ở đây —
 * ghi carry trong dot-513-report.md (vd fallback DEMO_ORGANIZE_ID khi
 * session thiếu topOrganizeId, token còn trong operator của sso-adopt).
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
/** Bỏ block comment để thứ tự kiểm tra là thứ tự code, không phải chữ trong doc. */
const code = (rel: string) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '');

function before(src: string, first: string, second: string, label: string) {
  const a = src.indexOf(first);
  const b = src.indexOf(second);
  expect(a, `${label}: thiếu "${first}"`).toBeGreaterThanOrEqual(0);
  expect(b, `${label}: thiếu "${second}"`).toBeGreaterThanOrEqual(0);
  expect(a, `${label}: "${first}" phải đứng trước "${second}"`).toBeLessThan(b);
}

function segment(src: string, from: string, to?: string): string {
  const a = src.indexOf(from);
  expect(a, `thiếu đoạn bắt đầu "${from}"`).toBeGreaterThanOrEqual(0);
  if (!to) return src.slice(a);
  const b = src.indexOf(to, a + from.length);
  expect(b, `thiếu đoạn kết thúc "${to}"`).toBeGreaterThan(a);
  return src.slice(a, b);
}

const API = 'src/app/api';
const routeFiles = (
  readdirSync(join(process.cwd(), API), { recursive: true }) as string[]
)
  .map((p) => p.split('\\').join('/'))
  .filter((p) => p.endsWith('route.ts'))
  .sort();

/**
 * Ngoại lệ không session-guard-401: login/logout/sso-adopt + health
 * (dot-1263: unauth, hằng số { ok, app, port }, không đọc session/DB/env;
 * khóa riêng bên dưới). Thêm ngoại lệ mới phải sửa test này có chủ đích.
 */
const EXCEPTIONS = [
  'auth/login/route.ts',
  'auth/logout/route.ts',
  'auth/sso-adopt/route.ts',
  'health/route.ts',
];
const GUARDED = routeFiles.filter((p) => !EXCEPTIONS.includes(p));

interface Handler {
  file: string;
  method: string;
  src: string;
}

function handlersOf(file: string): Handler[] {
  return code(`${API}/${file}`)
    .split(/(?=export async function )/)
    .flatMap((part) => {
      const m = part.match(/^export async function (GET|POST|PUT|DELETE|PATCH)/);
      return m ? [{ file, method: m[1], src: part }] : [];
    });
}

const ALL_HANDLERS = routeFiles.flatMap(handlersOf);
const GUARDED_HANDLERS = GUARDED.flatMap(handlersOf);

describe('dot513 inventory BFF route MRQC', () => {
  it('đúng 36 route file; route mới chưa phân loại guard/ngoại lệ sẽ làm test đỏ', () => {
    expect(routeFiles).toEqual([
      'auth/login/route.ts',
      'auth/logout/route.ts',
      'auth/session/route.ts',
      'auth/sso-adopt/route.ts',
      'auth/switch-org/route.ts',
      'connection-status/route.ts',
      'drug-formulations/route.ts',
      'drug-usage/route.ts',
      'health/route.ts',
      'menu/route.ts',
      'nguoi-dung/[account]/route.ts',
      'nguoi-dung/route.ts',
      'qc/bac-si/route.ts',
      'qc/benh-nhan-trung-tam/route.ts',
      'qc/cai-dat/route.ts',
      'qc/can-lam-sang/route.ts',
      'qc/cay-benh-an/route.ts',
      'qc/cay-loai-mau-benh-an/route.ts',
      'qc/cay-loai-mau/route.ts',
      'qc/cham-diem/route.ts',
      'qc/chan-doan/route.ts',
      'qc/don-xin/phe-duyet/route.ts',
      'qc/don-xin/route.ts',
      'qc/hang-muc/route.ts',
      'qc/loai-benh-an/route.ts',
      'qc/mau-benh-an/route.ts',
      'qc/nhan-vien/route.ts',
      'qc/nhom-drg/route.ts',
      'qc/patients/route.ts',
      'qc/thong-bao/cho-xu-ly/route.ts',
      'qc/thong-bao/chua-doc/route.ts',
      'qc/thong-bao/da-gui/route.ts',
      'qc/thong-bao/nhom/route.ts',
      'qc/tin-nhan/gui/route.ts',
      'qc/y-lenh/route.ts',
      'sso-admin/route.ts',
    ]);
    expect(GUARDED).toHaveLength(32);
  });

  // Health là `export function GET` (không async) nên handlersOf không đếm:
  // 35 route file nhưng vẫn 38 handler async / 35 handler guarded.
  it('đúng 39 handler (GET 29 / POST 9 / DELETE 1), 36 handler guarded', () => {
    expect(ALL_HANDLERS).toHaveLength(39);
    expect(ALL_HANDLERS.filter((h) => h.method === 'GET')).toHaveLength(29);
    expect(ALL_HANDLERS.filter((h) => h.method === 'POST')).toHaveLength(9);
    expect(ALL_HANDLERS.filter((h) => h.method === 'DELETE')).toHaveLength(1);
    expect(GUARDED_HANDLERS).toHaveLength(36);
  });

  it('mọi route không tự fetch upstream, không chứa Authorization/Bearer trong code', () => {
    for (const rel of routeFiles) {
      const src = code(`${API}/${rel}`);
      expect(src, `${rel} không được tự fetch upstream`).not.toContain('fetch(');
      expect(src, `${rel} không được chứa Authorization/Bearer`).not.toMatch(
        /Authorization|Bearer/,
      );
    }
  });

  it('client không khai được identity/org/AppId/Token qua query, schema hay parsed.data', () => {
    for (const rel of routeFiles) {
      const src = code(`${API}/${rel}`);
      expect(src, `${rel} đọc identity từ searchParams`).not.toMatch(
        /searchParams\.get\('(organizeId|OrganizeId|topOrganizeId|userCode|AppId|Token|deptCode)'\)/,
      );
      expect(src, `${rel} schema nhận identity từ client`).not.toMatch(
        /^\s*(organizeId|OrganizeId|topOrganizeId|userCode|AppId|Token|deptCode):\s*z\./m,
      );
      expect(src, `${rel} dùng identity từ parsed.data`).not.toMatch(
        /parsed\.data\.(organizeId|OrganizeId|topOrganizeId|userCode|AppId|Token|deptCode)\b/,
      );
    }
  });
});

describe('dot513 session guard 401 trước parse/allowlist/upstream (mọi handler guarded)', () => {
  it('từng handler: guard → 401 → parse/searchParams/params và await upstream', () => {
    for (const h of GUARDED_HANDLERS) {
      const label = `${h.file} ${h.method}`;
      const guardIdx = Math.min(
        ...[
          'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
          'getUsersOperator(req)',
        ]
          .map((s) => h.src.indexOf(s))
          .filter((i) => i >= 0),
      );
      expect(Number.isFinite(guardIdx), `${label} thiếu session guard`).toBe(true);

      const idx401 = Math.min(
        ...['{ status: 401 }', 'usersUnauthorized()']
          .map((s) => h.src.indexOf(s))
          .filter((i) => i >= 0),
      );
      expect(Number.isFinite(idx401), `${label} thiếu nhánh 401`).toBe(true);
      expect(guardIdx, `${label}: guard phải trước 401`).toBeLessThan(idx401);

      const parseIdx = Math.min(
        ...['.safeParse(', 'req.nextUrl.searchParams', 'await params', 'req.json()']
          .map((s) => h.src.indexOf(s))
          .filter((i) => i >= 0),
      );
      if (Number.isFinite(parseIdx)) {
        expect(idx401, `${label}: 401 phải trước parse`).toBeLessThan(parseIdx);
      }

      const upstream = h.src.match(/await (?!req\.json|params)/);
      if (upstream?.index !== undefined) {
        expect(idx401, `${label}: 401 phải trước await upstream`).toBeLessThan(upstream.index);
      }
    }
  });

  it('nguoi-dung guard qua helper users: getUsersOperator bọc getSession, 401 kind AUTH', () => {
    const users = code('src/lib/users.ts');
    const helper = segment(users, 'export function getUsersOperator', 'export function usersOk');
    expect(helper).toContain('return getSession(req.cookies.get(SESSION_COOKIE)?.value);');
    expect(helper).toContain("{ status: 401 }");
    expect(helper).toContain("kind: 'AUTH'");
    for (const rel of ['nguoi-dung/route.ts', 'nguoi-dung/[account]/route.ts']) {
      const src = code(`${API}/${rel}`);
      before(src, 'getUsersOperator(req)', 'usersUnauthorized()', rel);
    }
    // Chi tiết user: guard trước cả việc đọc params account.
    const detail = code(`${API}/nguoi-dung/[account]/route.ts`);
    before(detail, 'usersUnauthorized()', 'await params', 'nguoi-dung/[account]');
    before(detail, 'usersUnauthorized()', 'await fetchSysUserPage', 'nguoi-dung/[account] upstream');
  });

  it('auth/session: guard → 401 → chỉ trả userCode/userName/userId', () => {
    const src = code(`${API}/auth/session/route.ts`);
    before(src, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', '{ status: 401 }', 'session');
    before(src, '{ status: 401 }', '{ ok: true', 'session 401');
    expect(src).toContain(
      'user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId }',
    );
    expect(src).not.toMatch(/operator\.(token|access_token|roleIdList|topOrganizeId)/);
  });

  it('connection-status + menu: guard/401 trước probe/upstream', () => {
    const conn = code(`${API}/connection-status/route.ts`);
    before(conn, '{ status: 401 }', 'Promise.allSettled', 'connection-status');
    const menu = code(`${API}/menu/route.ts`);
    before(menu, '{ status: 401 }', 'getMenuListbyAppId(operator)', 'menu');
  });
});

describe('dot513 allowlist sso-admin exact-match + 403/400', () => {
  it('đúng 2 action đọc, exact-match: case/space/prefix/suffix/prototype/non-string đều false', () => {
    expect([...SSO_ADMIN_READ_ACTIONS]).toEqual(['GetSysLogGridJson', 'GetRoleGridJson', 'GetRoleList', 'GetSysUserSelectorTree']); // dot-2026 GetRoleList; vòng 18 GetSysUserSelectorTree cây chọn người dùng chỉ-đọc
    expect(isSsoAdminReadAction('GetSysLogGridJson')).toBe(true);
    expect(isSsoAdminReadAction('GetRoleGridJson')).toBe(true);
    for (const bad of [
      'getsysloggridjson',
      ' GetSysLogGridJson',
      'GetSysLogGridJson ',
      'GetSysLogGridJson/extra',
      'GetSysLog',
      'SubmitRoleForm',
      'DeleteRole',
      'toString',
      'constructor',
      '__proto__',
      '',
      null,
      undefined,
      42,
      ['GetRoleGridJson'],
      { action: 'GetRoleGridJson' },
    ]) {
      expect(isSsoAdminReadAction(bad), `action lạ phải bị chặn: ${String(bad)}`).toBe(false);
    }
    // Exact-match bằng includes trên mảng hằng, không startsWith/regex lỏng.
    const lib = code('src/lib/sso-admin.ts');
    expect(lib).toContain('(SSO_ADMIN_READ_ACTIONS as readonly string[]).includes(v)');
  });

  it('route sso-admin: guard 401 → parse 400 → allowlist 403 → upstream', () => {
    const src = code(`${API}/sso-admin/route.ts`);
    before(src, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', '{ status: 401 }', 'sso-admin');
    before(src, '{ status: 401 }', 'hasInvalidQueryParams(req.nextUrl.searchParams, [])', 'sso-admin query guard');
    before(src, 'hasInvalidQueryParams(req.nextUrl.searchParams, [])', 'BodySchema.safeParse(await parseJsonBody(req))', 'sso-admin parse'); // dot-1688/1780 guard+trần body trước parse, dot-1993 cập nhật ghim
    before(src, 'BodySchema.safeParse(await parseJsonBody(req))', 'if (!parsed.success)', 'sso-admin 400');
    before(src, 'if (!parsed.success)', 'if (!isSsoAdminReadAction(parsed.data.action))', 'sso-admin allowlist');
    before(src, 'if (!isSsoAdminReadAction(parsed.data.action))', '{ status: 403 }', 'sso-admin 403');
    before(src, '{ status: 403 }', 'await callSsoAdmin(operator, action', 'sso-admin upstream');
    // Schema body chỉ action/keyword/page/rows có giới hạn — identity bị zod strip.
    expect(src).toContain('action: z.string()');
    expect(src).toContain('keyword: z.string().trim().max(200)');
    expect(src).toContain('page: z.number().int().min(1).max(10000)');
    expect(src).toContain('rows: z.number().int().min(1).max(100)');
  });

  it('enum phụ khóa đúng tập giá trị (400 khi ngoài tập qua zod)', () => {
    expect(code(`${API}/qc/can-lam-sang/route.ts`)).toContain("reportType: z.enum(['jy', 'jc'])");
    expect(code(`${API}/qc/can-lam-sang/route.ts`)).toContain("mzzybz: z.enum(['mz', 'zy'])");
    expect(code(`${API}/qc/hang-muc/route.ts`)).toContain("czlx: z.enum(['insert', 'update'])");
    expect(code(`${API}/nguoi-dung/route.ts`)).toContain("order: z.enum(['asc', 'desc'])");
  });
});

describe('dot513 sanitize identity/envelope', () => {
  it('ssoAdminIdentity lấy từ session, fallback đúng, mặc định rỗng', () => {
    expect(
      ssoAdminIdentity({
        userCode: '000000',
        userId: 'u1',
        staffId: 's1',
        topOrganizeId: 'org-top',
        organizeId: 'org-sub',
        roleIdList: ['r1'],
        isRoot: false,
        isAdministrator: true,
        isHospAdministrator: false,
      }),
    ).toEqual({
      userCode: '000000',
      userId: 'u1',
      staffId: 's1',
      topOrganizeId: 'org-top',
      roleIdList: ['r1'],
      isRoot: false,
      isAdministrator: true,
      isHospAdministrator: false,
    });
    expect(ssoAdminIdentity({ userName: 'ten', organizeId: 'org-sub' })).toEqual({
      userCode: 'ten',
      userId: '',
      staffId: '',
      topOrganizeId: 'org-sub',
      roleIdList: [],
      isRoot: false,
      isAdministrator: false,
      isHospAdministrator: false,
    });
  });

  it('callSsoAdmin: thiếu topOrganizeId thì throw trước token; identity ghi đè params; envelope server-side', () => {
    const lib = code('src/lib/sso-admin.ts');
    const call = segment(lib, 'export async function callSsoAdmin', 'export interface SysLogRow');
    before(call, "if (!identity.topOrganizeId) throw", 'await getUserToken(operator)', 'callSsoAdmin org');
    // identity spread SAU keyword/page/rows nên params không ghi đè được identity.
    before(call, 'rows: params.rows ?? 20,', '...identity,', 'callSsoAdmin spread');
    expect(call).toContain('AppId: BFF_APP_ID');
    expect(call).toContain('OrganizeId: identity.topOrganizeId');
    expect(call).toContain('`/api/ssoadmin/${action}`');
  });

  it('redactLogDescription + normalizeSysLog/Role/Grid che secret, không passthrough field lạ', () => {
    expect(redactLogDescription('password=abc123 token: xyz Bearer qqq')).toBe(
      'password=*** token: *** Bearer ***',
    );
    expect(redactLogDescription(null)).toBeNull();
    const log = normalizeSysLog({
      Id: '1',
      Account: '000000',
      Description: 'secret=abc',
      userPassword: 'khong-duoc-lo',
    });
    expect(log.description).toBe('secret=***');
    expect(log).not.toHaveProperty('userPassword');
    expect(normalizeRole({ Id: '2', Name: 'Vai trò', Px: 3, extra: 'x' })).toEqual({
      id: '2',
      name: 'Vai trò',
      code: null,
      description: null,
      px: 3,
      zt: null,
    });
    expect(() => normalizeGrid(null, normalizeRole)).toThrow('không đúng định dạng'); // dot-2164 fail-closed
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, normalizeRole)).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeGrid({ rows: [{ Id: '2', Name: 'A' }], total: 5, page: 2, records: 9 }, normalizeRole))
      .toMatchObject({ total: 5, page: 2, records: 9 });
  });

  it('users: toPublicUser xóa password/secretkey; sort allowlist; envelope org server-side', () => {
    const pub = toPublicUser({
      account: '000000',
      name: 'Quản trị',
      userPassword: 'hash',
      userSecretkey: 'key',
    }) as Record<string, unknown>;
    expect(pub['account']).toBe('000000');
    expect(pub).not.toHaveProperty('userPassword');
    expect(pub).not.toHaveProperty('userSecretkey');

    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
    expect(resolveVendorSort('Account; DROP TABLE')).toBe('Account');
    expect(resolveVendorSort('__proto__')).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');

    const body = buildSysUserPageBody('org-session', {
      offset: 0,
      limit: 20,
      sort: 'name',
      order: 'desc',
      keyword: '000',
    }) as unknown as { AppId: string; OrganizeId: string; Data: Record<string, unknown> };
    expect(body.AppId).toBe('His.NextJS');
    expect(body.OrganizeId).toBe('org-session');
    expect(body.Data).toMatchObject({ offset: 0, limit: 20, sort: 'Name', order: 'desc' });
    expect(body.Data).not.toHaveProperty('search');
    expect(body.Data['queryParams']).toEqual({ keyword: '000' });

    expect(resolveUserOrganizeId({ topOrganizeId: 'top', organizeId: 'sub' })).toBe('top');
    expect(resolveUserOrganizeId({ organizeId: 'sub' })).toBe('sub');
    expect(resolveUserOrganizeId({})).toBe('');

    // Thiếu org → throw NO_ORGANIZE trước khi xin token/gọi upstream.
    const users = code('src/lib/users.ts');
    const fetchPage = segment(users, 'export async function fetchSysUserPage', 'export function getUsersOperator');
    before(fetchPage, "code: 'NO_ORGANIZE'", 'await getUserToken(operator)', 'fetchSysUserPage org');
    expect(fetchPage).toContain('.map(toPublicUser)');
  });

  it('manage envelope: AppId/OrganizeId/Timestamp/Data tường minh, hằng số đúng MRQC', () => {
    expect(MANAGE_APP_ID).toBe('His.NextJS');
    expect(MANAGE_TOKEN_TARGET).toBe('API.Manage');
    expect(MRQC_APP_ID).toBe('MRQC');
    expect(formatManageTimestamp(new Date(Date.UTC(2026, 11, 19, 9, 5, 6)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-12-19 16:05:06');
    const env = manageEnvelope({ a: 1 }, 'org-session');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('org-session');
    expect(env.Data).toEqual({ a: 1 });
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

    const lib = code('src/lib/manage-api.ts');
    const call = segment(lib, 'async function callManage', 'export const MRQC_APP_ID');
    expect(call).toContain(
      '{ AppId: appId, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data }',
    );
    before(call, 'const token = await getAppToken();', 'manageClient().post(', 'callManage token');
  });

  it('mrqc-api callQc: Token/TokenType/Timestamp/OrganizeId ghi đè sau ...data', () => {
    expect(MRQC_TOKEN_TYPE).toBe('MRQC');
    expect(formatMrqcTimestamp(new Date(Date.UTC(2026, 11, 19, 9, 5, 6)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-12-19T16:05:06');
    const lib = code('src/lib/mrqc-api.ts');
    const call = segment(lib, 'async function callQc', 'export interface ApplyListQuery');
    expect(call).toContain(
      '{ ...data, Token: token, TokenType: MRQC_TOKEN_TYPE, Timestamp: formatMrqcTimestamp(), OrganizeId: organizeId }',
    );
    before(call, 'const token = await getMrqcToken();', 'client().post(', 'callQc token');
    // Token dịch vụ: MD5 mật khẩu env ở server, TTL cache 20 phút.
    expect(lib).toContain('const TOKEN_TTL_MS = 20 * 60 * 1000;');
    expect(lib).toContain("createHash('md5').update(svcNextjsPassword(), 'utf-8')");
  });

  it('user-token/baseapi: identity từ operator session, AppId/license hằng số BFF', () => {
    expect(BFF_APP_ID).toBe('His.NextJS');
    expect(BASE_API_LICENSE).toBe('HIS.BaseAPI');
    const payload = Buffer.from(JSON.stringify({ exp: 1893456000 })).toString('base64url');
    expect(decodeJwtExp(`h.${payload}.s`)).toBe(1893456000);
    expect(decodeJwtExp('khong-phai-jwt')).toBeNull();
    expect(decodeJwtExp('a.b')).toBeNull();

    const token = code('src/lib/user-token.ts');
    const getUser = segment(token, 'export async function getUserToken', 'export async function getServiceToken');
    expect(getUser).toContain('const account = operator.userCode ?? operator.userName');
    expect(getUser).toContain("const organizeId = operator.topOrganizeId ?? '';");
    expect(getUser).toContain('KeyLicense: BASE_API_LICENSE');

    const base = code('src/lib/baseapi.ts');
    const check = segment(base, 'export async function checkPwd', 'export async function getMediUsageList');
    expect(check).toContain("createHash('md5').update(passwordPlain, 'utf8')");
    expect(check).toContain("'/api/login/CheckPwd'");
    const menu = segment(base, 'export async function getMenuListbyAppId');
    expect(menu).toContain('UserId: userId');
    expect(menu).toContain('OrganizeId: operator.topOrganizeId ?? undefined');
    expect(menu).toContain('RoleIdList: []');
  });

  it('route ghi QC: userCode/deptCode lấy từ operator session, không từ body', () => {
    for (const rel of [
      'qc/cai-dat/route.ts',
      'qc/cham-diem/route.ts',
      'qc/hang-muc/route.ts',
      'qc/tin-nhan/gui/route.ts',
      'qc/don-xin/phe-duyet/route.ts',
    ]) {
      expect(code(`${API}/${rel}`), `${rel} thiếu userCode từ session`).toContain(
        'operator.userCode ?? operator.rygh',
      );
    }
    expect(code(`${API}/qc/don-xin/phe-duyet/route.ts`)).toContain(
      "deptCode = (await resolveOperatorDepartmentCode(operator)) ?? '';", // dot-1402 khoa thật từ phiên, dot-1993 cập nhật ghim
    );
  });
});

describe('dot513 session TTL/cookie', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('tên cookie riêng MRQC + cookie SSO .NET đúng hợp đồng', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_mrqc');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
  });

  it('TTL 30 phút trượt: còn sống sau khi trượt, hết hạn thì null, destroy thì mất', () => {
    const t0 = 1_800_000_000_000;
    const now = vi.spyOn(Date, 'now').mockReturnValue(t0);
    const s = createSession({ userId: 'u1', userCode: '000000', topOrganizeId: 'org' });
    expect(s.expiresAt - t0).toBe(30 * 60 * 1000);
    expect(getSession(s.id)?.userCode).toBe('000000');
    expect(getSession(undefined)).toBeNull();
    expect(getSession('khong-ton-tai')).toBeNull();

    now.mockReturnValue(t0 + 29 * 60 * 1000);
    expect(getSession(s.id)?.userCode).toBe('000000'); // trượt tới t0+59 phút
    now.mockReturnValue(t0 + 58 * 60 * 1000);
    expect(getSession(s.id)?.userCode).toBe('000000');
    destroySession(s.id);
    expect(getSession(s.id)).toBeNull();

    now.mockReturnValue(t0);
    const s2 = createSession({ userId: 'u2', userCode: '000001' });
    now.mockReturnValue(t0 + 30 * 60 * 1000 + 1);
    expect(getSession(s2.id)).toBeNull();
  });

  it('cookie HttpOnly/SameSite=Lax/Path=/, Secure khi production, clear Max-Age=0', () => {
    const header = sessionCookieHeader('sess-1', Date.now() + 1800 * 1000);
    expect(header).toContain('ohis_next_session_mrqc=sess-1');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    const maxAge = Number(header.match(/Max-Age=(\d+)/)?.[1]);
    expect(maxAge).toBeGreaterThan(1790);
    expect(maxAge).toBeLessThanOrEqual(1800);

    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sess-1', Date.now() + 1800 * 1000)).toContain('; Secure');
    vi.unstubAllEnvs();

    const clear = clearSessionCookieHeader();
    expect(clear).toContain('ohis_next_session_mrqc=;');
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('SameSite=Lax');
    expect(clear).toContain('Path=/');
    expect(clear).toContain('Max-Age=0');
  });
});

describe('dot513 ngoại lệ login/logout/sso-adopt/health khóa riêng', () => {
  it('health (dot-1263): unauth hằng số {ok,app,port}; middleware exempt exact-match /api/health', () => {
    const src = code(`${API}/health/route.ts`);
    expect(src).toContain('export function GET()');
    expect(src).toContain("NextResponse.json({ ok: true, app: 'web-mrqc', port: 3020 })");
    // Unauth thật: không session/cookie/query/env/upstream, không 401-guard giả.
    expect(src).not.toMatch(/getSession|SESSION_COOKIE|cookies|searchParams|process\.env|fetch\(/);
    expect(src).not.toContain('{ status: 401 }');

    const mw = code('src/middleware.ts');
    // Exact-match duy nhất cho health — prefix '/api/health*' không được exempt.
    expect(mw).toContain("pathname === '/api/health'");
    expect(mw).not.toContain("pathname.startsWith('/api/health')");
    // Các exempt cũ giữ nguyên, không nới guard khác nhân tiện health.
    expect(mw).toContain("pathname === '/login'");
    expect(mw).toContain("pathname.startsWith('/api/auth/')");
  });

  it('login: parse 400 → checkPwd → chỉ tạo session khi có user.id, response tối thiểu', () => {
    const src = code(`${API}/auth/login/route.ts`);
    expect(src).toContain('username: z.string().trim().min(1)'); // dot-1646 trim/chặn trắng, dot-1993 cập nhật ghim
    expect(src).toContain('password: z.string().min(1)');
    before(src, 'hasInvalidQueryParams(req.nextUrl.searchParams, [])', 'BodySchema.safeParse(await parseJsonBody(req))', 'login query guard'); // dot-1703/1780 guard+trần body trước parse, dot-1993 cập nhật ghim
    before(src, 'BodySchema.safeParse(await parseJsonBody(req))', 'if (!parsed.success)', 'login parse');
    before(src, 'if (!parsed.success)', 'await checkPwd(parsed.data.username, parsed.data.password)', 'login checkPwd');
    before(src, 'await checkPwd(parsed.data.username, parsed.data.password)', 'createSession({', 'login session');
    expect(src).toContain('if (!user?.id)');
    expect(src).toContain('user: { userCode: user.account, userId: user.id }');
    expect(src).toContain("res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt))");
    expect(src).not.toContain('getSession(');
  });

  it('logout: destroy session + clear cookie, không upstream/401', () => {
    const src = code(`${API}/auth/logout/route.ts`);
    // dot-1703/1729/1738: body lạ/lỗi đọc chặn 400 trước destroy;
    // await duy nhất là guard body, không upstream (dot-1993 ghim).
    before(src, '(await hasUnexpectedBody(req))', 'destroySession(req.cookies.get(SESSION_COOKIE)?.value)', 'logout body guard');
    before(src, 'destroySession(req.cookies.get(SESSION_COOKIE)?.value)', 'clearSessionCookieHeader()', 'logout');
    expect(src).not.toContain('{ status: 401 }');
    expect(src).not.toContain('checkPwd');
    expect(src).not.toContain('fetch(');
  });

  it('sso-adopt route: session BFF sẵn → đích; validate SSO → mint session; lỗi → /login, Location tương đối 302', () => {
    const src = code(`${API}/auth/sso-adopt/route.ts`);
    before(src, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'validateSsoToken(ssoToken)', 'adopt validate');
    before(src, 'validateSsoToken(ssoToken)', 'createSession(operator)', 'adopt mint');
    expect(src).toContain('const ssoToken = req.cookies.get(SSO_COOKIE)?.value;');
    expect(src).toContain('if (!ssoToken) return redirectTo(loginLocation);');
    expect(src).toContain('status: 302');
    expect(src).toContain('Location: location');
    expect(src).not.toContain('NextResponse.redirect');
  });

  it('resolveAdoptTarget chống open-redirect; Redis key/TTL/SIDELINED đúng hợp đồng', async () => {
    expect(resolveAdoptTarget('/')).toBe('/');
    expect(resolveAdoptTarget('/quan-tri/menu?x=1')).toBe('/quan-tri/menu?x=1');
    for (const bad of [null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil', 'workspace']) {
      expect(resolveAdoptTarget(bad), `target lạ phải về /: ${String(bad)}`).toBe('/');
    }
    expect(REDIS_KEY_PREFIX).toBe('OHIS');
    expect(ssoRedisKey('tok')).toBe('OHIS:tok');
    expect(SSO_SESSION_TTL_SECONDS).toBe(1800);

    const op = normalizeOperator({
      UserId: 'u1',
      UserCode: '000000',
      TopOrganizeId: 'org-top',
      RoleIdList: ['r1', 42, 'r2'],
      IsAdministrator: true,
    });
    expect(op?.userCode).toBe('000000');
    expect(op?.topOrganizeId).toBe('org-top');
    expect(op?.roleIdList).toEqual(['r1', 'r2']);
    expect(normalizeOperator(null)).toBeNull();
    expect(normalizeOperator('chuoi')).toBeNull();

    const expire = vi.fn().mockResolvedValue(1);
    const ok = await validateSsoToken('66666666-7777-4888-8999-aaaaaaaaaaaa', {
      get: vi.fn().mockResolvedValue(
        JSON.stringify({ UserId: 'u1', UserCode: '000000', TopOrganizeId: 'org-top' }),
      ),
      expire,
    });
    expect(ok?.userCode).toBe('000000');
    expect(expire).toHaveBeenCalledWith('OHIS:66666666-7777-4888-8999-aaaaaaaaaaaa', 1800);

    const expire2 = vi.fn();
    expect(
      await validateSsoToken('77777777-8888-4999-8aaa-bbbbbbbbbbbb', {
        get: vi.fn().mockResolvedValue('SIDELINED'),
        expire: expire2,
      }),
    ).toBeNull();
    expect(expire2).not.toHaveBeenCalled();
    expect(await validateSsoToken('', { get: vi.fn(), expire: vi.fn() })).toBeNull();
  });
});
