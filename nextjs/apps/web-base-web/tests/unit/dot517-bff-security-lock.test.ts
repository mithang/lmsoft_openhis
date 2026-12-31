import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS, sanitizeBasePayload } from '@/lib/base-actions';
import { buildBaseEnvelope, identityFromOperator } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { catalogEnvelope } from '@/lib/catalog';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { manageEnvelope } from '@/lib/manage-api';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as sessionGET } from '@/app/api/auth/session/route';

/**
 * dot-517 — khóa tĩnh BFF security cho web-base-web (đối chiếu code thật tại
 * base caac49cc1, không copy số portal khác):
 * - 33 route /api/** (dot-1999 gỡ clients-data 503 chết, caller UI = 0):
 *   đúng 4 miễn guard session (auth/login, auth/logout,
 *   auth/sso-adopt, health), 29 còn lại guard 401 trước
 *   parse/query/params/upstream.
 * - dot-1281: thêm health/route.ts unauth của dot-1272 vào inventory +
 *   exempt (33→34 route, guarded giữ 30; dot-1999: 34→33, guarded 30→29), khóa health hằng số
 *   { ok, app, port: 3538 } không session/env và middleware exempt
 *   exact-match '/api/health'. Thứ tự merge parent:
 *   dot-523 → dot-540 → dot-517 → dot-1281 → dot-1272 (1281+1272 là một
 *   cặp: lock này chỉ xanh sau khi health của dot-1272 đã vào).
 * - Parity route /api/base (base-bff.ts): 401 trước 403 (allowlist exact-match
 *   79 đọc / 47 ghi (dot-3355: 78→79 do thêm ClientsData_GetClientsDataJson đọc dữ liệu khởi tạo, caller thật ClientsDataPanel; trước đó dot-2051: 77→78 do dot-2025 thêm Role_GetRoleList) trước sanitize trước upstream; body hỏng 400 chỉ sau khi
 *   đã qua session. Upstream `callBase` mock hoàn toàn — không gọi mạng/DB,
 *   không gọi external/BHYT.
 * - Sanitize identity/envelope + envelope canonical + session TTL/cookie.
 *
 * CARRY dự kiến ĐỎ tại base (không nới test — sửa production ở vòng riêng):
 * 1) allowlist prototype bypass: `allowlist[action]` plain-object nên
 *    constructor/toString/valueOf/hasOwnProperty/__proto__ truthy kế thừa
 *    Object.prototype → qua cổng 403, chạm upstream.
 * 2) sanitize mảng lồng mảng không đệ quy → identity trong [[{...}]] lọt;
 *    khóa __proto__ trong payload đổi prototype của object kết quả.
 * 3) buildBaseEnvelope giữ biến thể hoa-thường (organizeid/TOKEN/UserCode...)
 *    cạnh khóa canonical — backend .NET bind không phân biệt hoa-thường.
 * 4) baseBffPost parse req.json() trước khi kiểm session (hành vi vẫn 401
 *    cho unauth, nhưng thứ tự guard-trước-parse chưa đúng).
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-517',
  userCode: 'NV517',
  userName: 'Người kiểm 517',
  organizeId: 'org-517',
  topOrganizeId: 'top-org-517',
};

function authedRequest(
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    ...init,
    headers: { cookie: `${SESSION_COOKIE}=${id}`, ...(init.headers ?? {}) },
  });
}

function postJson(body: unknown, authed: boolean): NextRequest {
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  };
  return authed
    ? authedRequest('/api/base', init)
    : new NextRequest('http://127.0.0.1:3538/api/base', init);
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
});

/* ---------- Khóa tĩnh toàn bộ BFF route ---------- */

function walkRoutes(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkRoutes(full));
    else if (entry.name === 'route.ts') out.push(full);
  }
  return out;
}

function stripCommentsAndImports(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/import[\s\S]*?from\s+'[^']+';/g, '')
    .replace(/import\s+'[^']+';/g, '');
}

