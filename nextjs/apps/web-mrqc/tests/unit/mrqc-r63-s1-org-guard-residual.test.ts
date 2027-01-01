import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * Vòng 63 S1 (residual vòng 62): menu (vòng 61) + 23 route
 * api/qc/* (vòng 62) đã guard tổ chức phiên bằng
 * normalizedUserOrganizeId, nhưng còn sót:
 * - trang chủ `normalizedUserOrganizeId(operator) ||
 *   DEMO_ORGANIZE_ID`: phiên thiếu tổ chức vẫn đếm đơn xin/
 *   thông báo/cấu hình của tổ chức demo như của cơ sở mình;
 * - api/qc/toan-van-ho-so + api/qc/clients-data: thiếu tổ chức
 *   ném lỗi trong try -> 502 kèm gia hạn cookie, thay vì 401
 *   fail-closed như các route qc còn lại;
 * - api/connection-status: probe 5 endpoint bằng envelope dịch
 *   vụ fallback tổ chức demo (lib/baseapi svcOrganizeId) nên
 *   phiên thiếu tổ chức vẫn "kết nối được" dưới tổ chức demo;
 * - api/sso-admin: callSsoAdmin ném thiếu tổ chức -> 502 kèm
 *   gia hạn cookie;
 * - api/nguoi-dung (+/[account]): đã 401 qua NO_ORGANIZE nhưng
 *   chỉ sau 400 tham số, chưa nhất quán 401-trước-400 vòng 62.
 * Nay mọi đường trên dùng chung chuẩn vòng 61/62: topOrganizeId
 * thật thắng, trắng/vô hình/bẩn giữa chuỗi lùi organizeId sạch,
 * cả hai thiếu -> 401 trước 400/upstream, không gia hạn cookie;
 * trang chủ không gọi chỉ số QC theo tổ chức khi thiếu tổ chức
 * (hiện "Chưa tải được", không số demo). Đường khắc phục thiếu
 * tổ chức (auth/switch-org, chon-co-so) và dữ liệu tham chiếu
 * không theo tổ chức (drug-usage/drug-formulations) giữ nguyên.
 * Workflow: Planning (rà mọi route/page/lib còn fallback demo/
 * thiếu guard) -> Review (401 trước 400/upstream, không nới
 * guard, không chặn đường chọn cơ sở) -> Development (6 route
 * + trang chủ + envelope dịch vụ lib/baseapi) -> Testing (file
 * này + mrqc-r63-s1-svc-envelope đỏ trước/xanh sau, regression
 * họ session/menu/qc-org) -> Review -> Publishing (parent).
 */
const hoisted = vi.hoisted(() => ({
  operator: {} as Record<string, unknown>,
}));

vi.mock('@/lib/baseapi', () => ({
  getItemDetailsList: vi.fn(),
  getOrgList: vi.fn(),
  getDepartList: vi.fn(),
  getSysUserPage: vi.fn(),
  getMenuList: vi.fn(),
  getRegAppList: vi.fn(),
  getMediUsageList: vi.fn(),
  getDrugFormulationUsageList: vi.fn(),
}));

vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: 'org-demo-r63',
  getNoticeUnReadProc: vi.fn(),
}));

vi.mock('@/lib/mrqc-api', () => ({
  getBlApplyList: vi.fn(),
  getSysConfigList: vi.fn(),
  formatMrqcTimestamp: vi.fn(() => '2027-01-02 00:00:00'),
}));

vi.mock('@/lib/emr-record-content', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/emr-record-content')>();
  return { ...actual, getRecordContent: vi.fn() };
});

vi.mock('@/lib/sso-admin', () => ({
  callSsoAdmin: vi.fn(),
  isSsoAdminReadAction: (v: unknown) => v === 'GetRoleGridJson',
  normalizeGrid: vi.fn(() => ({ rows: [], total: 0 })),
  normalizeRole: vi.fn(),
  normalizeSysLog: vi.fn(),
}));

vi.mock('@/lib/users', async () => {
  const { NextResponse } = await import('next/server');
  return {
    fetchSysUserPage: vi.fn(),
    findUserByAccount: (rows: Array<{ account?: string }>, account: string) =>
      rows.find((r) => r.account?.trim().toLowerCase() === account.trim().toLowerCase()),
    usersUnauthorized: () =>
      NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' }, { status: 401 }),
    usersOk: (data: unknown, total: number) => NextResponse.json({ ok: true, data, total }),
    usersError: () => NextResponse.json({ ok: false, error: 'Lỗi' }, { status: 502 }),
  };
});

