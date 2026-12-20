import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  HERP_FORBIDDEN_FIELDS,
  HERP_READ_ACTIONS,
  HERP_WRITE_ACTIONS,
  sanitizeHerpPayload,
} from '@/lib/herp-actions';
import { buildHerpEnvelope, HERP_APP_ID, HERP_TOKEN_TYPE } from '@/lib/herp-api';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';

/**
 * dot-511: khóa tĩnh BFF security web-herp tại base caac49cc1.
 * Chỉ đọc nguồn + hàm thuần — không login/DB/mạng/upstream (không gọi
 * PurchaseUpload/YY hay bất kỳ service ngoài nào).
 * Số liệu là của Herp thật: 16 route file (gồm health unauth dot-1264;
 * dot-2027 thêm sso-admin/route.ts GetRoleList đọc, guard trực tiếp),
 * allowlist đọc 128 / ghi 69.
 * Hành vi chưa đúng ngoài phạm vi sửa (vd action trùng tên thuộc tính
 * prototype, parse JSON trước guard ở herpBffPost) KHÔNG khóa thành
 * expected ở đây — ghi carry trong dot-511-report.md.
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
 * Ngoại lệ không session-guard: login/logout/sso-adopt + health unauth
 * hằng số (dot-1264) — tất cả khóa riêng bên dưới, không nới guard khác.
 */
const EXCEPTIONS = [
  'auth/login/route.ts',
  'auth/logout/route.ts',
  'auth/sso-adopt/route.ts',
  'health/route.ts',
];
const GUARDED = routeFiles.filter((p) => !EXCEPTIONS.includes(p));

describe('dot511 inventory BFF route Herp', () => {
  it('đúng 16 route file; route mới chưa phân loại guard/ngoại lệ sẽ làm test đỏ', () => {
    expect(routeFiles).toEqual([
      'auth/login/route.ts',
      'auth/logout/route.ts',
      'auth/session/route.ts',
      'auth/sso-adopt/route.ts',
      'connection-status/route.ts',
      'drug-formulations/route.ts',
      'drug-usage/route.ts',
      'he-thong/route.ts',
      'health/route.ts',
      'herp/route.ts',
      'herp/stock/route.ts',
      'herp/upload/route.ts',
      'nguoi-dung/[account]/route.ts',
      'nguoi-dung/route.ts',
      'orgs/route.ts',
      'sso-admin/route.ts',
    ]);
    // 16 route - 4 ngoại lệ (login/logout/sso-adopt/health) = 12 guarded.
    expect(GUARDED).toHaveLength(12);
  });

  it('mọi route guarded có guard session Herp và 401 (trực tiếp hoặc qua helper)', () => {
    for (const rel of GUARDED) {
      const src = code(`${API}/${rel}`);
      const hasGuard =
        src.includes('getSession(req.cookies.get(SESSION_COOKIE)?.value)') ||
        src.includes('herpContextFromSession(req)') ||
        src.includes('getUsersOperator(req)') ||
        // herp/route.ts ủy quyền nguyên handler cho herp-bff (khóa riêng).
        (src.includes('export const GET = herpBffGet;') &&
          src.includes('export const POST = herpBffPost;'));
      expect(hasGuard, `${rel} thiếu session guard`).toBe(true);
      const has401 =
        src.includes('{ status: 401 }') ||
        src.includes('usersUnauthorized()') ||
        src.includes('herpBffGet');
      expect(has401, `${rel} thiếu nhánh 401`).toBe(true);
      // Upstream chỉ qua lib server-side; route không tự fetch, không lộ token.
      expect(src, `${rel} không được tự fetch upstream`).not.toContain('fetch(');
      expect(src, `${rel} không được chứa Authorization/Bearer`).not.toMatch(
        /Authorization|Bearer/,
      );
    }
  });
});

