import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * dot-2519 (review74 X-05): đóng residual session-adopt/refresh còn lại
 * sau dot-2416/2418 — 11 BFF route guard qua helper dùng chung
 * getCatalogOperator/getUsersOperator/getStaffOperator (applications,
 * co-so, danh-muc/bac-si-theo-chuc-vu|chuc-vu|dan-toc|khoa|quoc-tich,
 * tu-dien, nguoi-dung, nguoi-dung/[account], to-chuc/nhan-vien) và
 * middleware chặn /api/* khi cookie BFF mất hẳn.
 *
 * Trước dot này: session BFF hết hạn/restart (record server chết) hoặc
 * cookie BFF bị browser xóa sau 30 phút thì 11 route trên trả 401 dù
 * cookie SSO .NET còn sống, response sau guard không refresh Max-Age
 * cookie; middleware trả 401 ngay cho /api/* không cookie BFF nên
 * adopt ở route không bao giờ chạy được trong case cookie-missing.
 *
 * Hợp đồng giữ nguyên kiến trúc SSO (không auth mới, không nới bảo mật,
 * mẫu dot-2418):
 * - Session BFF còn sống -> dùng luôn, response sau guard refresh cookie
 *   theo throttle 60 giây của dot-2390, không chạm Redis.
 * - Session BFF chết/thiếu + cookie SSO sống -> validate đúng đường
 *   sso-adopt hiện có (validateSsoToken), hợp lệ mới mint session BFF
 *   id mới + Set-Cookie Max-Age=1800 trên response sau guard (kể cả
 *   400/403/404/502 sau guard).
 * - Không cookie SSO / SSO chết -> 401 trần, không Set-Cookie, không
 *   gọi upstream (fail-closed như cũ).
 * - Middleware: /api/* thiếu cookie BFF nhưng CÓ cookie SSO -> cho qua
 *   tới route (lớp 2 getOrAdoptSession validate thật/401); thiếu cả hai
 *   -> 401 như cũ. Page giữ nguyên rewrite sso-adopt/login. Middleware
 *   vẫn không refresh cookie mù (edge không đọc store, dot-2390).
 *   Audit dot-2519: mọi /api route ngoài /api/auth/* + /api/health đều
 *   có guard lớp 2, nên cho qua theo sự hiện diện cookie SSO không yếu
 *   hơn cookie BFF giả hiện nay (middleware chỉ kiểm hiện diện).
 *
 * validateSsoToken + upstream được mock — phần đọc Redis/SIDELINED/TTL
 * đã có test riêng ở sso-adopt.test.ts. Store BFF in-memory (X-06)
 * ngoài phạm vi dot này.
 */
const mocks = vi.hoisted(() => ({
  validateSsoToken: vi.fn(),
  fetchCatalog: vi.fn(async () => []),
  fetchSysItems: vi.fn(async () => []),
  getOrgList: vi.fn(async () => []),
  fetchSysUserPage: vi.fn(async () => ({
    rows: [{ account: '000000' }],
    total: 1,
    departmentFiltered: false,
  })),
  fetchStaffList: vi.fn(async () => ({
    rows: [],
    total: 0,
    distinctPeople: 0,
    upstreamTotal: 0,
    people: [],
  })),
}));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

vi.mock('@/lib/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/catalog')>();
  return { ...actual, fetchCatalog: mocks.fetchCatalog, fetchSysItems: mocks.fetchSysItems };
});

vi.mock('@/lib/manage-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/manage-api')>();
  return { ...actual, getOrgList: mocks.getOrgList };
});

vi.mock('@/lib/users', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/users')>();
  return { ...actual, fetchSysUserPage: mocks.fetchSysUserPage };
});

vi.mock('@/lib/staff', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/staff')>();
  return { ...actual, fetchStaffList: mocks.fetchStaffList };
});

const T0 = new Date('2026-12-25T05:00:00+07:00').getTime();
const SSO_OPERATOR = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
};

interface RouteCase {
  file: string;
  label: string;
  upstream: () => unknown;
  call: (req: NextRequest) => Promise<Response>;
}