vi.mock('@/lib/require-operator', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/require-operator')>();
  return { ...actual, requireOperator: vi.fn(async () => hoisted.operator) };
});

vi.mock('@/components/Shell', () => ({
  Shell: ({ children }: { children?: unknown }) => children ?? null,
}));

// Trang chủ chỉ cần gọi upstream đúng tổ chức; UI thật là phạm vi S2/S3.
vi.mock('@his-next/ui-web', () => ({
  AppAlert: () => null,
  AppCard: () => null,
  AppTable: () => null,
  ErrorState: () => null,
}));

vi.mock('next/link', () => ({
  default: () => null,
}));

import { GET as clientsData } from '@/app/api/qc/clients-data/route';
import { GET as toanVan } from '@/app/api/qc/toan-van-ho-so/route';
import { GET as connectionStatus } from '@/app/api/connection-status/route';
import { POST as ssoAdmin } from '@/app/api/sso-admin/route';
import { GET as nguoiDung } from '@/app/api/nguoi-dung/route';
import { GET as nguoiDungChiTiet } from '@/app/api/nguoi-dung/[account]/route';
import DashboardPage from '@/app/page';
import * as baseApi from '@/lib/baseapi';
import * as manageApi from '@/lib/manage-api';
import * as mrqcApi from '@/lib/mrqc-api';
import * as emrContent from '@/lib/emr-record-content';
import * as ssoAdminLib from '@/lib/sso-admin';
import * as usersLib from '@/lib/users';

type MockFn = ReturnType<typeof vi.fn>;

const BASE_OPERATOR = {
  userId: 'u-r63s1',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-top-r63',
  organizeId: 'org-r63',
};
const MINUTE = 60_000;

function getReq(cookie: string, path: string): NextRequest {
  return new NextRequest(`http://127.0.0.1:3020${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${cookie}` },
  });
}

