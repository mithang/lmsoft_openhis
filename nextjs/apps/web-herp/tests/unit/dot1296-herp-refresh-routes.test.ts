import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@his-next/api-client';
import { createSession, destroySession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { GET as connectionStatusGet } from '@/app/api/connection-status/route';
import { GET as drugFormulationsGet } from '@/app/api/drug-formulations/route';
import { GET as drugUsageGet } from '@/app/api/drug-usage/route';
import { GET as orgsGet } from '@/app/api/orgs/route';
import { GET as heThongGet, POST as heThongPost } from '@/app/api/he-thong/route';
import { GET as stockGet } from '@/app/api/herp/stock/route';
import { POST as uploadPost } from '@/app/api/herp/upload/route';
import { GET as nguoiDungGet } from '@/app/api/nguoi-dung/route';
import { GET as nguoiDungDetailGet } from '@/app/api/nguoi-dung/[account]/route';

/**
 * dot-1296 (carry dot-1282/W81): wiring refreshSessionCookieHeader qua
 * withSessionRefresh (session.ts) cho 9 route Herp ngoài dispatch
 * /api/herp — các route này slide expiry phía server qua
 * getSession/herpContextFromSession/getUsersOperator nhưng trước đây
 * response không gắn Set-Cookie refresh. Khóa đúng mẫu dot-1282: mọi
 * response SAU guard (200/400/404/502) gắn refresh cùng id, Max-Age
 * ~1800; 401 của guard (và 401 upstream-auth của nguoi-dung) trả trần,
 * không Set-Cookie, không mint/hồi sinh. Kèm cleanup upload: hằng số
 * cục bộ 6MB -> import @/lib/upload (5MB một nguồn sự thật, dot-533).
 * Upstream mock toàn bộ — không gọi external/DB; session thật qua
 * createSession.
 */

const mocks = vi.hoisted(() => ({
  getDepartList: vi.fn(),
  getMenuList: vi.fn(),
  getOrgList: vi.fn(),
  getSysUserPage: vi.fn(),
  getRegAppList: vi.fn(),
  getDrugFormulationUsageList: vi.fn(),
  getMediUsageList: vi.fn(),
  fetchOrgsData: vi.fn(),
  callHerp: vi.fn(),
  getHerpSysConfigList: vi.fn(),
  getHerpSysLogGrid: vi.fn(),
  getHerpSysRoleGrid: vi.fn(),
  sanitizeHerpSysLogGrid: vi.fn(),
  submitHerpSysConfig: vi.fn(),
  uploadHerpFile: vi.fn(),
  fetchSysUserPage: vi.fn(),
}));

vi.mock('@/lib/baseapi', () => ({
  baseApi: vi.fn(),
  getDepartList: mocks.getDepartList,
  getMenuList: mocks.getMenuList,
  getOrgList: mocks.getOrgList,
  getSysUserPage: mocks.getSysUserPage,
  getRegAppList: mocks.getRegAppList,
  getDrugFormulationUsageList: mocks.getDrugFormulationUsageList,
  getMediUsageList: mocks.getMediUsageList,
}));
vi.mock('@/lib/orgs', () => ({ fetchOrgsData: mocks.fetchOrgsData }));
vi.mock('@/lib/herp-api', () => ({
  callHerp: mocks.callHerp,
  getHerpSysConfigList: mocks.getHerpSysConfigList,
  getHerpSysLogGrid: mocks.getHerpSysLogGrid,
  getHerpSysRoleGrid: mocks.getHerpSysRoleGrid,
  sanitizeHerpSysLogGrid: mocks.sanitizeHerpSysLogGrid,
  submitHerpSysConfig: mocks.submitHerpSysConfig,
  uploadHerpFile: mocks.uploadHerpFile,
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    rygh: op.userCode ?? '',
    userName: op.userName ?? '',
    deptCode: '',
    deptName: '',
    staffId: '',
    warehouseId: '',
  }),
}));
vi.mock('@/lib/users', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/users')>();
  return { ...mod, fetchSysUserPage: mocks.fetchSysUserPage };
});

const operator = {
  userId: 'user-dot1296',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-session',
};

const liveIds: string[] = [];

function authed(path: string, init?: RequestInit): { req: NextRequest; id: string } {
  const { id } = createSession(operator);
  liveIds.push(id);
  const req = new NextRequest(`http://127.0.0.1:3536${path}`, {
    ...init,
    // RequestInit.signal cho phép null, NextRequest chỉ nhận AbortSignal|undefined.
    signal: init?.signal ?? undefined,
    headers: { ...(init?.headers as Record<string, string> | undefined), cookie: `${SESSION_COOKIE}=${id}` },
  });
  return { req, id };
}