async function loadCases(): Promise<RouteCase[]> {
  const [
    applications,
    coSo,
    bacSi,
    chucVu,
    danToc,
    khoa,
    quocTich,
    tuDien,
    nguoiDung,
    nguoiDungDetail,
    nhanVien,
  ] = await Promise.all([
    import('@/app/api/applications/route'),
    import('@/app/api/co-so/route'),
    import('@/app/api/danh-muc/bac-si-theo-chuc-vu/route'),
    import('@/app/api/danh-muc/chuc-vu/route'),
    import('@/app/api/danh-muc/dan-toc/route'),
    import('@/app/api/danh-muc/khoa/route'),
    import('@/app/api/danh-muc/quoc-tich/route'),
    import('@/app/api/tu-dien/route'),
    import('@/app/api/nguoi-dung/route'),
    import('@/app/api/nguoi-dung/[account]/route'),
    import('@/app/api/to-chuc/nhan-vien/route'),
  ]);
  return [
    { file: 'applications/route.ts', label: 'GET /api/applications', upstream: mocks.fetchCatalog, call: (r) => applications.GET(r) },
    { file: 'co-so/route.ts', label: 'GET /api/co-so', upstream: mocks.getOrgList, call: (r) => coSo.GET(r) },
    { file: 'danh-muc/bac-si-theo-chuc-vu/route.ts', label: 'GET /api/danh-muc/bac-si-theo-chuc-vu', upstream: mocks.fetchCatalog, call: (r) => bacSi.GET(r) },
    { file: 'danh-muc/chuc-vu/route.ts', label: 'GET /api/danh-muc/chuc-vu', upstream: mocks.fetchCatalog, call: (r) => chucVu.GET(r) },
    { file: 'danh-muc/dan-toc/route.ts', label: 'GET /api/danh-muc/dan-toc', upstream: mocks.fetchCatalog, call: (r) => danToc.GET(r) },
    { file: 'danh-muc/khoa/route.ts', label: 'GET /api/danh-muc/khoa', upstream: mocks.fetchCatalog, call: (r) => khoa.GET(r) },
    { file: 'danh-muc/quoc-tich/route.ts', label: 'GET /api/danh-muc/quoc-tich', upstream: mocks.fetchCatalog, call: (r) => quocTich.GET(r) },
    { file: 'tu-dien/route.ts', label: 'GET /api/tu-dien', upstream: mocks.fetchSysItems, call: (r) => tuDien.GET(r) },
    { file: 'nguoi-dung/route.ts', label: 'GET /api/nguoi-dung', upstream: mocks.fetchSysUserPage, call: (r) => nguoiDung.GET(r) },
    {
      file: 'nguoi-dung/[account]/route.ts',
      label: 'GET /api/nguoi-dung/[account]',
      upstream: mocks.fetchSysUserPage,
      call: (r) => nguoiDungDetail.GET(r, { params: Promise.resolve({ account: '000000' }) }),
    },
    { file: 'to-chuc/nhan-vien/route.ts', label: 'GET /api/to-chuc/nhan-vien', upstream: mocks.fetchStaffList, call: (r) => nhanVien.GET(r) },
  ];
}

function reqWithCookies(cookies: Record<string, string>): NextRequest {
  const cookie = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
  return new NextRequest('http://127.0.0.1:3533/api/x', { headers: { cookie } });
}

/** Tạo session BFF ở T0 rồi nhảy qua mốc idle 31 phút (record hết hạn). */
function expiredBffSessionId(): string {
  vi.setSystemTime(T0);
  const { id } = createSession({ userCode: '000000', topOrganizeId: 'org-1', organizeId: 'org-1' });
  vi.setSystemTime(T0 + 31 * 60 * 1000);
  return id;
}

function sessionIdFrom(setCookie: string | null): string {
  const match = setCookie?.match(new RegExp(`${SESSION_COOKIE}=([^;]+);`));
  expect(match, 'Set-Cookie session BFF').not.toBeNull();
  return match![1];
}

