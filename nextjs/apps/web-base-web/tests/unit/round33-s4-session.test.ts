import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as connectionStatusGet } from '@/app/api/connection-status/route';
import { GET as menuGet } from '@/app/api/menu/route';
import { GET as userDetailGet } from '@/app/api/nguoi-dung/[account]/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { catalogError, catalogOk, catalogUnauthorized } from '@/lib/catalog';
import { createSession, destroySession, sessionCookieValue } from '@/lib/session';
import { usersError, usersOk, usersUnauthorized } from '@/lib/users';

/**
 * Vòng 33 slice S4 web-base-web, nền V2.2 da3790666 — residual
 * vòng 32 S5: response của các route dữ liệu riêng lẻ chưa qua
 * withSessionRefresh nên không có Cache-Control no-store (và
 * cookie phiên không trượt theo hoạt động ở menu/connection-status).
 * Cache trung gian/trình duyệt có thể giữ dữ liệu đã xác thực
 * (menu theo vai trò, danh sách người dùng/danh mục) và phát lại
 * sau đăng xuất/đổi tài khoản trên máy dùng chung.
 *
 * Phạm vi sửa: builder dùng chung catalog/users (17 route danh
 * mục/cơ sở/ứng dụng/người dùng) gắn no-store tường minh mọi
 * nhánh; /api/menu + /api/connection-status bọc withSessionRefresh
 * cho nhánh sau guard và no-store tường minh cho 401 guard.
 * Upstream giả lập hoàn toàn, không đăng nhập/ghi thật.
 */

const mockBaseapi = vi.hoisted(() => ({
  getMenuList: vi.fn(),
  getOrgList: vi.fn(),
  getDepartList: vi.fn(),
  getSysUserPage: vi.fn(),
  getRegAppList: vi.fn(),
}));
const mockFetchSysUserPage = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/users', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/users')>();
  return { ...mod, fetchSysUserPage: mockFetchSysUserPage };
});

vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return { ...mod, ...mockBaseapi };
});

const operator = {
  userId: 'user-r33-s4',
  userCode: 'NV33S4',
  userName: 'Người kiểm vòng 33 S4',
  organizeId: 'org-r33-s4',
  topOrganizeId: 'top-org-r33-s4',
};

let sessionId: string | null = null;

function req(path: string, cookie: string | null) {
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

function liveCookie(): string {
  const created = createSession(operator);
  sessionId = created.id;
  return `${SESSION_COOKIE}=${sessionCookieValue(created.id)}`;
}

beforeEach(() => {
  for (const fn of Object.values(mockBaseapi)) fn.mockReset();
  mockBaseapi.getMenuList.mockResolvedValue([{ id: 'm1' }]);
  mockBaseapi.getOrgList.mockResolvedValue([]);
  mockBaseapi.getDepartList.mockResolvedValue([]);
  mockBaseapi.getSysUserPage.mockResolvedValue({ rows: [] });
  mockBaseapi.getRegAppList.mockResolvedValue([]);
  mockFetchSysUserPage.mockReset();
  mockFetchSysUserPage.mockResolvedValue({
    rows: [{ account: 'NV33S4', userName: 'Người kiểm' }],
    total: 1,
    departmentFiltered: false,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  if (sessionId) destroySession(sessionId);
  sessionId = null;
});

describe('vòng 33 S4 — builder catalog/users luôn no-store', () => {
  it('catalog: ok/401/502 đều no-store', () => {
    expect(catalogOk([], 'GetsysDepartList').headers.get('cache-control')).toBe('no-store');
    expect(catalogUnauthorized().headers.get('cache-control')).toBe('no-store');
    expect(catalogError(new Error('upstream'), 'danh sách khoa').headers.get('cache-control')).toBe(
      'no-store',
    );
  });

  it('users: ok/401/502 đều no-store (dữ liệu người dùng không vào cache)', () => {
    expect(usersOk([], 0).headers.get('cache-control')).toBe('no-store');
    expect(usersUnauthorized().headers.get('cache-control')).toBe('no-store');
    expect(usersError(new Error('upstream'), 'danh sách người dùng').headers.get('cache-control')).toBe(
      'no-store',
    );
  });
});

describe('vòng 33 S4 — /api/menu qua withSessionRefresh', () => {
  it('không phiên: 401 + no-store, không gọi upstream', async () => {
    const res = await menuGet(req('/api/menu', null));
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(mockBaseapi.getMenuList).not.toHaveBeenCalled();
  });

  it('phiên sống: 200 + no-store ngay cả trong throttle cookie', async () => {
    const res = await menuGet(req('/api/menu', liveCookie()));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('qua throttle 60 giây: phát lại Set-Cookie trượt + no-store', async () => {
    const cookie = liveCookie();
    const realNow = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 61_000);
    const res = await menuGet(req('/api/menu', cookie));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie') ?? '').toContain(`${SESSION_COOKIE}=`);
  });

  it('upstream lỗi: 502 vẫn no-store', async () => {
    mockBaseapi.getMenuList.mockRejectedValue(new Error('upstream down'));
    const res = await menuGet(req('/api/menu', liveCookie()));
    expect(res.status).toBe(502);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('vòng 33 S4 — /api/connection-status qua withSessionRefresh', () => {
  it('không phiên: 401 + no-store', async () => {
    const res = await connectionStatusGet(req('/api/connection-status', null));
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('phiên sống: 200 + no-store', async () => {
    const res = await connectionStatusGet(req('/api/connection-status', liveCookie()));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('vòng 33 S4 — /api/nguoi-dung/[account] response inline', () => {
  it('thành công: 200 + no-store qua withSessionRefresh', async () => {
    const res = await userDetailGet(req('/api/nguoi-dung/NV33S4', liveCookie()), {
      params: Promise.resolve({ account: 'NV33S4' }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('thiếu mã tài khoản: 400 + no-store; không khớp: 404 + no-store', async () => {
    const cookie = liveCookie();
    const bad = await userDetailGet(req('/api/nguoi-dung/%20', cookie), {
      params: Promise.resolve({ account: ' ' }),
    });
    expect(bad.status).toBe(400);
    expect(bad.headers.get('cache-control')).toBe('no-store');
    const missing = await userDetailGet(req('/api/nguoi-dung/KHONG-CO', cookie), {
      params: Promise.resolve({ account: 'KHONG-CO' }),
    });
    expect(missing.status).toBe(404);
    expect(missing.headers.get('cache-control')).toBe('no-store');
  });
});
