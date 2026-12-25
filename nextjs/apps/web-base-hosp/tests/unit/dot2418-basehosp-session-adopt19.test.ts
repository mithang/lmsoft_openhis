import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * dot-2418: mở session adopt (dot-2416) + sliding refresh cookie
 * (dot-2390) cho 19 BFF route web-base-hosp ngoài base dispatch mà guard
 * nằm ngay trong route (17 route đọc session trực tiếp + doi-mat-khau
 * qua baseContextFromSession + thong-bao). Trước dot này các route đó
 * trả 401 khi session BFF hết hạn/idle >30 phút dù cookie SSO còn sống,
 * và response sau guard không refresh Max-Age cookie nên browser xóa
 * cookie sau 30 phút dù server session đã slide.
 *
 * Hợp đồng giữ nguyên kiến trúc SSO (không auth mới, không nới bảo mật):
 * - Session BFF còn sống -> dùng luôn, response sau guard refresh cookie
 *   theo throttle 60 giây của dot-2390, không chạm Redis.
 * - Session BFF chết/thiếu record + cookie SSO sống -> validate đúng
 *   đường sso-adopt hiện có (validateSsoToken: SIDELINED/hết hạn bị từ
 *   chối, refresh TTL Redis), hợp lệ mới mint session BFF id mới +
 *   Set-Cookie Max-Age=1800 trên response sau guard.
 * - Không cookie SSO / SSO chết -> 401 trần, không Set-Cookie, không
 *   gọi upstream (fail-closed như cũ).
 * - Route cần cơ sở mà operator adopt thiếu org -> 403 NO_ORGANIZE
 *   fail-closed (dot-2405 D3, như base dispatch dot-2416), không gọi
 *   upstream, không fallback org demo/client khai.
 *
 * Residual ngoài phạm vi dot-2418 (ghi trong report verify394): 11 route
 * guard qua helper dùng chung getCatalogOperator/getUsersOperator/
 * getStaffOperator (applications, co-so, danh-muc/bac-si-theo-chuc-vu,
 * chuc-vu, dan-toc, khoa, quoc-tich, tu-dien, nguoi-dung,
 * nguoi-dung/[account], to-chuc/nhan-vien) và middleware chặn /api/*
 * khi cookie BFF mất hẳn (adopt ở route chỉ chạy khi cookie còn nhưng
 * record server đã hết hạn/restart; điều hướng page vẫn qua rewrite
 * sso-adopt). validateSsoToken + upstream được mock — phần đọc
 * Redis/SIDELINED/TTL đã có test riêng ở sso-adopt.test.ts.
 */
const mocks = vi.hoisted(() => ({
  validateSsoToken: vi.fn(),
  getOrgList: vi.fn(async () => []),
  getDepartList: vi.fn(async () => []),
  getSysUserPage: vi.fn(async () => []),
  getMenuList: vi.fn(async () => [{ id: 'm1' }]),
  getRegAppList: vi.fn(async () => []),
  getDrugFormulationUsageList: vi.fn(async () => []),
  getMediUsageList: vi.fn(async () => []),
  getCachedHisDiagnose: vi.fn(async () => []),
  getChargeCategories: vi.fn(async () => []),
  getChargeItemPage: vi.fn(async () => ({ rows: [], total: 0, totalPages: 0 })),
  getChargeItemByCode: vi.fn(async () => ({ item: { sfxmCode: 'ABC' }, duplicateCount: 1 })),
  getMedicinePage: vi.fn(async () => ({ rows: [], total: 0, totalPages: 0 })),
  getMedicineByCode: vi.fn(async () => ({ ypCode: 'YP1' })),
  getMaterialItemPage: vi.fn(async () => ({ rows: [], total: 0, totalPages: 0 })),
  getPatiAreas: vi.fn(async () => []),
  getWardDeptRelations: vi.fn(async () => []),
  getInHosPatients: vi.fn(async () => []),
  sendNoticeToUser: vi.fn(async () => 'sent'),
  getSuppliers: vi.fn(async () => []),
  fetchVisitNum: vi.fn(async () => ({ months: [] })),
  getNoticeGroups: vi.fn(async () => []),
  getNoticeInbox: vi.fn(async () => []),
  callBase: vi.fn(async () => ({ ok: true })),
  fetch: vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      connectionToken: 'tok-1',
      negotiateVersion: 1,
      availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text', 'Binary'] }],
    }),
  })),
}));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