beforeEach(() => {
  vi.useFakeTimers();
  for (const fn of Object.values(mocks)) fn.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dot2519 quét tĩnh 11 route helper-guarded adopt/refresh', () => {
  it('đúng 11 route file, guard adopt + bọc cookie sau guard, không helper guard cũ', async () => {
    const cases = await loadCases();
    const files = [...new Set(cases.map((c) => c.file))].sort();
    expect(files).toHaveLength(11);
    const apiRoot = resolve(__dirname, '../../src/app/api');
    for (const file of files) {
      const src = readFileSync(join(apiRoot, file), 'utf8');
      expect(src, file).toContain('getOrAdoptSession(');
      expect(src, file).toContain('applySessionCookie(');
      expect(src, file).not.toMatch(
        /\b(getSession|getCatalogOperator|getUsersOperator|getStaffOperator|withSessionRefresh)\(/,
      );
    }
  });
});

describe('dot2519 11 route — session BFF hết hạn, SSO còn sống thì adopt', () => {
  it('mọi route qua guard 200 + mint session mới Max-Age=1800, org từ SSO', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();
      mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);

      const res = await c.call(
        reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-song' }),
      );

      expect(res.status, c.label).toBe(200);
      expect(mocks.validateSsoToken, c.label).toHaveBeenCalledWith('sso-token-song');
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie, c.label).toContain('Max-Age=1800');
      const newId = sessionIdFrom(setCookie);
      expect(newId, c.label).not.toBe(oldId);
      expect(getSession(newId)?.topOrganizeId, c.label).toBe('org-1');
      destroySession(newId);
    }
  });

  it('cookie BFF mất hẳn + SSO sống -> adopt 200 (case middleware cho qua)', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      vi.setSystemTime(T0);
      mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);

      const res = await c.call(reqWithCookies({ [SSO_COOKIE]: 'sso-token-song' }));

      expect(res.status, c.label).toBe(200);
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie, c.label).toContain('Max-Age=1800');
      destroySession(sessionIdFrom(setCookie));
    }
  });

  it('SSO chết/không hợp lệ -> 401 trần, không mint, không gọi upstream', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();
      mocks.validateSsoToken.mockResolvedValue(null);

      const res = await c.call(
        reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-chet' }),
      );

      expect(res.status, c.label).toBe(401);
      expect(res.headers.get('set-cookie'), c.label).toBeNull();
      expect(c.upstream, c.label).not.toHaveBeenCalled();
    }
  });

  it('không cookie SSO -> 401, không gọi validate Redis, không upstream', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();

      const res = await c.call(reqWithCookies({ [SESSION_COOKIE]: oldId }));

      expect(res.status, c.label).toBe(401);
      expect(res.headers.get('set-cookie'), c.label).toBeNull();
      expect(mocks.validateSsoToken, c.label).not.toHaveBeenCalled();
      expect(c.upstream, c.label).not.toHaveBeenCalled();
    }
  });
});

describe('dot2519 11 route — session BFF còn sống thì sliding refresh cookie', () => {
  it('qua throttle 60s -> Set-Cookie cùng id Max-Age=1800, không validate SSO', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      vi.setSystemTime(T0);
      const { id } = createSession({
        userCode: '000000',
        userName: 'Quan tri',
        topOrganizeId: 'org-1',
        organizeId: 'org-1',
      });
      vi.setSystemTime(T0 + 61 * 1000);
      mocks.validateSsoToken.mockResolvedValue(null);

      const res = await c.call(
        reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'sso-token-chet' }),
      );

      expect(res.status, c.label).toBe(200);
      expect(mocks.validateSsoToken, c.label).not.toHaveBeenCalled();
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie, c.label).toContain('Max-Age=1800');
      expect(sessionIdFrom(setCookie), c.label).toBe(id);
      destroySession(id);
    }
  });
});

describe('dot2519 middleware cookie-missing case', () => {
  function mwReq(path: string, cookies: Record<string, string>): NextRequest {
    const cookie = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    return new NextRequest(`http://127.0.0.1:3533${path}`, { headers: { cookie } });
  }

  it('/api/* thiếu cookie BFF nhưng có cookie SSO -> cho qua lớp 2 adopt', () => {
    for (const path of ['/api/applications', '/api/menu', '/api/base', '/api/nguoi-dung']) {
      const res = middleware(mwReq(path, { [SSO_COOKIE]: 'sso-token-song' }));
      expect(res.status, path).toBe(200);
      expect(res.headers.get('x-middleware-next'), path).toBe('1');
      expect(res.headers.get('set-cookie'), path).toBeNull();
    }
  });

  it('/api/* thiếu cả hai cookie -> 401 như cũ', () => {
    const res = middleware(mwReq('/api/applications', {}));
    expect(res.status).toBe(401);
  });

  it('/api/* có cookie BFF -> cho qua như cũ (lớp 2 validate record)', () => {
    const res = middleware(mwReq('/api/applications', { [SESSION_COOKIE]: 'bat-ky' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('x-middleware-next')).toBe('1');
  });

  it('page thiếu cookie BFF + có SSO -> rewrite sso-adopt như cũ', () => {
    const res = middleware(mwReq('/', { [SSO_COOKIE]: 'sso-token-song' }));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth/sso-adopt');
  });

  it('page thiếu cả hai -> handler 307 /login?next (dot-3054 pilot 95); exempt giữ nguyên', () => {
    const guest = middleware(mwReq('/', {}));
    expect(guest.headers.get('x-middleware-rewrite')).toContain('/api/legacy-redirect');
    expect(guest.headers.get('x-middleware-request-x-guest-login-next')).toBe('/');
    for (const path of ['/login', '/api/health', '/api/auth/session']) {
      const res = middleware(mwReq(path, {}));
      expect(res.headers.get('x-middleware-next'), path).toBe('1');
    }
  });
});
