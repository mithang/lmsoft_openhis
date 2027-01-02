import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { usersError, usersOk, usersUnauthorized } from '@/lib/users';

/**
 * Vòng 76 S1 (residual vòng 29/74/75): response nghiệp vụ sau
 * guard qua withSessionRefresh (vòng 29), mọi response
 * /api/auth/** (vòng 74) và response trang/API qua middleware
 * (vòng 75) đã no-store, nhưng ba helper response dùng chung
 * trong lib/users.ts — nơi duy nhất dựng response danh sách
 * người dùng — chưa tự chốt:
 * - usersOk/usersError không truyền req (req tùy chọn từ vòng
 *   5) trả dữ liệu người dùng/lỗi upstream sau guard mà không
 *   có Cache-Control;
 * - nhánh 401 của usersError trả thẳng kể cả khi có req, và
 *   usersUnauthorized không có Cache-Control.
 * Các response này chỉ trông vào middleware vòng 75 (cookie
 * phiên còn đó) — helper tự nó không fail-closed nên caller
 * quên req, route đổi matcher, hay response dựng ngoài đường
 * middleware đều để cache trình duyệt/trung gian trên máy trạm
 * dùng chung giữ danh sách người dùng/kết quả xác thực của
 * người trước sau đăng xuất/đổi tài khoản. Nay cả ba helper
 * luôn withNoStore; gia hạn cookie giữ nguyên hợp đồng vòng
 * 5: có req + qua throttle mới Set-Cookie, 401 không bao giờ
 * gia hạn, không req không Set-Cookie.
 */
const OPERATOR = {
  userId: 'u-r76s1',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-r76',
};
const MINUTE = 60_000;

function bizReq(presented: string): NextRequest {
  return new NextRequest('http://127.0.0.1:3020/api/nguoi-dung', {
    headers: { cookie: `${SESSION_COOKIE}=${presented}` },
  });
}

describe('mrqc r76 s1 — helper response người dùng trong lib luôn no-store', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function setup(): number {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    const t0 = Date.UTC(2027, 3, 20, 0, 0, 0);
    vi.setSystemTime(t0);
    return t0;
  }

  it('usersOk không req: no-store, vẫn không Set-Cookie như hợp đồng vòng 5', async () => {
    setup();
    const res = usersOk([], 0);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
    await expect(res.json()).resolves.toMatchObject({ ok: true, total: 0 });
  });

  it('usersError 502 không req: no-store, không Set-Cookie', async () => {
    setup();
    const res = usersError(new Error('hỏng'), 'danh sách người dùng');
    expect(res.status).toBe(502);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
    await expect(res.json()).resolves.toMatchObject({ ok: false, kind: 'UPSTREAM' });
  });

  it('usersError nhánh 401 có req và usersUnauthorized: no-store, không gia hạn cookie', () => {
    const t0 = setup();
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);

    const auth = usersError(
      new ApiError('hết phiên', { code: 'NO_ORGANIZE', status: 401 }),
      'danh sách người dùng',
      bizReq(s.id),
    );
    expect(auth.status).toBe(401);
    expect(auth.headers.get('cache-control')).toBe('no-store');
    expect(auth.headers.get('set-cookie')).toBeNull();

    const unauth = usersUnauthorized();
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get('cache-control')).toBe('no-store');
    expect(unauth.headers.get('set-cookie')).toBeNull();
  });

  it('usersOk/usersError có req qua throttle: no-store và vẫn gia hạn cookie phiên', () => {
    const t0 = setup();
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);

    const ok = usersOk([], 0, undefined, bizReq(s.id));
    expect(ok.status).toBe(200);
    expect(ok.headers.get('cache-control')).toBe('no-store');
    expect(ok.headers.get('set-cookie') ?? '').toContain(`${SESSION_COOKIE}=${s.id}`);
    expect(ok.headers.get('set-cookie') ?? '').toContain('Max-Age=1800');

    vi.setSystemTime(t0 + 29 * MINUTE + 61_000);
    const upstream = usersError(new Error('hỏng'), 'danh sách người dùng', bizReq(s.id));
    expect(upstream.status).toBe(502);
    expect(upstream.headers.get('cache-control')).toBe('no-store');
    expect(upstream.headers.get('set-cookie') ?? '').toContain('Max-Age=1800');
  });
});