vi.mock('@/lib/baseapi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/baseapi')>();
  return {
    ...actual,
    getOrgList: mocks.getOrgList,
    getDepartList: mocks.getDepartList,
    getSysUserPage: mocks.getSysUserPage,
    getMenuList: mocks.getMenuList,
    getRegAppList: mocks.getRegAppList,
    getDrugFormulationUsageList: mocks.getDrugFormulationUsageList,
    getMediUsageList: mocks.getMediUsageList,
  };
});

vi.mock('@/lib/manage-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/manage-api')>();
  return {
    ...actual,
    getCachedHisDiagnose: mocks.getCachedHisDiagnose,
    getChargeCategories: mocks.getChargeCategories,
    getChargeItemPage: mocks.getChargeItemPage,
    getChargeItemByCode: mocks.getChargeItemByCode,
    getMedicinePage: mocks.getMedicinePage,
    getMedicineByCode: mocks.getMedicineByCode,
    getMaterialItemPage: mocks.getMaterialItemPage,
  };
});

vi.mock('@/lib/ward-bed', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/ward-bed')>();
  return {
    ...actual,
    getPatiAreas: mocks.getPatiAreas,
    getWardDeptRelations: mocks.getWardDeptRelations,
    getInHosPatients: mocks.getInHosPatients,
  };
});

vi.mock('@/lib/hosp-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/hosp-api')>();
  return { ...actual, sendNoticeToUser: mocks.sendNoticeToUser, getSuppliers: mocks.getSuppliers };
});

vi.mock('@/lib/visit-num', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/visit-num')>();
  return { ...actual, fetchVisitNum: mocks.fetchVisitNum };
});

vi.mock('@/lib/notice', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/notice')>();
  return { ...actual, getNoticeGroups: mocks.getNoticeGroups, getNoticeInbox: mocks.getNoticeInbox };
});

vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: mocks.callBase };
});

vi.mock('@/lib/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/env')>();
  return { ...actual, hospApiUrl: () => 'http://127.0.0.1:5333' };
});

const T0 = new Date('2026-12-23T08:00:00+07:00').getTime();
const SSO_OPERATOR = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
};
const NO_ORG_OPERATOR = { userId: 'user-2', userCode: '000001', userName: 'Thieu co so' };

interface RouteCase {
  /** Đường dẫn route file tương đối src/app/api. */
  file: string;
  label: string;
  expectedStatus: number;
  /** Route bắt buộc org từ session (thiếu -> 403 NO_ORGANIZE). */
  needsOrg: boolean;
  /** Mock upstream chính; null khi route không gọi upstream (notice GET 405). */
  upstream: (() => unknown) | null;
  call: (req: NextRequest) => Promise<Response>;
  init?: { method: string; body: string };
}