function anon(path: string, init?: RequestInit): NextRequest {
  return new NextRequest(`http://127.0.0.1:3536${path}`, {
    ...init,
    // RequestInit.signal cho phép null, NextRequest chỉ nhận AbortSignal|undefined.
    signal: init?.signal ?? undefined,
    headers: {
      ...(init?.headers as Record<string, string> | undefined),
      cookie: `${SESSION_COOKIE}=id-la-khong-ton-tai`,
    },
  });
}

function expectRefreshCookie(res: { headers: Headers }, id: string): void {
  const setCookie = res.headers.get('set-cookie');
  expect(setCookie).toContain(`${SESSION_COOKIE}=${id};`);
  expect(setCookie).toContain('HttpOnly; SameSite=Lax; Path=/');
  const maxAge = Number(/Max-Age=(\d+)/.exec(setCookie ?? '')?.[1]);
  expect(maxAge).toBeGreaterThan(1700);
  expect(maxAge).toBeLessThanOrEqual(1800);
}

function expectNoCookie(res: { headers: Headers }): void {
  expect(res.headers.get('set-cookie')).toBeNull();
}

beforeEach(() => {
  for (const m of Object.values(mocks)) m.mockReset();
  mocks.getDepartList.mockResolvedValue([]);
  mocks.getMenuList.mockResolvedValue([]);
  mocks.getOrgList.mockResolvedValue([]);
  mocks.getSysUserPage.mockResolvedValue([]);
  mocks.getRegAppList.mockResolvedValue([]);
  mocks.getDrugFormulationUsageList.mockResolvedValue([{ formulation: 'Viên nén' }]);
  mocks.getMediUsageList.mockResolvedValue([{ yfmc: 'Uống', yfCode: 'U', py: 'uong' }]);
  mocks.fetchOrgsData.mockResolvedValue({ currentOrganizeId: 'org-session', orgs: [] });
  mocks.callHerp.mockResolvedValue({ rows: [], total: 0 });
  mocks.getHerpSysConfigList.mockResolvedValue([]);
  mocks.getHerpSysLogGrid.mockResolvedValue({ rows: [], total: 0 });
  mocks.getHerpSysRoleGrid.mockResolvedValue({ rows: [], total: 0 });
  mocks.sanitizeHerpSysLogGrid.mockImplementation((x: unknown) => x);
  mocks.submitHerpSysConfig.mockResolvedValue({ ok: true });
  mocks.uploadHerpFile.mockResolvedValue({ fileUrl: '/upload/a.png' });
  mocks.fetchSysUserPage.mockResolvedValue({
    rows: [{ account: '000000' }],
    total: 1,
    departmentFiltered: false,
  });
});

afterEach(() => {
  while (liveIds.length) destroySession(liveIds.pop());
});