describe('dot511 session guard 401 trước parse/allowlist/upstream', () => {
  it('auth/session + connection-status + orgs: guard trước dữ liệu/upstream', () => {
    const session = code(`${API}/auth/session/route.ts`);
    before(session, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', '{ ok: true', 'session');
    before(session, '{ status: 401 }', '{ ok: true', 'session 401');

    const conn = code(`${API}/connection-status/route.ts`);
    before(conn, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'Promise.allSettled', 'connection-status');
    before(conn, '{ status: 401 }', 'getOrgList(operator)', 'connection-status 401');

    const orgs = code(`${API}/orgs/route.ts`);
    before(orgs, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'fetchOrgsData(operator)', 'orgs');
    before(orgs, '{ status: 401 }', 'fetchOrgsData(operator)', 'orgs 401');
  });

  it('drug-formulations/drug-usage: guard trước searchParams và upstream', () => {
    const formulations = code(`${API}/drug-formulations/route.ts`);
    before(formulations, '{ status: 401 }', 'getDrugFormulationUsageList()', 'drug-formulations');

    const usage = code(`${API}/drug-usage/route.ts`);
    before(usage, '{ status: 401 }', 'req.nextUrl.searchParams', 'drug-usage parse');
    before(usage, '{ status: 401 }', 'getMediUsageList(', 'drug-usage upstream');
  });

  it('he-thong GET: guard trước action parse, action exact config|log|role, còn lại 400', () => {
    const get = segment(code(`${API}/he-thong/route.ts`), 'export async function GET', 'const SubmitSchema');
    before(get, 'herpContextFromSession(req)', "searchParams.get('action')", 'he-thong GET guard');
    before(get, '{ status: 401 }', "searchParams.get('action')", 'he-thong GET 401');
    for (const action of ['config', 'log', 'role']) {
      expect(get).toContain(`action === '${action}'`);
    }
    expect(get).not.toContain('action.toLowerCase');
    // dot-2066: route có 2 nhánh 400 — keyword>200 (dot-2047) đứng
    // TRƯỚC dispatch nên needle '{ status: 400 }' lần xuất hiện đầu
    // không còn là 400 của action lạ; production đúng (401 guard ->
    // validate keyword -> dispatch config|log|role -> action lạ 400),
    // test cũ lạc hậu. Khóa đúng thứ tự: 401 trước keyword-400 trước
    // upstream, và role trước 400 action-lạ.
    before(get, '{ status: 401 }', 'Từ khóa tìm kiếm quá dài', 'he-thong GET keyword 400 sau guard');
    before(get, 'Từ khóa tìm kiếm quá dài', 'getHerpSysConfigList(', 'he-thong GET keyword 400 trước upstream');
    before(get, "action === 'role'", 'Thao tác không hợp lệ', 'he-thong GET action lạ 400');
    before(get, '{ status: 401 }', 'getHerpSysConfigList(', 'he-thong GET upstream');
  });

  it('he-thong POST: guard trước req.json() parse và submit upstream, parse lỗi 400', () => {
    const post = segment(code(`${API}/he-thong/route.ts`), 'export async function POST');
    before(post, 'herpContextFromSession(req)', 'req.json()', 'he-thong POST guard');
    before(post, '{ status: 401 }', 'req.json()', 'he-thong POST 401');
    before(post, 'SubmitSchema.safeParse', 'submitHerpSysConfig(', 'he-thong POST parse');
    before(post, '{ status: 400 }', 'submitHerpSysConfig(', 'he-thong POST 400');
  });

  it('herp dispatch: session 401 -> allowlist 403 -> sanitize -> callHerp', () => {
    const bff = code('src/lib/herp-bff.ts');
    const dispatch = segment(bff, 'async function dispatch', 'export async function herpBffGet');
    before(dispatch, 'herpContextFromSession(req)', '{ status: 401 }', 'dispatch guard');
    before(dispatch, '{ status: 401 }', 'allowlist[action]', 'dispatch 401 trước allowlist');
    before(dispatch, 'allowlist[action]', '{ status: 403 }', 'dispatch allowlist');
    before(dispatch, '{ status: 403 }', 'sanitizeHerpPayload(rawInput)', 'dispatch 403 trước sanitize');
    before(dispatch, 'sanitizeHerpPayload(rawInput)', 'callHerp(action', 'dispatch sanitize trước upstream');
    // GET chỉ đọc, POST chỉ ghi — không dùng chung một allowlist.
    expect(segment(bff, 'export async function herpBffGet', 'export async function herpBffPost')).toContain(
      'dispatch(req, HERP_READ_ACTIONS',
    );
    expect(segment(bff, 'export async function herpBffPost')).toContain(
      'dispatch(req, HERP_WRITE_ACTIONS',
    );
  });

  it('herp POST body hỏng: chưa login vẫn 401 trước 400 (thứ tự response)', () => {
    const post = segment(code('src/lib/herp-bff.ts'), 'export async function herpBffPost');
    before(post, '{ status: 401 }', '{ status: 400 }', 'herpBffPost 401 trước 400');
    before(post, '{ status: 400 }', 'dispatch(req, HERP_WRITE_ACTIONS', 'herpBffPost 400 trước dispatch');
  });

  it('herp/stock: guard trước searchParams/upstream, action hard-code WarehouseStorage', () => {
    const stock = code(`${API}/herp/stock/route.ts`);
    before(stock, 'herpContextFromSession(req)', 'req.nextUrl.searchParams', 'stock guard');
    before(stock, '{ status: 401 }', 'callHerp(', 'stock 401');
    expect(stock).toContain("'WarehouseStorage'");
    expect(stock).not.toContain("get('action')");
  });

  it('herp/upload: guard trước formData, kind exact licence|product còn lại 400 trước upstream', () => {
    const upload = code(`${API}/herp/upload/route.ts`);
    before(upload, 'herpContextFromSession(req)', 'req.formData()', 'upload guard');
    before(upload, '{ status: 401 }', 'req.formData()', 'upload 401');
    expect(upload).toContain("kind !== 'licence' && kind !== 'product'");
    before(upload, "kind !== 'licence'", 'uploadHerpFile(', 'upload kind');
    before(upload, '{ status: 400 }', 'uploadHerpFile(', 'upload 400');
    expect(upload).toContain("kind === 'licence' ? 'UploadLicenceFile' : 'UploadProductImage'");
    expect(upload).not.toContain("get('action')");
  });

  it('nguoi-dung + [account]: guard trước query/params parse và upstream', () => {
    const list = code(`${API}/nguoi-dung/route.ts`);
    before(list, 'getUsersOperator(req)', 'usersUnauthorized()', 'nguoi-dung guard');
    before(list, 'usersUnauthorized()', 'QuerySchema.safeParse', 'nguoi-dung 401 trước parse');
    before(list, 'usersUnauthorized()', 'req.nextUrl.searchParams', 'nguoi-dung 401 trước query');
    before(list, '{ status: 400 }', 'fetchSysUserPage(operator', 'nguoi-dung 400 trước upstream');

    const detail = code(`${API}/nguoi-dung/[account]/route.ts`);
    before(detail, 'getUsersOperator(req)', 'usersUnauthorized()', '[account] guard');
    before(detail, 'usersUnauthorized()', 'await params', '[account] 401 trước params');
    before(detail, 'usersUnauthorized()', 'decodeURIComponent', '[account] 401 trước decode');
    before(detail, '{ status: 400 }', 'fetchSysUserPage(operator', '[account] 400 trước upstream');

    // Helper dùng chung phải là session thật + 401 thật, không phải stub.
    const users = code('src/lib/users.ts');
    expect(segment(users, 'export function getUsersOperator', 'export function usersUnauthorized')).toContain(
      'getSession(req.cookies.get(SESSION_COOKIE)?.value)',
    );
    expect(segment(users, 'export function usersUnauthorized', 'export function usersOk')).toContain(
      '{ status: 401 }',
    );
  });
});

describe('dot511 ngoại lệ login/logout/sso-adopt/health', () => {
  it('login: parse 400 trước checkPwd, createSession chỉ sau khi verify user.id', () => {
    const login = code(`${API}/auth/login/route.ts`);
    expect(login).not.toContain('getSession(');
    before(login, 'BodySchema.safeParse(await req.json()', 'checkPwd(', 'login parse');
    before(login, '{ status: 400 }', 'checkPwd(', 'login 400');
    before(login, 'checkPwd(', 'if (!user?.id)', 'login verify');
    before(login, 'if (!user?.id)', 'createSession({', 'login mint sau verify');
    before(login, 'createSession({', 'sessionCookieHeader(session.id, session.expiresAt)', 'login cookie');
  });

  it('logout: destroy session + clear cookie, không gọi upstream/mint mới', () => {
    const logout = code(`${API}/auth/logout/route.ts`);
    before(logout, 'destroySession(req.cookies.get(SESSION_COOKIE)?.value)', 'clearSessionCookieHeader()', 'logout');
    expect(logout).not.toContain('fetch(');
    expect(logout).not.toContain('checkPwd(');
    expect(logout).not.toContain('createSession(');
  });

  it('sso-adopt: session sẵn/SSO thiếu xử lý trước, validateSsoToken trước createSession', () => {
    const adopt = code(`${API}/auth/sso-adopt/route.ts`);
    before(adopt, 'getSession(req.cookies.get(SESSION_COOKIE)?.value)', 'validateSsoToken(ssoToken)', 'sso-adopt session sẵn');
    before(adopt, 'if (!ssoToken) return redirectTo(loginLocation)', 'validateSsoToken(ssoToken)', 'sso-adopt thiếu cookie');
    before(adopt, 'validateSsoToken(ssoToken)', 'if (!operator) return redirectTo(loginLocation)', 'sso-adopt validate');
    before(adopt, 'validateSsoToken(ssoToken)', 'createSession(operator)', 'sso-adopt mint sau validate');

    const lib = code('src/lib/sso-adopt.ts');
    expect(lib).toContain('SSO_SESSION_TTL_SECONDS = 1800');
    const validate = segment(lib, 'export async function validateSsoToken', 'export function resolveAdoptTarget');
    before(validate, "raw === 'SIDELINED'", 'normalizeOperator(parsed)', 'sso SIDELINED');
    before(validate, 'normalizeOperator(parsed)', 'redis.expire(ssoRedisKey(token), SSO_SESSION_TTL_SECONDS)', 'sso refresh TTL');
    // Chống open-redirect: chỉ path tương đối, chặn // và backslash.
    const target = segment(lib, 'export function resolveAdoptTarget', 'export function adoptTargetFromRequest');
    expect(target).toContain("next.startsWith('//')");
    expect(target).toContain(String.raw`next.includes('\\')`);
  });

  it('health dot-1264: unauth nhưng hằng số, middleware exempt exact-match', () => {
    const health = code(`${API}/health/route.ts`);
    expect(health).toContain("NextResponse.json({ ok: true, app: 'web-herp', port: 3536 })");
    expect(health).not.toContain('getSession(');
    expect(health).not.toContain('fetch(');
    expect(health).not.toContain('process.env');
    expect(health).not.toMatch(/Authorization|Bearer/);

    const middleware = code('src/middleware.ts');
    expect(middleware).toContain("pathname === '/api/health'");
    expect(middleware).not.toContain("pathname.startsWith('/api/health')");
  });
});

describe('dot511 allowlist Herp exact-match', () => {
  const own = (obj: Record<string, unknown>, key: string) =>
    Object.prototype.hasOwnProperty.call(obj, key);

  it('đọc 128 / ghi 69 (toàn ack), không giao nhau', () => {
    expect(Object.keys(HERP_READ_ACTIONS)).toHaveLength(128);
    expect(Object.keys(HERP_WRITE_ACTIONS)).toHaveLength(69);
    expect(new Set(Object.values(HERP_WRITE_ACTIONS))).toEqual(new Set(['ack']));
    for (const action of Object.keys(HERP_WRITE_ACTIONS)) {
      expect(own(HERP_READ_ACTIONS, action), `${action} không được ở cả đọc/ghi`).toBe(false);
    }
    for (const kind of Object.values(HERP_READ_ACTIONS)) {
      expect(['paged', 'rows', 'row', 'any']).toContain(kind);
    }
  });

  it('khớp chính xác từng ký tự: sai hoa-thường/space/rỗng/chéo đọc-ghi đều không khớp', () => {
    expect(own(HERP_READ_ACTIONS, 'ProductList')).toBe(true);
    expect(own(HERP_WRITE_ACTIONS, 'ProductSubmit')).toBe(true);
    for (const bad of ['productlist', ' ProductList', 'ProductList ', '', 'ProductSubmit']) {
      expect(own(HERP_READ_ACTIONS, bad), `đọc không nhận "${bad}"`).toBe(false);
    }
    for (const bad of ['productsubmit', ' ProductSubmit', 'ProductSubmit ', '', 'ProductList']) {
      expect(own(HERP_WRITE_ACTIONS, bad), `ghi không nhận "${bad}"`).toBe(false);
    }
    // Upload đi route riêng hard-code kind; không mở qua allowlist action chung.
    for (const action of ['PurchaseUpload', 'UploadLicenceFile', 'UploadProductImage']) {
      expect(own(HERP_READ_ACTIONS, action)).toBe(false);
      expect(own(HERP_WRITE_ACTIONS, action)).toBe(false);
    }
  });
});

describe('dot511 sanitize identity/envelope', () => {
  it('forbidden đúng 12 khóa thường của Herp (gồm toporganizeid dot-520)', () => {
    expect([...HERP_FORBIDDEN_FIELDS].sort()).toEqual([
      'appid',
      'deptcode',
      'deptname',
      'organizeid',
      'rygh',
      'staffid',
      'timestamp',
      'token',
      'tokentype',
      'toporganizeid',
      'usercode',
      'username',
    ]);
  });

  it('bỏ identity/envelope mọi biến thể hoa-thường, lồng object + object trong mảng', () => {
    const out = sanitizeHerpPayload({
      AppId: 'x',
      TOKEN: 'x',
      TokenType: 'x',
      TimeStamp: 'x',
      ORGANIZEID: 'org-khac',
      UserCode: 'hacker',
      RYGH: '999999',
      userName: 'hacker',
      DeptCode: 'K01',
      DEPTNAME: 'Khoa khác',
      StaffId: 's1',
      keyword: 'gạc',
      warehouseId: 'kho-2',
      entity: { OrganizeId: 'org-khac', usercode: 'hacker', name: 'Kho A' },
      items: [{ Token: 'x', StaffID: 's2', qty: 2 }],
      kssj: '',
      ghiChu: '',
      boQua: null,
    });
    expect(out).toEqual({
      keyword: 'gạc',
      warehouseId: 'kho-2',
      entity: { name: 'Kho A' },
      items: [{ qty: 2 }],
      ghiChu: '',
    });
  });

  it('giới hạn kích thước payload: chuỗi/mảng quá dài bị chặn', () => {
    expect(() => sanitizeHerpPayload({ keyword: 'x'.repeat(200_001) })).toThrow('quá dài');
    expect(() => sanitizeHerpPayload({ items: Array.from({ length: 1001 }, () => 1) })).toThrow(
      'quá nhiều phần tử',
    );
  });

  it('envelope ghi đè identity/org/token của session; deptCode đã sanitize thì không thắng', () => {
    const identity = {
      userCode: '000000',
      rygh: '000000',
      userName: 'Quản trị',
      deptCode: 'KS01',
      deptName: 'Khoa Nội',
      staffId: 'staff-1',
      warehouseId: 'kho-1',
    };
    const payload = sanitizeHerpPayload({
      keyword: 'gạc',
      OrganizeId: 'org-khac',
      ORGANIZEID: 'org-khac-2',
      userCode: 'hacker',
      Token: 'token-gia',
      deptCode: 'K99',
      warehouseId: 'kho-2',
    });
    // 09:00Z = 16:00 giờ Việt Nam (dot-1693), không phụ thuộc TZ tiến trình.
    const env = buildHerpEnvelope(payload, 'token-server', identity, 'org-session', new Date(Date.UTC(2026, 11, 19, 9, 0, 0)));
    expect(env).toMatchObject({
      keyword: 'gạc',
      AppId: HERP_APP_ID,
      OrganizeId: 'org-session',
      Token: 'token-server',
      TokenType: HERP_TOKEN_TYPE,
      Timestamp: '2026-12-19T16:00:00',
      userCode: '000000',
      rygh: '000000',
      userName: 'Quản trị',
      deptCode: 'KS01',
      deptName: 'Khoa Nội',
      staffId: 'staff-1',
      // warehouseId là tham số lọc kho nghiệp vụ: payload thắng theo code thật.
      warehouseId: 'kho-2',
    });
    expect(HERP_APP_ID).toBe('His.NextJS');
    expect(HERP_TOKEN_TYPE).toBe('Herp');
    expect(env).not.toHaveProperty('ORGANIZEID');
  });
});

describe('dot511 session TTL/cookie', () => {
  const operator = {
    userId: 'user-1',
    userCode: '000000',
    userName: 'Quản trị',
    topOrganizeId: 'org-1',
  };

  it('cookie riêng Herp + cookie SSO đúng tên; header HttpOnly/Lax/Path, Secure khi production', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_herp');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-19T16:00:00+07:00'));
      const expiresAt = Date.now() + 30 * 60 * 1000;
      const header = sessionCookieHeader('session-1', expiresAt);
      expect(header).toContain('ohis_next_session_herp=session-1');
      expect(header).toContain('HttpOnly');
      expect(header).toContain('SameSite=Lax');
      expect(header).toContain('Path=/');
      expect(header).toContain('Max-Age=1800');
      expect(header).not.toContain('Secure');
      vi.stubEnv('NODE_ENV', 'production');
      expect(sessionCookieHeader('session-1', expiresAt)).toContain('; Secure');
      vi.unstubAllEnvs();
      const cleared = clearSessionCookieHeader();
      expect(cleared).toContain('ohis_next_session_herp=;');
      expect(cleared).toContain('HttpOnly');
      expect(cleared).toContain('SameSite=Lax');
      expect(cleared).toContain('Max-Age=0');
    } finally {
      vi.unstubAllEnvs();
      vi.useRealTimers();
    }
  });

  it('TTL trượt 30 phút: còn hạn gia hạn, quá hạn xóa, destroy mất ngay', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const t0 = new Date('2026-12-19T16:00:00+07:00').getTime();
      vi.setSystemTime(t0);
      const session = createSession(operator);
      expect(session.expiresAt - t0).toBe(30 * 60 * 1000);
      expect(getSession(session.id)?.userCode).toBe('000000');
      // 29 phút sau vẫn sống và gia hạn thêm 30 phút từ lần chạm này.
      vi.setSystemTime(t0 + 29 * 60 * 1000);
      expect(getSession(session.id)?.userCode).toBe('000000');
      vi.setSystemTime(t0 + 58 * 60 * 1000);
      expect(getSession(session.id)?.userCode).toBe('000000');
      // 31 phút không chạm -> hết hạn, không hồi sinh.
      vi.setSystemTime(t0 + 89 * 60 * 1000);
      expect(getSession(session.id)).toBeNull();
      expect(getSession(session.id)).toBeNull();

      const second = createSession(operator);
      destroySession(second.id);
      expect(getSession(second.id)).toBeNull();
      expect(getSession(undefined)).toBeNull();
      expect(getSession(null)).toBeNull();
      expect(getSession('')).toBeNull();
      expect(getSession('khong-ton-tai')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