async function loadCases(): Promise<RouteCase[]> {
  const [
    connectionStatus,
    chanDoan,
    khuBenh,
    khuTheoKhoa,
    nhomThuPhi,
    thuPhi,
    thuPhiDetail,
    thuoc,
    thuocDetail,
    vatTu,
    doiMatKhau,
    drugFormulations,
    drugUsage,
    notice,
    suppliers,
    menu,
    noiTru,
    thongBao,
    visitNum,
  ] = await Promise.all([
    import('@/app/api/connection-status/route'),
    import('@/app/api/danh-muc/chan-doan/route'),
    import('@/app/api/danh-muc/khu-benh/route'),
    import('@/app/api/danh-muc/khu-theo-khoa/route'),
    import('@/app/api/danh-muc/nhom-thu-phi/route'),
    import('@/app/api/danh-muc/thu-phi/route'),
    import('@/app/api/danh-muc/thu-phi/[sfxmCode]/route'),
    import('@/app/api/danh-muc/thuoc/route'),
    import('@/app/api/danh-muc/thuoc/[ypCode]/route'),
    import('@/app/api/danh-muc/vat-tu/route'),
    import('@/app/api/doi-mat-khau/route'),
    import('@/app/api/drug-formulations/route'),
    import('@/app/api/drug-usage/route'),
    import('@/app/api/hosp/notice/route'),
    import('@/app/api/hosp/suppliers/route'),
    import('@/app/api/menu/route'),
    import('@/app/api/noi-tru/benh-nhan/route'),
    import('@/app/api/thong-bao/route'),
    import('@/app/api/visit-num/route'),
  ]);
  return [
    { file: 'connection-status/route.ts', label: 'GET /api/connection-status', expectedStatus: 200, needsOrg: false, upstream: mocks.getOrgList, call: (r) => connectionStatus.GET(r) },
    { file: 'danh-muc/chan-doan/route.ts', label: 'GET /api/danh-muc/chan-doan', expectedStatus: 200, needsOrg: true, upstream: mocks.getCachedHisDiagnose, call: (r) => chanDoan.GET(r) },
    { file: 'danh-muc/khu-benh/route.ts', label: 'GET /api/danh-muc/khu-benh', expectedStatus: 200, needsOrg: true, upstream: mocks.getPatiAreas, call: (r) => khuBenh.GET(r) },
    { file: 'danh-muc/khu-theo-khoa/route.ts', label: 'GET /api/danh-muc/khu-theo-khoa', expectedStatus: 200, needsOrg: true, upstream: mocks.getWardDeptRelations, call: (r) => khuTheoKhoa.GET(r) },
    { file: 'danh-muc/nhom-thu-phi/route.ts', label: 'GET /api/danh-muc/nhom-thu-phi', expectedStatus: 200, needsOrg: true, upstream: mocks.getChargeCategories, call: (r) => nhomThuPhi.GET(r) },
    { file: 'danh-muc/thu-phi/route.ts', label: 'GET /api/danh-muc/thu-phi', expectedStatus: 200, needsOrg: true, upstream: mocks.getChargeItemPage, call: (r) => thuPhi.GET(r) },
    { file: 'danh-muc/thu-phi/[sfxmCode]/route.ts', label: 'GET /api/danh-muc/thu-phi/[sfxmCode]', expectedStatus: 200, needsOrg: true, upstream: mocks.getChargeItemByCode, call: (r) => thuPhiDetail.GET(r, { params: Promise.resolve({ sfxmCode: 'ABC' }) }) },
    { file: 'danh-muc/thuoc/route.ts', label: 'GET /api/danh-muc/thuoc', expectedStatus: 200, needsOrg: true, upstream: mocks.getMedicinePage, call: (r) => thuoc.GET(r) },
    { file: 'danh-muc/thuoc/[ypCode]/route.ts', label: 'GET /api/danh-muc/thuoc/[ypCode]', expectedStatus: 200, needsOrg: true, upstream: mocks.getMedicineByCode, call: (r) => thuocDetail.GET(r, { params: Promise.resolve({ ypCode: 'YP1' }) }) },
    { file: 'danh-muc/vat-tu/route.ts', label: 'GET /api/danh-muc/vat-tu', expectedStatus: 200, needsOrg: true, upstream: mocks.getMaterialItemPage, call: (r) => vatTu.GET(r) },
    {
      file: 'doi-mat-khau/route.ts', label: 'POST /api/doi-mat-khau', expectedStatus: 200, needsOrg: true, upstream: mocks.callBase,
      call: (r) => doiMatKhau.POST(r),
      init: { method: 'POST', body: JSON.stringify({ newpwd: 'abc123', renewpwd: 'abc123' }) },
    },
    { file: 'drug-formulations/route.ts', label: 'GET /api/drug-formulations', expectedStatus: 200, needsOrg: false, upstream: mocks.getDrugFormulationUsageList, call: (r) => drugFormulations.GET(r) },
    { file: 'drug-usage/route.ts', label: 'GET /api/drug-usage', expectedStatus: 200, needsOrg: false, upstream: mocks.getMediUsageList, call: (r) => drugUsage.GET(r) },
    { file: 'hosp/notice/route.ts', label: 'GET /api/hosp/notice', expectedStatus: 405, needsOrg: false, upstream: null, call: (r) => notice.GET(r) },
    {
      file: 'hosp/notice/route.ts', label: 'POST /api/hosp/notice', expectedStatus: 200, needsOrg: true, upstream: mocks.sendNoticeToUser,
      call: (r) => notice.POST(r),
      init: { method: 'POST', body: JSON.stringify({ user: 'u1', message: 'hi' }) },
    },
    { file: 'hosp/suppliers/route.ts', label: 'GET /api/hosp/suppliers', expectedStatus: 200, needsOrg: true, upstream: mocks.getSuppliers, call: (r) => suppliers.GET(r) },
    { file: 'menu/route.ts', label: 'GET /api/menu', expectedStatus: 200, needsOrg: false, upstream: mocks.getMenuList, call: (r) => menu.GET(r) },
    { file: 'noi-tru/benh-nhan/route.ts', label: 'GET /api/noi-tru/benh-nhan', expectedStatus: 200, needsOrg: true, upstream: mocks.getInHosPatients, call: (r) => noiTru.GET(r) },
    { file: 'thong-bao/route.ts', label: 'GET /api/thong-bao', expectedStatus: 200, needsOrg: true, upstream: mocks.getNoticeGroups, call: (r) => thongBao.GET(r) },
    {
      file: 'thong-bao/route.ts', label: 'POST /api/thong-bao', expectedStatus: 200, needsOrg: true, upstream: mocks.fetch,
      call: (r) => thongBao.POST(r),
      init: { method: 'POST', body: '{}' },
    },
    { file: 'visit-num/route.ts', label: 'GET /api/visit-num', expectedStatus: 200, needsOrg: true, upstream: mocks.fetchVisitNum, call: (r) => visitNum.GET(r) },
  ];
}

