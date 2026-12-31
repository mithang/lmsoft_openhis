import { NextRequest, NextResponse } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { requireApiOperator } from '@/lib/require-operator';
import {
  createSession,
  getSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import { usersError, usersOk, usersUnauthorized } from '@/lib/users';

/**
 * Vòng 5 S1 (session): residual vòng 4 — refresh cookie trượt mới
 * nối vào route auth (session/sso-adopt), còn đường nghiệp vụ chỉ
 * gọi getSession (trượt phía máy chủ) mà không phát lại Set-Cookie,
 * nên người dùng thao tác nghiệp vụ liên tục vẫn bị trình duyệt
 * xóa cookie ở phút 30 từ lúc mint. requireOperator ở RSC không
 * Set-Cookie khi render được (giới hạn Next), nên chốt trong lib:
 * - requireApiOperator(req): guard một lần cho route nghiệp vụ —
 *   phiên sống mới có withRefresh(res) gắn Set-Cookie gia hạn
 *   (throttle 60 giây, trần tuyệt đối 12 giờ, secret production
 *   yếu fail-closed như vòng 1-4); phiên chết/giả/vắng trả null để
 *   caller trả 401 KHÔNG kèm gia hạn.
 * - users.ts (đường nghiệp vụ qua lib, /api/nguoi-dung): usersOk /
 *   usersError nhận req tùy chọn để gắn gia hạn vào response sau
 *   guard; nhánh 401 của usersError và usersUnauthorized không bao
 *   giờ gia hạn. Không truyền req thì giữ nguyên hành vi cũ.
 * Route nghiệp vụ trong src/app bọc withRefresh / truyền req là
 * việc của slice route (ngoài phạm vi lib vòng này).
 */
const OPERATOR = { userId: 'u-r5s1', userCode: '000000', userName: 'Quản trị', topOrganizeId: 'org' };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const base = (day: number) => Date.UTC(2027, 3, 1 + day, 0, 0, 0);

function cookieValue(header: string): string {
  return header.split(';')[0].split('=').slice(1).join('=');
}

function bizReq(presented?: string): NextRequest {
  return new NextRequest('http://127.0.0.1:3020/api/qc/patients', {
    headers: presented ? { cookie: `${SESSION_COOKIE}=${presented}` } : {},
  });
}

describe('mrqc-r5-s1 refresh cookie cho đường nghiệp vụ qua lib', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function setup(day: number): number {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const t0 = base(day);
    vi.setSystemTime(t0);
    return t0;
  }

  it('guard nghiệp vụ qua throttle: withRefresh gắn Set-Cookie Max-Age 1800 cùng phiên', () => {
    const t0 = setup(1);
    const s = createSession(OPERATOR);
    const minted = sessionCookieHeader(s.id, s.expiresAt);

    vi.setSystemTime(t0 + 30_000);
    const early = requireApiOperator(bizReq(cookieValue(minted)));
    expect(early?.operator.userCode).toBe('000000');
    const earlyRes = early!.withRefresh(NextResponse.json({ ok: true }));
    expect(earlyRes.headers.get('Set-Cookie')).toBeNull();

    vi.setSystemTime(t0 + 29 * MINUTE);
    const guard = requireApiOperator(bizReq(cookieValue(minted)));
    expect(guard?.operator.userCode).toBe('000000');
    const res = guard!.withRefresh(NextResponse.json({ ok: true }));
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(cookieValue(setCookie)).toBe(cookieValue(minted));
    expect(setCookie).toContain('Max-Age=1800');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
  });

  it('guard nghiệp vụ: vắng cookie / cookie giả / hết hạn idle đều null, không hồi sinh', () => {
    const t0 = setup(2);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);
    expect(requireApiOperator(bizReq())).toBeNull();
    expect(requireApiOperator(bizReq('khong-ton-tai'))).toBeNull();
    expect(requireApiOperator(bizReq(`${s.id}.${'A'.repeat(43)}`))).toBeNull();

    vi.setSystemTime(t0 + 31 * MINUTE);
    expect(requireApiOperator(bizReq(s.id))).toBeNull();
    expect(getSession(s.id)).toBeNull();
  });

  it('production secret yếu: guard nghiệp vụ null, không gia hạn cookie trần', () => {
    const t0 = setup(3);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    expect(requireApiOperator(bizReq(s.id))).toBeNull();
  });

  it('gần trần tuyệt đối 12 giờ: Max-Age qua guard kẹp theo thời gian còn lại, qua trần null', () => {
    const t0 = setup(4);
    const s = createSession(OPERATOR);
    for (let elapsed = 29 * MINUTE; elapsed < 12 * HOUR - 10 * MINUTE; elapsed += 29 * MINUTE) {
      vi.setSystemTime(t0 + elapsed);
      expect(requireApiOperator(bizReq(s.id))?.operator.userCode).toBe('000000');
    }
    vi.setSystemTime(t0 + 12 * HOUR - 10 * MINUTE);
    const guard = requireApiOperator(bizReq(s.id));
    const res = guard!.withRefresh(NextResponse.json({ ok: true }));
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=600');

    vi.setSystemTime(t0 + 12 * HOUR);
    expect(requireApiOperator(bizReq(s.id))).toBeNull();
  });

  it('usersOk/usersError có req qua throttle: gắn gia hạn; không req giữ nguyên không Set-Cookie', async () => {
    const t0 = setup(5);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);
    const req = bizReq(s.id);

    const ok = usersOk([], 0, undefined, req);
    expect(ok.status).toBe(200);
    expect(ok.headers.get('Set-Cookie') ?? '').toContain(`${SESSION_COOKIE}=${s.id}`);
    expect(ok.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');

    const plain = usersOk([], 0);
    expect(plain.headers.get('Set-Cookie')).toBeNull();

    // Qua throttle 60 giây kể từ lần usersOk vừa gia hạn ở trên.
    vi.setSystemTime(t0 + 29 * MINUTE + 61_000);
    const upstream = usersError(new Error('hỏng'), 'danh sách người dùng', req);
    expect(upstream.status).toBe(502);
    expect(upstream.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
    await expect(upstream.json()).resolves.toMatchObject({ ok: false, kind: 'UPSTREAM' });
  });

  it('usersError nhánh 401 và usersUnauthorized: không bao giờ gia hạn cookie', () => {
    const t0 = setup(6);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);
    const req = bizReq(s.id);

    const auth = usersError(
      new ApiError('hết phiên', { code: 'NO_ORGANIZE', status: 401 }),
      'danh sách người dùng',
      req,
    );
    expect(auth.status).toBe(401);
    expect(auth.headers.get('Set-Cookie')).toBeNull();

    const unauth = usersUnauthorized();
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get('Set-Cookie')).toBeNull();
  });
});