describe('dot517 khóa tĩnh mọi BFF route web-base-web', () => {
  const apiDir = join(process.cwd(), 'src/app/api');
  const routes = walkRoutes(apiDir)
    .map((full) => ({
      rel: relative(apiDir, full).split(sep).join('/'),
      src: stripCommentsAndImports(readFileSync(full, 'utf8')),
    }))
    .sort((a, b) => a.rel.localeCompare(b.rel));

  it('đúng 35 route; miễn guard session chỉ login/logout/sso-adopt/return-sso-home/health', () => {
    // Vòng 28 S2: +1 route doi-mat-khau (guarded, phiên hạn chế
    // must-change) 34 -> 35, guarded 29 -> 30.
    expect(routes).toHaveLength(35);
    // sso-adopt có đọc getSession (đã có phiên thì redirect) nhưng không phải
    // guard 401; health (dot-1272) unauth hằng số, không đọc session/DB/env
    // (khóa riêng bên dưới); return-sso-home (dot-3349) như logout: hủy
    // phiên cổng này + redirect SSO, chưa đăng nhập vẫn 302 như gốc
    // ReturnSSOHome — miễn theo path tường minh, 30 route còn
    // lại bắt buộc guard. Thêm exempt mới phải sửa test này có chủ đích.
    const exempt = [
      'auth/login/route.ts',
      'auth/logout/route.ts',
      'auth/sso-adopt/route.ts',
      'auth/return-sso-home/route.ts',
      'health/route.ts',
    ];
    expect(exempt).toHaveLength(5);
    for (const rel of exempt) {
      expect(routes.some((r) => r.rel === rel), rel).toBe(true);
    }
    const guarded = routes.filter((r) => !exempt.includes(r.rel));
    // 30 guarded + 5 exempt = 35; health không làm nới guard route nào khác.
    expect(guarded).toHaveLength(30);
    expect(guarded.length + exempt.length).toBe(routes.length);
    for (const route of guarded) {
      expect(
        /getSession\(|getCatalogOperator\(|getUsersOperator\(|baseBffGet|baseBffPost/.test(route.src),
        route.rel,
      ).toBe(true);
    }
  });

  it('30 route còn lại: guard đứng trước parse/query/params và có đường 401', () => {
    const guardTokens = ['getSession(', 'getCatalogOperator(', 'getUsersOperator(', 'baseBffGet', 'baseBffPost'];
    const riskTokens = ['req.json', 'req.text', 'req.formData', 'searchParams', 'await params'];
    for (const route of routes) {
      if (
        route.rel.startsWith('auth/login') ||
        route.rel.startsWith('auth/logout') ||
        route.rel.startsWith('auth/sso-adopt') ||
        route.rel.startsWith('auth/return-sso-home') ||
        route.rel === 'health/route.ts'
      ) {
        continue;
      }
      const guardIdx = Math.min(
        ...guardTokens.map((t) => route.src.indexOf(t)).filter((i) => i >= 0),
      );
      expect(guardIdx, route.rel).toBeGreaterThanOrEqual(0);
      for (const risk of riskTokens) {
        const idx = route.src.indexOf(risk);
        expect(idx === -1 || idx > guardIdx, `${route.rel}: ${risk} trước guard`).toBe(true);
      }
      const has401 =
        /status:\s*401/.test(route.src) ||
        /Unauthorized\(\)/.test(route.src) ||
        /baseBff(Get|Post)/.test(route.src);
      expect(has401, `${route.rel}: thiếu đường 401`).toBe(true);
    }
  });

  it('health (dot-1272): unauth hằng số {ok,web-base-web,3538}; middleware exempt exact-match /api/health', () => {
    const health = routes.find((r) => r.rel === 'health/route.ts');
    expect(health?.src).toContain('export function GET()');
    expect(health?.src).toContain(
      "NextResponse.json({ ok: true, app: 'web-base-web', port: 3538 })",
    );
    // Unauth thật: không session/cookie/query/env/upstream, không 401-guard giả.
    expect(health?.src).not.toMatch(
      /getSession|SESSION_COOKIE|cookies|searchParams|process\.env|fetch\(/,
    );
    expect(health?.src).not.toContain('{ status: 401 }');

    const mw = readFileSync(join(process.cwd(), 'src/middleware.ts'), 'utf8');
    // Exact-match duy nhất cho health — prefix '/api/health*' không được exempt.
    expect(mw.split("pathname === '/api/health'")).toHaveLength(2);
    expect(mw).not.toContain("pathname.startsWith('/api/health')");
    // Các exempt cũ giữ nguyên, không nới guard khác nhân tiện health.
    expect(mw).toContain("pathname === '/login'");
    expect(mw).toContain("pathname.startsWith('/api/auth/')");
    expect(mw).toContain("pathname.startsWith('/_next/')");
    expect(mw).toContain("pathname === '/favicon.ico'");
  });

  it('helper guard catalog/users thật sự về getSession + 401; base route ủy quyền baseBff', () => {
    for (const lib of ['src/lib/catalog.ts', 'src/lib/users.ts']) {
      const src = readFileSync(join(process.cwd(), lib), 'utf8');
      expect(src, lib).toContain('return getSession(req.cookies.get(SESSION_COOKIE)?.value)');
      expect(src, lib).toMatch(/status:\s*401/);
    }
    const baseRoute = routes.find((r) => r.rel === 'base/route.ts');
    expect(baseRoute?.src).toContain('export const GET = baseBffGet');
    expect(baseRoute?.src).toContain('export const POST = baseBffPost');
  });

  it('dispatch: session 401 trước allowlist 403 trước sanitize trước upstream', () => {
    const src = stripCommentsAndImports(
      readFileSync(join(process.cwd(), 'src/lib/base-bff.ts'), 'utf8'),
    );
    const dispatch = src.slice(src.indexOf('async function dispatch'));
    // Vòng 28 S2: guard must-change 403 đứng sau 401, trước
    // allowlist; 403 của allowlist là status: 403 đầu tiên SAU
    // allowlist[action] (403 đầu tiên toàn dispatch là must-change).
    const allowlistIdx = dispatch.indexOf('allowlist[action]');
    const order = [
      dispatch.indexOf('baseContextFromSession(req)'),
      dispatch.indexOf('status: 401'),
      dispatch.indexOf('operatorMustChangePassword(operator)'),
      allowlistIdx,
      dispatch.indexOf('status: 403', allowlistIdx),
      dispatch.indexOf('sanitizeBasePayload(rawInput, action)'),
      dispatch.indexOf('callBase(action'),
    ];
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('CARRY: baseBffPost kiểm session TRƯỚC khi đọc body JSON', () => {
    const src = stripCommentsAndImports(
      readFileSync(join(process.cwd(), 'src/lib/base-bff.ts'), 'utf8'),
    );
    const post = src.slice(src.indexOf('export async function baseBffPost'));
    const guardIdx = post.indexOf('baseContextFromSession(req)');
    // Vòng 52 S1: vòng 47 S4 thay req.json() không trần bằng
    // readJsonBody(req, BASE_JSON_MAX_BYTES); khóa cũ tìm
    // 'req.json()' nên đỏ stale. Khóa theo đường đọc body hiện
    // hành và cấm quay lại req.json() trong baseBffPost.
    const parseIdx = post.indexOf('readJsonBody(req, BASE_JSON_MAX_BYTES)');
    expect(guardIdx).toBeGreaterThanOrEqual(0);
    expect(parseIdx).toBeGreaterThanOrEqual(0);
    expect(guardIdx).toBeLessThan(parseIdx);
    expect(post).not.toContain('req.json()');
  });
});

/* ---------- Allowlist exact-match /api/base ---------- */

describe('dot517 allowlist /api/base exact-match', () => {
  it('79 action đọc / 46 action ghi (vòng 17 S3 gỡ DeleteForm nhập/xuất ngoài gốc), không giao nhau, kind hợp lệ, không action cấm', () => {
    const read = Object.keys(BASE_READ_ACTIONS);
    const write = Object.keys(BASE_WRITE_ACTIONS);
    expect(read).toHaveLength(79);
    // dot-2025: action đọc thứ 78, có caller UI thật (dot2025-user-roles khóa riêng).
    // dot-3355: action đọc thứ 79 ClientsData_GetClientsDataJson, caller ClientsDataPanel (dot3355 khóa riêng).
    expect(BASE_READ_ACTIONS['Role_GetRoleList']).toBe('rows');
    expect(write).toHaveLength(46);
    expect(read.filter((k) => write.includes(k))).toEqual([]);
    for (const kind of [...Object.values(BASE_READ_ACTIONS), ...Object.values(BASE_WRITE_ACTIONS)]) {
      expect(['paged', 'rows', 'row', 'ack', 'any']).toContain(kind);
    }
    // BHYT upload ngoài / upload file / lộ access-key: cấm khai trong allowlist.
    for (const key of [...read, ...write]) {
      expect(key).not.toMatch(/Yibao|SyncYb|FileUpLoad|GetAccessKey|UploadApi/i);
      expect(key).toMatch(/^[A-Za-z]+_[A-Za-z0-9]+$/);
    }
  });

  it('chưa login: GET/POST action lạ hay body hỏng đều 401 (không lộ 403/400), không upstream', async () => {
    expect((await baseBffGet(new NextRequest('http://127.0.0.1:3538/api/base?action=KhongCo_X'))).status).toBe(401);
    expect((await baseBffPost(postJson({ action: 'KhongCo_X' }, false))).status).toBe(401);
    expect((await baseBffPost(postJson('{body-hong', false))).status).toBe(401);
    expect((await baseBffPost(postJson([{ action: 'User_SubmitForm' }], false))).status).toBe(401);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('đã login: action lạ / sai hoa-thường / thiếu / không phải chuỗi -> 403, không upstream', async () => {
    expect((await baseBffGet(authedRequest('/api/base?action=KhongCo_X'))).status).toBe(403);
    expect((await baseBffGet(authedRequest('/api/base?action=sysmedicineunit_getgridjson'))).status).toBe(403);
    expect((await baseBffGet(authedRequest('/api/base'))).status).toBe(403);
    expect((await baseBffPost(postJson({}, true))).status).toBe(403);
    expect((await baseBffPost(postJson({ action: 123 }, true))).status).toBe(403);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('đã login: action ghi qua GET và action đọc qua POST đều 403 (tách method)', async () => {
    expect((await baseBffGet(authedRequest('/api/base?action=User_SubmitForm'))).status).toBe(403);
    expect((await baseBffPost(postJson({ action: 'User_GetGridJson' }, true))).status).toBe(403);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('CARRY: prototype keys không qua được allowlist (GET + POST đều 403)', async () => {
    for (const action of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']) {
      const getRes = await baseBffGet(authedRequest(`/api/base?action=${action}`));
      expect(getRes.status, `GET ${action}`).toBe(403);
      const postRes = await baseBffPost(postJson({ action }, true));
      expect(postRes.status, `POST ${action}`).toBe(403);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('đã login: body hỏng / không phải object -> 400, không upstream', async () => {
    expect((await baseBffPost(postJson('{body-hong', true))).status).toBe(400);
    expect((await baseBffPost(postJson([{ action: 'User_SubmitForm' }], true))).status).toBe(400);
    expect((await baseBffPost(postJson('"chuoi"', true))).status).toBe(400);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('action đọc hợp lệ -> 200; identity/OrganizeId client khai bị bỏ, ctx lấy từ session', async () => {
    mockCallBase.mockResolvedValue([{ id: 1 }]);
    const res = await baseBffGet(
      authedRequest('/api/base?action=SysMedicineUnit_GetGridJson&keyword=x&OrganizeId=org-khac&userCode=hacker'),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase).toHaveBeenCalledWith(
      'SysMedicineUnit_GetGridJson',
      { keyword: 'x' },
      {
        identity: { userCode: 'NV517', userName: 'Người kiểm 517' },
        organizeId: 'top-org-517',
      },
      'paged',
    );
  });

  it('lưới chẩn đoán theo tổ chức phiên: orgScope client khai bị bỏ, BFF không ép * (vòng 22 S2)', async () => {
    const res = await baseBffGet(
      authedRequest('/api/base?action=SysDiagnosis_GetGridJson&orgScope=org-khac'),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({});
    expect(mockCallBase.mock.calls[0]?.[2]).toMatchObject({
      organizeId: 'top-org-517',
    });
  });

  it('action ghi hợp lệ -> 200; identity lồng trong entity bị sanitize trước upstream', async () => {
    mockCallBase.mockResolvedValue({ result: { message: 'ok' } });
    const res = await baseBffPost(
      postJson(
        {
          action: 'User_SubmitForm',
          OrganizeId: 'org-khac',
          entity: { creatorCode: 'hacker', account: 'NV518' },
        },
        true,
      ),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledWith(
      'User_SubmitForm',
      { entity: { account: 'NV518' } },
      expect.objectContaining({ organizeId: 'top-org-517' }),
      'ack',
    );
  });

  it('upstream lỗi -> 502 trung thực, không giả thành công', async () => {
    mockCallBase.mockRejectedValue(new Error('upstream sập'));
    const res = await baseBffGet(authedRequest('/api/base?action=SysNation_GetGridJson'));
    expect(res.status).toBe(502);
    const json = (await res.json()) as { ok: boolean };
    expect(json.ok).toBe(false);
  });
});

/* ---------- Sanitize identity/envelope ---------- */

describe('dot517 sanitizeBasePayload', () => {
  it('bỏ identity/envelope mọi biến thể hoa-thường trong entity + mảng cấp 1', () => {
    const out = sanitizeBasePayload({
      AppId: 'app-khac',
      TIMESTAMP: '2026-01-01',
      OrgScope: 'org-khac',
      entity: { TokenType: 'x', USERNAME: 'hacker', name: 'Giữ lại' },
      items: [{ token: 'x', TopOrganizeId: 'org-khac', px: 2 }],
    });
    expect(out).toEqual({ entity: { name: 'Giữ lại' }, items: [{ px: 2 }] });
  });

  it('mảng scalar lồng nhau được giữ nguyên (fix đệ quy không được nuốt dữ liệu)', () => {
    expect(sanitizeBasePayload({ matrix: [[1, 2], ['a']] })).toEqual({ matrix: [[1, 2], ['a']] });
  });

  it('CARRY: identity trong mảng lồng mảng [[{...}]] cũng bị bỏ', () => {
    const out = sanitizeBasePayload({
      items: [[{ TOKEN: 'x', OrganizeId: 'org-khac', creatorcode: 'hacker', px: 1 }]],
      nested: { rows: [[{ userCode: 'hacker', name: 'Giữ lại' }]] },
    });
    expect(out).toEqual({ items: [[{ px: 1 }]], nested: { rows: [[{ name: 'Giữ lại' }]] } });
  });

  it('CARRY: khóa __proto__ trong payload không đổi prototype object kết quả', () => {
    const payload = JSON.parse('{"__proto__":{"polluted517":1},"keyword":"x"}') as Record<string, unknown>;
    const out = sanitizeBasePayload(payload);
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>)['polluted517']).toBeUndefined();
    expect(out).toEqual({ keyword: 'x' });
  });
});

/* ---------- Envelope upstream ---------- */

describe('dot517 envelope identity', () => {
  it('buildBaseEnvelope: envelope/identity server ghi đè khóa trùng tên client', () => {
    const env = buildBaseEnvelope(
      { OrganizeId: 'org-khac', Token: 'token-khac', userCode: 'hacker', keyword: 'x' },
      'token-server',
      { userCode: 'NV517', userName: 'Người kiểm 517' },
      'top-org-517',
      new Date(2026, 11, 19, 16, 0, 0),
    );
    expect(env['OrganizeId']).toBe('top-org-517');
    expect(env['Token']).toBe('token-server');
    expect(env['TokenType']).toBe('base.api');
    expect(env['userCode']).toBe('NV517');
    expect(env['userName']).toBe('Người kiểm 517');
    expect(env['keyword']).toBe('x');
  });

  it('CARRY: buildBaseEnvelope không giữ biến thể hoa-thường của khóa envelope/identity', () => {
    const env = buildBaseEnvelope(
      {
        organizeid: 'org-khac',
        TOKEN: 'token-khac',
        UserCode: 'hacker',
        appid: 'app-khac',
        timestamp: '2026-01-01',
        tokentype: 'x',
        keyword: 'x',
      },
      'token-server',
      { userCode: 'NV517', userName: 'Người kiểm 517' },
      'top-org-517',
    );
    for (const variant of ['organizeid', 'TOKEN', 'UserCode', 'appid', 'timestamp', 'tokentype']) {
      expect(variant in env, variant).toBe(false);
    }
    expect(env['OrganizeId']).toBe('top-org-517');
    expect(env['Token']).toBe('token-server');
    expect(env['keyword']).toBe('x');
  });

  it('identityFromOperator chỉ lấy userCode/userName từ operator session', () => {
    expect(identityFromOperator(operator)).toEqual({ userCode: 'NV517', userName: 'Người kiểm 517' });
    expect(identityFromOperator({} as never)).toEqual({ userCode: '', userName: '' });
  });

  it('catalogEnvelope/manageEnvelope: AppId cố định His.NextJS, OrganizeId do server truyền', () => {
    const cat = catalogEnvelope('top-org-517', { keyword: 'x' });
    expect(cat['AppId']).toBe('His.NextJS');
    expect(cat['OrganizeId']).toBe('top-org-517');
    expect(cat['Data']).toEqual({ keyword: 'x' });
    expect('OrganizeId' in catalogEnvelope()).toBe(false);

    const manage = manageEnvelope({ keyword: 'x' }, 'top-org-517');
    expect(manage.AppId).toBe('His.NextJS');
    expect(manage.OrganizeId).toBe('top-org-517');
    expect(manage.Data).toEqual({ keyword: 'x' });
  });
});

/* ---------- Session TTL / cookie ---------- */

describe('dot517 session TTL + cookie', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('tên cookie khóa cứng: session riêng base-web, SSO đúng hợp đồng .NET', () => {
    expect(SESSION_COOKIE).toBe('ohis_next_session_base_web');
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
  });

  it('TTL 30 phút trượt: dùng tiếp gia hạn, bỏ quá 30 phút thì hết hạn', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T16:00:00+07:00'));
    const { id, expiresAt } = createSession(operator);
    expect(expiresAt - Date.now()).toBe(30 * 60 * 1000);

    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('NV517');
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('NV517');
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(getSession(id)).toBeNull();
  });

  it('session lạ/rỗng -> null; destroySession hủy ngay', () => {
    expect(getSession(undefined)).toBeNull();
    expect(getSession(null)).toBeNull();
    expect(getSession('')).toBeNull();
    expect(getSession('khong-ton-tai-517')).toBeNull();
    const { id } = createSession(operator);
    destroySession(id);
    expect(getSession(id)).toBeNull();
  });

  it('cookie HttpOnly/SameSite=Lax/Path=/ Max-Age theo TTL; Secure chỉ production; clear Max-Age=0', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T16:00:00+07:00'));
    const header = sessionCookieHeader('sid-517', Date.now() + 30 * 60 * 1000);
    expect(header).toContain(`${SESSION_COOKIE}=sid-517`);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toContain('Max-Age=1800');
    expect(header).not.toContain('Secure');

    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid-517', Date.now() + 30 * 60 * 1000)).toContain('; Secure');

    const clear = clearSessionCookieHeader();
    expect(clear).toContain(`${SESSION_COOKIE}=;`);
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('Max-Age=0');
  });

  it('/api/auth/session: chưa login 401; đã login chỉ trả userCode/userName/userId/mustChangePassword', async () => {
    const anon = await sessionGET(new NextRequest('http://127.0.0.1:3538/api/auth/session'));
    expect(anon.status).toBe(401);
    expect(await anon.json()).toEqual({ ok: false, user: null });

    const res = await sessionGET(authedRequest('/api/auth/session'));
    expect(res.status).toBe(200);
    // Vòng 28 S2: thêm cờ mustChangePassword (user + top-level).
    expect(await res.json()).toEqual({
      ok: true,
      user: {
        userCode: 'NV517',
        userName: 'Người kiểm 517',
        userId: 'user-517',
        mustChangePassword: false,
      },
      mustChangePassword: false,
    });
  });

  it('/api/auth/logout: hủy session + clear cookie; không session vẫn 200 (miễn guard)', async () => {
    const { id } = createSession(operator);
    const res = await logoutPOST(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', {
        method: 'POST',
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(getSession(id)).toBeNull();

    const anon = await logoutPOST(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', { method: 'POST' }),
    );
    expect(anon.status).toBe(200);
  });
});
