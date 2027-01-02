import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 74 S1 (residual vòng 29): response nghiệp vụ sau guard đã
 * luôn Cache-Control: no-store (vòng 29), nhưng chính các response
 * xác thực của cổng này thì chưa — đăng nhập thành công mang
 * Set-Cookie phiên + danh tính người dùng, sso-adopt trả 302 kèm
 * Set-Cookie mint/gia hạn phiên, đăng xuất mang Set-Cookie xóa
 * phiên/SSO, còn nhánh 401 của session/switch-org trả trạng thái
 * xác thực, tất cả đều không có Cache-Control. Cache trình duyệt/
 * trung gian trên máy trạm dùng chung của bệnh viện được phép giữ
 * và phát lại các response này (id phiên vừa mint, kết quả xác
 * thực của người trước) sau đăng xuất/đổi tài khoản. web-base-web
 * và web-base-hosp đã chốt no-store cho mọi response auth từ vòng
 * 27 S5; web-mrqc còn thiếu đúng họ này. Nay mọi response của
 * /api/auth/** đều no-store, kể cả nhánh lỗi/guard 400/401/415 —
 * không đổi trạng thái, thân phản hồi hay Set-Cookie hiện có.
 * Mock CheckPwd, không gọi upstream/Redis thật (không cookie SSO
 * nên adopt/logout không chạm Redis).
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
  OrgSwitchRejectedError: class OrgSwitchRejectedError extends Error {},
  switchOrgOperator: vi.fn(),
}));

import { checkPwd } from '@/lib/baseapi';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as sessionGET } from '@/app/api/auth/session/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';
import { POST as switchOrgPOST } from '@/app/api/auth/switch-org/route';

const ORIGIN = 'http://127.0.0.1:3020';

function expectNoStore(res: Response) {
  expect(res.headers.get('cache-control')).toBe('no-store');
}

describe('mrqc r74 s1 — mọi response /api/auth/** đều no-store', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('đăng nhập thành công: 200 + Set-Cookie phiên vẫn nguyên, kèm no-store', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r74',
      account: 'acc-r74',
      topOrganizeId: 'org-r74',
    } as never);
    const res = await loginPOST(
      new NextRequest(`${ORIGIN}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'acc-r74', password: 'mat-khau' }),
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=`);
    expectNoStore(res);
  });

  it('đăng nhập sai và request sai dạng cũng no-store, không mint cookie', async () => {
    vi.mocked(checkPwd).mockResolvedValue(null as never);
    const wrong = await loginPOST(
      new NextRequest(`${ORIGIN}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'acc-r74', password: 'sai' }),
      }),
    );
    expect(wrong.status).toBe(401);
    expect(wrong.headers.get('set-cookie')).toBeNull();
    expectNoStore(wrong);

    const badQuery = await loginPOST(
      new NextRequest(`${ORIGIN}/api/auth/login?organizeId=org-la`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'acc-r74', password: 'mat-khau' }),
      }),
    );
    expect(badQuery.status).toBe(400);
    expectNoStore(badQuery);
  });

  it('sso-adopt: 302 về đăng nhập và 302 giữ phiên đều no-store', async () => {
    const toLogin = await ssoAdoptGET(
      new NextRequest(`${ORIGIN}/api/auth/sso-adopt?next=/`, { method: 'GET' }),
    );
    expect(toLogin.status).toBe(302);
    expect(toLogin.headers.get('location')).toContain('/login?next=');
    expectNoStore(toLogin);

    const session = createSession({
      userId: 'u-r74-adopt',
      userCode: 'acc-r74-adopt',
      topOrganizeId: 'org-r74',
    });
    const keep = await ssoAdoptGET(
      new NextRequest(`${ORIGIN}/api/auth/sso-adopt?next=/`, {
        method: 'GET',
        headers: { cookie: `${SESSION_COOKIE}=${session.id}` },
      }),
    );
    expect(keep.status).toBe(302);
    expect(keep.headers.get('location')).toBe('/');
    expectNoStore(keep);
  });

  it('đăng xuất: response xóa cookie phiên/SSO kèm no-store', async () => {
    const session = createSession({
      userId: 'u-r74-logout',
      userCode: 'acc-r74-logout',
      topOrganizeId: 'org-r74',
    });
    const res = await logoutPOST(
      new NextRequest(`${ORIGIN}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: `${SESSION_COOKIE}=${session.id}`,
        },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=;`);
    expectNoStore(res);
  });

  it('session/switch-org chưa xác thực: 401 kèm no-store', async () => {
    const sessionRes = await sessionGET(
      new NextRequest(`${ORIGIN}/api/auth/session`, { method: 'GET' }),
    );
    expect(sessionRes.status).toBe(401);
    expectNoStore(sessionRes);

    const switchRes = await switchOrgPOST(
      new NextRequest(`${ORIGIN}/api/auth/switch-org`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dstnOrgId: 'org-r74' }),
      }),
    );
    expect(switchRes.status).toBe(401);
    expectNoStore(switchRes);
  });
});