function reqWithCookies(c: RouteCase, cookies: Record<string, string>): NextRequest {
  const cookie = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
  return new NextRequest('http://127.0.0.1:3533/api/x?orgId=org-client-khai', {
    method: c.init?.method ?? 'GET',
    headers: { cookie, 'content-type': 'application/json' },
    body: c.init?.body,
  });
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
  vi.stubGlobal('fetch', mocks.fetch);
  for (const fn of Object.values(mocks)) fn.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('dot2418 quét tĩnh 19 route adopt/refresh', () => {
  // dot-2564 review89 X-35: loadCases import 19 route, targeted đo
  // ~4,3s sát timeout mặc định 5s, full run tải cao timeout giả.
  // Nâng timeout riêng test quét này, assertion giữ nguyên.
  it('đúng 19 route file, guard adopt + bọc cookie sau guard, không guard cũ', async () => {
    const cases = await loadCases();
    const files = [...new Set(cases.map((c) => c.file))].sort();
    expect(files).toHaveLength(19);
    const apiRoot = resolve(__dirname, '../../src/app/api');
    for (const file of files) {
      const src = readFileSync(join(apiRoot, file), 'utf8');
      expect(src, file).toContain('getOrAdoptSession(');
      expect(src, file).toContain('applySessionCookie(');
      expect(src, file).not.toMatch(
        /\b(getSession|getCatalogOperator|getUsersOperator|getStaffOperator|baseContextFromSession|withSessionRefresh)\(/,
      );
    }
  }, 30_000);
});

describe('dot2418 19 route — session BFF hết hạn, SSO còn sống thì adopt', () => {
  it('mọi handler qua guard (không 401) + mint session mới Max-Age=1800, org từ SSO', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();
      mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);

      const res = await c.call(
        reqWithCookies(c, { [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-song' }),
      );

      expect(res.status, c.label).toBe(c.expectedStatus);
      expect(mocks.validateSsoToken, c.label).toHaveBeenCalledWith('sso-token-song');
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie, c.label).toContain('Max-Age=1800');
      const newId = sessionIdFrom(setCookie);
      expect(newId, c.label).not.toBe(oldId);
      expect(getSession(newId)?.topOrganizeId, c.label).toBe('org-1');
      destroySession(newId);
    }
    // Org gửi upstream lấy từ session SSO, không lấy orgId client khai:
    // visit-num nhận nguyên operator adopt (topOrganizeId org-1).
    const visitCase = cases.find((c) => c.file === 'visit-num/route.ts')!;
    const oldId = expiredBffSessionId();
    mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);
    await visitCase.call(
      reqWithCookies(visitCase, { [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-song' }),
    );
    const operatorArg = (mocks.fetchVisitNum.mock.calls.at(-1) as unknown[])[0] as {
      topOrganizeId?: string;
    };
    expect(operatorArg.topOrganizeId).toBe('org-1');
  });

  it('SSO chết/không hợp lệ -> 401 trần, không mint, không gọi upstream', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();
      mocks.validateSsoToken.mockResolvedValue(null);

      const res = await c.call(
        reqWithCookies(c, { [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-chet' }),
      );

      expect(res.status, c.label).toBe(401);
      expect(res.headers.get('set-cookie'), c.label).toBeNull();
      if (c.upstream) expect(c.upstream, c.label).not.toHaveBeenCalled();
    }
  });

  it('không cookie SSO -> 401, không gọi validate Redis, không upstream', async () => {
    const cases = await loadCases();
    for (const c of cases) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();

      const res = await c.call(reqWithCookies(c, { [SESSION_COOKIE]: oldId }));

      expect(res.status, c.label).toBe(401);
      expect(res.headers.get('set-cookie'), c.label).toBeNull();
      expect(mocks.validateSsoToken, c.label).not.toHaveBeenCalled();
      if (c.upstream) expect(c.upstream, c.label).not.toHaveBeenCalled();
    }
  });

  it('operator adopt thiếu org -> route cần org 403 NO_ORGANIZE, không upstream', async () => {
    const cases = await loadCases();
    for (const c of cases.filter((x) => x.needsOrg)) {
      for (const fn of Object.values(mocks)) fn.mockClear();
      const oldId = expiredBffSessionId();
      mocks.validateSsoToken.mockResolvedValue(NO_ORG_OPERATOR);

      const res = await c.call(
        reqWithCookies(c, { [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-thieu-org' }),
      );

      expect(res.status, c.label).toBe(403);
      const body = (await res.clone().json()) as { kind?: string };
      expect(body.kind, c.label).toBe('NO_ORGANIZE');
      if (c.upstream) expect(c.upstream, c.label).not.toHaveBeenCalled();
      const adopted = res.headers.get('set-cookie');
      if (adopted) destroySession(sessionIdFrom(adopted));
    }
  });
});

describe('dot2418 19 route — session BFF còn sống thì sliding refresh cookie', () => {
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
        reqWithCookies(c, { [SESSION_COOKIE]: id, [SSO_COOKIE]: 'sso-token-chet' }),
      );

      expect(res.status, c.label).toBe(c.expectedStatus);
      expect(mocks.validateSsoToken, c.label).not.toHaveBeenCalled();
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie, c.label).toContain('Max-Age=1800');
      expect(sessionIdFrom(setCookie), c.label).toBe(id);
      destroySession(id);
    }
  });
});