describe('dot1296 connection-status / drug-* / orgs refresh sau guard', () => {
  it('connection-status 200 + refresh; cookie lạ -> 401 không Set-Cookie, không probe', async () => {
    const { req, id } = authed('/api/connection-status');
    const res = await connectionStatusGet(req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, id);

    const anonRes = await connectionStatusGet(anon('/api/connection-status'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });

  it('drug-formulations 200 + refresh, upstream lỗi 502 vẫn refresh, anon 401 trần', async () => {
    const ok = authed('/api/drug-formulations');
    const res = await drugFormulationsGet(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    mocks.getDrugFormulationUsageList.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/drug-formulations');
    const badRes = await drugFormulationsGet(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await drugFormulationsGet(anon('/api/drug-formulations'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });

  it('drug-usage 200 + refresh, upstream lỗi 502 vẫn refresh, anon 401 trần', async () => {
    const ok = authed('/api/drug-usage');
    const res = await drugUsageGet(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    mocks.getMediUsageList.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/drug-usage');
    const badRes = await drugUsageGet(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await drugUsageGet(anon('/api/drug-usage'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });

  it('orgs 200 + refresh, upstream lỗi 502 vẫn refresh, anon 401 trần', async () => {
    const ok = authed('/api/orgs');
    const res = await orgsGet(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    mocks.fetchOrgsData.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/orgs');
    const badRes = await orgsGet(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await orgsGet(anon('/api/orgs'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });
});

describe('dot1296 he-thong GET+POST / herp/stock refresh sau guard', () => {
  it('he-thong GET config 200, action lạ 400, upstream 502 — đều refresh; anon 401 trần', async () => {
    const ok = authed('/api/he-thong?action=config');
    const res = await heThongGet(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    const invalid = authed('/api/he-thong?action=khong-co');
    const invalidRes = await heThongGet(invalid.req);
    expect(invalidRes.status).toBe(400);
    expectRefreshCookie(invalidRes, invalid.id);

    mocks.getHerpSysConfigList.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/he-thong?action=config');
    const badRes = await heThongGet(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await heThongGet(anon('/api/he-thong?action=config'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });

  it('he-thong POST 200, body thiếu 400, upstream 502 — đều refresh; anon 401 trần', async () => {
    const post = (body: unknown) => ({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    const ok = authed('/api/he-thong', post({ code: 'x', value: 'y' }));
    const res = await heThongPost(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    const invalid = authed('/api/he-thong', post({ code: '' }));
    const invalidRes = await heThongPost(invalid.req);
    expect(invalidRes.status).toBe(400);
    expectRefreshCookie(invalidRes, invalid.id);

    mocks.submitHerpSysConfig.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/he-thong', post({ code: 'x', value: 'y' }));
    const badRes = await heThongPost(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await heThongPost(anon('/api/he-thong', post({ code: 'x', value: 'y' })));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });

  it('herp/stock 200 + refresh, upstream 502 vẫn refresh, anon 401 trần', async () => {
    const ok = authed('/api/herp/stock?kf=K01');
    const res = await stockGet(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    mocks.callHerp.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/herp/stock?kf=K01');
    const badRes = await stockGet(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await stockGet(anon('/api/herp/stock?kf=K01'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });
});

describe('dot1296 herp/upload refresh sau guard + giới hạn 5MB từ @/lib/upload', () => {
  function uploadReq(id: string, kind: string, size: number): NextRequest {
    const form = new FormData();
    form.set('kind', kind);
    form.set('file', new File([new Uint8Array(size)], 'a.png', { type: 'image/png' }));
    return {
      cookies: { get: () => ({ value: id }) },
      formData: async () => form,
    } as unknown as NextRequest;
  }

  it('upload hợp lệ 200 + refresh', async () => {
    const { id } = createSession(operator);
    liveIds.push(id);
    const res = await uploadPost(uploadReq(id, 'licence', 1024));
    expect(res.status).toBe(200);
    expectRefreshCookie(res, id);
    expect(mocks.uploadHerpFile).toHaveBeenCalledTimes(1);
  });

  it('kind lạ 400 + refresh, không gọi upload', async () => {
    const { id } = createSession(operator);
    liveIds.push(id);
    const res = await uploadPost(uploadReq(id, 'avatar', 1024));
    expect(res.status).toBe(400);
    expectRefreshCookie(res, id);
    expect(mocks.uploadHerpFile).not.toHaveBeenCalled();
  });

  it('file 5MiB+1 -> 400 message 5MB + refresh, không gọi upload (trước đây lọt route 6MB)', async () => {
    const { id } = createSession(operator);
    liveIds.push(id);
    const res = await uploadPost(uploadReq(id, 'product', 5 * 1024 * 1024 + 1));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error: 'Tập tin vượt quá kích thước tối đa 5MB',
    });
    expectRefreshCookie(res, id);
    expect(mocks.uploadHerpFile).not.toHaveBeenCalled();
  });

  it('upstream lỗi 502 vẫn refresh; cookie lạ -> 401 không Set-Cookie, không gọi upload', async () => {
    mocks.uploadHerpFile.mockRejectedValue(new Error('upstream down'));
    const { id } = createSession(operator);
    liveIds.push(id);
    const res = await uploadPost(uploadReq(id, 'licence', 1024));
    expect(res.status).toBe(502);
    expectRefreshCookie(res, id);

    const anonRes = await uploadPost(uploadReq('id-la-khong-ton-tai', 'licence', 1024));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });
});

describe('dot1296 nguoi-dung + nguoi-dung/[account] refresh sau guard', () => {
  it('list 200 + refresh, query hỏng 400 + refresh, upstream 502 + refresh, anon 401 trần', async () => {
    const ok = authed('/api/nguoi-dung');
    const res = await nguoiDungGet(ok.req);
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    const invalid = authed('/api/nguoi-dung?offset=-1');
    const invalidRes = await nguoiDungGet(invalid.req);
    expect(invalidRes.status).toBe(400);
    expectRefreshCookie(invalidRes, invalid.id);

    mocks.fetchSysUserPage.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/nguoi-dung');
    const badRes = await nguoiDungGet(bad.req);
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await nguoiDungGet(anon('/api/nguoi-dung'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });

  it('list upstream-auth 401 giữ trần không Set-Cookie (không refresh trên 401)', async () => {
    mocks.fetchSysUserPage.mockRejectedValue(
      new ApiError('HTTP 401', { code: 'HTTP_401', status: 401 }),
    );
    const { req } = authed('/api/nguoi-dung');
    const res = await nguoiDungGet(req);
    expect(res.status).toBe(401);
    expectNoCookie(res);
  });

  it('detail 200 + refresh, không khớp 404 + refresh, upstream 502 + refresh, anon 401 trần', async () => {
    const params = (account: string) => ({ params: Promise.resolve({ account }) });

    const ok = authed('/api/nguoi-dung/000000');
    const res = await nguoiDungDetailGet(ok.req, params('000000'));
    expect(res.status).toBe(200);
    expectRefreshCookie(res, ok.id);

    const missing = authed('/api/nguoi-dung/KHONG_TON_TAI');
    const missingRes = await nguoiDungDetailGet(missing.req, params('KHONG_TON_TAI'));
    expect(missingRes.status).toBe(404);
    expectRefreshCookie(missingRes, missing.id);

    mocks.fetchSysUserPage.mockRejectedValue(new Error('upstream down'));
    const bad = authed('/api/nguoi-dung/000000');
    const badRes = await nguoiDungDetailGet(bad.req, params('000000'));
    expect(badRes.status).toBe(502);
    expectRefreshCookie(badRes, bad.id);

    const anonRes = await nguoiDungDetailGet(anon('/api/nguoi-dung/000000'), params('000000'));
    expect(anonRes.status).toBe(401);
    expectNoCookie(anonRes);
  });
});

describe('dot1296 helper + source-lock', () => {
  it('withSessionRefresh: id lạ/đã destroy -> giữ nguyên response, không Set-Cookie', () => {
    const bogus = withSessionRefresh(
      { cookies: { get: () => ({ value: 'id-la' }) } },
      NextResponse.json({ ok: true }),
    );
    expectNoCookie(bogus);

    const { id } = createSession(operator);
    destroySession(id);
    const destroyed = withSessionRefresh(
      { cookies: { get: () => ({ value: id }) } },
      NextResponse.json({ ok: true }),
    );
    expectNoCookie(destroyed);

    const noCookies = withSessionRefresh({}, NextResponse.json({ ok: true }));
    expectNoCookie(noCookies);
  });

  it('9 route đều bọc withSessionRefresh sau guard; upload dùng @/lib/upload, không còn 6MB cục bộ', () => {
    const routes: Array<[string, string]> = [
      ['src/app/api/connection-status/route.ts', '{ status: 401 }'],
      ['src/app/api/drug-formulations/route.ts', '{ status: 401 }'],
      ['src/app/api/drug-usage/route.ts', '{ status: 401 }'],
      ['src/app/api/orgs/route.ts', '{ status: 401 }'],
      ['src/app/api/he-thong/route.ts', '{ status: 401 }'],
      ['src/app/api/herp/stock/route.ts', '{ status: 401 }'],
      ['src/app/api/herp/upload/route.ts', '{ status: 401 }'],
      ['src/app/api/nguoi-dung/route.ts', 'usersUnauthorized()'],
      ['src/app/api/nguoi-dung/[account]/route.ts', 'usersUnauthorized()'],
    ];
    for (const [rel, guardMarker] of routes) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8');
      const guardAt = src.indexOf(guardMarker);
      const refreshAt = src.indexOf('withSessionRefresh(');
      expect(guardAt, rel).toBeGreaterThan(-1);
      expect(refreshAt, rel).toBeGreaterThan(guardAt);
    }

    const upload = readFileSync(
      join(process.cwd(), 'src/app/api/herp/upload/route.ts'),
      'utf8',
    );
    expect(upload).toContain("from '@/lib/upload'");
    expect(upload).toContain('isHerpUploadTooLarge(file.size)');
    expect(upload).not.toMatch(/6\s*\*\s*1024/);
    expect(upload).not.toContain('const MAX_BYTES');

    const session = readFileSync(join(process.cwd(), 'src/lib/session.ts'), 'utf8');
    expect(session).toContain('export function withSessionRefresh');
  });
});