function jsonReq(cookie: string, path: string, body: unknown): NextRequest {
  return new NextRequest(`http://127.0.0.1:3020${path}`, {
    method: 'POST',
    headers: { cookie: `${SESSION_COOKIE}=${cookie}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** 6 handler còn thiếu guard tổ chức + request hợp lệ + upstream phải im khi 401. */
const CASES: Array<{
  name: string;
  call: (cookie: string) => Promise<Response>;
  badCall: (cookie: string) => Promise<Response>;
  upstream: MockFn[];
  refreshOnOk: boolean;
}> = [
  {
    name: 'qc/clients-data GET',
    call: (c) => clientsData(getReq(c, '/api/qc/clients-data')),
    badCall: (c) => clientsData(getReq(c, '/api/qc/clients-data?la=1')),
    upstream: [baseApi.getItemDetailsList as MockFn],
    refreshOnOk: true,
  },
  {
    name: 'qc/toan-van-ho-so GET',
    call: (c) => toanVan(getReq(c, '/api/qc/toan-van-ho-so?blid=B1&zyh=01000')),
    badCall: (c) => toanVan(getReq(c, '/api/qc/toan-van-ho-so?blid=B1')),
    upstream: [emrContent.getRecordContent as MockFn],
    refreshOnOk: true,
  },
  {
    name: 'connection-status GET',
    call: (c) => connectionStatus(getReq(c, '/api/connection-status')),
    badCall: (c) => connectionStatus(getReq(c, '/api/connection-status?la=1')),
    upstream: [
      baseApi.getOrgList as MockFn,
      baseApi.getDepartList as MockFn,
      baseApi.getSysUserPage as MockFn,
      baseApi.getMenuList as MockFn,
      baseApi.getRegAppList as MockFn,
    ],
    refreshOnOk: true,
  },
  {
    name: 'sso-admin POST',
    call: (c) => ssoAdmin(jsonReq(c, '/api/sso-admin', { action: 'GetRoleGridJson' })),
    badCall: (c) => ssoAdmin(jsonReq(c, '/api/sso-admin', { action: 'GetRoleGridJson', la: 1 })),
    upstream: [ssoAdminLib.callSsoAdmin as MockFn],
    refreshOnOk: true,
  },
  {
    name: 'nguoi-dung GET',
    call: (c) => nguoiDung(getReq(c, '/api/nguoi-dung')),
    badCall: (c) => nguoiDung(getReq(c, '/api/nguoi-dung?la=1')),
    upstream: [usersLib.fetchSysUserPage as MockFn],
    refreshOnOk: false,
  },
  {
    name: 'nguoi-dung/[account] GET',
    call: (c) =>
      nguoiDungChiTiet(getReq(c, '/api/nguoi-dung/000000'), {
        params: Promise.resolve({ account: '000000' }),
      }),
    badCall: (c) =>
      nguoiDungChiTiet(getReq(c, '/api/nguoi-dung/000000?la=1'), {
        params: Promise.resolve({ account: '000000' }),
      }),
    upstream: [usersLib.fetchSysUserPage as MockFn],
    refreshOnOk: false,
  },
];

const ALL_UPSTREAM: MockFn[] = [
  ...Object.values(baseApi),
  manageApi.getNoticeUnReadProc,
  ...Object.values(mrqcApi),
  emrContent.getRecordContent,
  ssoAdminLib.callSsoAdmin,
  usersLib.fetchSysUserPage,
].filter((v): v is MockFn => typeof v === 'function');

describe('mrqc-r63-s1 residual guard tổ chức: 6 route + trang chủ fail-closed, không fallback demo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.setSystemTime(Date.UTC(2027, 3, 11, 0, 0, 0));
    for (const fn of ALL_UPSTREAM) fn.mockResolvedValue([] as never);
    (baseApi.getSysUserPage as MockFn).mockResolvedValue({ rows: [], total: 0 } as never);
    (mrqcApi.getBlApplyList as MockFn).mockResolvedValue({ rows: [], records: 0, total: 0 } as never);
    (emrContent.getRecordContent as MockFn).mockResolvedValue({
      html: '<p>Hồ sơ</p>',
      meta: { blmc: 'Bệnh án', zyh: '01000', bllx: 'MB1', ysxm: 'Bác sĩ', blrq: '2027-01-01T08:00:00' },
    } as never);
    (ssoAdminLib.callSsoAdmin as MockFn).mockResolvedValue({ rows: [], total: 0 } as never);
    (usersLib.fetchSysUserPage as MockFn).mockResolvedValue({
      rows: [{ account: '000000' }],
      total: 1,
      departmentFiltered: false,
    } as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function agedSessionId(operator: Record<string, unknown>): string {
    const s = createSession(operator as never);
    vi.setSystemTime(Date.now() + 29 * MINUTE);
    return s.id;
  }

  it('cả hai thiếu: cả 6 handler 401 fail-closed, không gia hạn cookie, không gọi upstream', async () => {
    for (const c of CASES) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: null, organizeId: null });
      const res = await c.call(id);
      expect(res.status, c.name).toBe(401);
      expect(res.headers.get('Set-Cookie'), c.name).toBeNull();
      await expect(res.json(), c.name).resolves.toMatchObject({
        ok: false,
        error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại',
        kind: 'AUTH',
      });
      for (const fn of c.upstream) expect(fn, c.name).not.toHaveBeenCalled();
    }
  });

  it('cả hai trắng/vô hình/bẩn giữa chuỗi: 401 như thiếu hẳn; 401 đứng trước 400 tham số lạ', async () => {
    for (const operator of [
      { ...BASE_OPERATOR, topOrganizeId: '', organizeId: '   ' },
      { ...BASE_OPERATOR, topOrganizeId: '\u200b', organizeId: undefined },
      { ...BASE_OPERATOR, topOrganizeId: 'org\u200btop', organizeId: 'org\u200bcon' },
    ]) {
      for (const c of CASES) {
        vi.clearAllMocks();
        const id = agedSessionId(operator);
        const res = await c.call(id);
        expect(res.status, c.name).toBe(401);
        expect(res.headers.get('Set-Cookie'), c.name).toBeNull();
        for (const fn of c.upstream) expect(fn, c.name).not.toHaveBeenCalled();
      }
    }
    for (const c of CASES) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: null, organizeId: '' });
      const res = await c.badCall(id);
      expect(res.status, `${c.name} tham số lạ`).toBe(401);
      expect(res.headers.get('Set-Cookie'), c.name).toBeNull();
      for (const fn of c.upstream) expect(fn, c.name).not.toHaveBeenCalled();
    }
  });

  it('top trắng/bẩn không chặn organizeId sạch: cả 6 handler 200, toan-van gửi mã cấp dưới đã chuẩn hóa', async () => {
    for (const topOrganizeId of ['   ', '\u200b', 'org\u200btop', null]) {
      for (const c of CASES) {
        vi.clearAllMocks();
        const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId, organizeId: '  org-r63  ' });
        const res = await c.call(id);
        expect(res.status, `${c.name} top=${String(topOrganizeId)}`).toBe(200);
        if (c.refreshOnOk) {
          expect(res.headers.get('Set-Cookie') ?? '', c.name).toContain('Max-Age=1800');
        }
        for (const fn of c.upstream) expect(fn, c.name).toHaveBeenCalled();
      }
      // clearAllMocks của case sau xóa calls — gọi lại riêng để bắt arg tổ chức.
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId, organizeId: '  org-r63  ' });
      await toanVan(getReq(id, '/api/qc/toan-van-ho-so?blid=B1&zyh=01000'));
      expect((emrContent.getRecordContent as MockFn).mock.calls[0][2]).toBe('org-r63');
    }
  });

  it('top thật thắng organizeId và chuẩn hóa hai đầu (hành vi lành tính giữ nguyên)', async () => {
    for (const c of CASES) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: '  org-top-r63  ' });
      const res = await c.call(id);
      expect(res.status, c.name).toBe(200);
    }
    vi.clearAllMocks();
    const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: '  org-top-r63  ' });
    await toanVan(getReq(id, '/api/qc/toan-van-ho-so?blid=B1&zyh=01000'));
    expect((emrContent.getRecordContent as MockFn).mock.calls[0][2]).toBe('org-top-r63');
  });

  it('trang chủ: thiếu tổ chức không gọi chỉ số QC theo tổ chức demo; top bẩn lùi organizeId sạch; top thật thắng', async () => {
    // JSX trang biên dịch classic runtime trong vitest cần React toàn cục.
    (globalThis as { React?: typeof React }).React = React;
    const qcUpstream = [
      mrqcApi.getBlApplyList as MockFn,
      manageApi.getNoticeUnReadProc as MockFn,
      mrqcApi.getSysConfigList as MockFn,
    ];

    hoisted.operator = { ...BASE_OPERATOR, topOrganizeId: null, organizeId: '   ' };
    await DashboardPage({ searchParams: Promise.resolve({}) });
    for (const fn of qcUpstream) expect(fn).not.toHaveBeenCalled();

    vi.clearAllMocks();
    hoisted.operator = { ...BASE_OPERATOR, topOrganizeId: 'org\u200btop', organizeId: '  org-r63  ' };
    await DashboardPage({ searchParams: Promise.resolve({}) });
    expect((mrqcApi.getBlApplyList as MockFn).mock.calls[0][1]).toBe('org-r63');
    expect((manageApi.getNoticeUnReadProc as MockFn).mock.calls[0][0]).toBe('org-r63');
    expect((mrqcApi.getSysConfigList as MockFn).mock.calls[0][1]).toBe('org-r63');

    vi.clearAllMocks();
    hoisted.operator = { ...BASE_OPERATOR, topOrganizeId: '  org-top-r63  ' };
    await DashboardPage({ searchParams: Promise.resolve({}) });
    expect((mrqcApi.getBlApplyList as MockFn).mock.calls[0][1]).toBe('org-top-r63');
    expect((manageApi.getNoticeUnReadProc as MockFn).mock.calls[0][0]).toBe('org-top-r63');
    expect((mrqcApi.getSysConfigList as MockFn).mock.calls[0][1]).toBe('org-top-r63');
  });

  it('nguồn: trang chủ + 6 route không còn DEMO_ORGANIZE_ID, dùng normalizedUserOrganizeId', () => {
    const files = [
      'src/app/page.tsx',
      'src/app/api/qc/clients-data/route.ts',
      'src/app/api/qc/toan-van-ho-so/route.ts',
      'src/app/api/connection-status/route.ts',
      'src/app/api/sso-admin/route.ts',
      'src/app/api/nguoi-dung/route.ts',
      'src/app/api/nguoi-dung/[account]/route.ts',
    ];
    for (const f of files) {
      const src = readFileSync(join(process.cwd(), f), 'utf8');
      expect(src, f).not.toContain('DEMO_ORGANIZE_ID');
      expect(src, f).toContain('normalizedUserOrganizeId(operator)');
    }
  });
});
