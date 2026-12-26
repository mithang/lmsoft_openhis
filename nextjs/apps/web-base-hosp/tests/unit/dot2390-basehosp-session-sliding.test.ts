import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
  sessionCookieValue,
  withSessionRefresh,
  SESSION_COOKIE,
  SESSION_COOKIE_REFRESH_INTERVAL_MS,
} from '@/lib/session';
import { baseBffGet } from '@/lib/base-bff';
import { GET as sessionGET } from '@/app/api/auth/session/route';

/**
 * dot-2390 (D1 vòng review 1, X-05/X-06): cookie session BFF Max-Age cố định
 * 30 phút lúc login, getSession chỉ slide server-side nên browser xóa cookie
 * sau 30 phút dù đang hoạt động -> logout cứng. Fix theo mẫu web-herp
 * dot-533/1282: refreshSessionCookieHeader/withSessionRefresh gắn Set-Cookie
 * vào response BFF sau guard (base-bff dispatch, GET /api/auth/session,
 * nhánh đã-có-session của sso-adopt), throttle 60 giây. KHÔNG refresh ở
 * middleware (edge không đọc được store in-memory; refresh mù gia hạn cả
 * cookie chết/giả và chặn sso-adopt) và không ở RSC requireOperator
 * (không Set-Cookie khi render được). SSO .NET không có hết hạn tuyệt đối
 * (OperatorProvider chỉ KeyExpire sliding 30 phút) nên BFF không tự đặt cap.
 * Session in-memory mất khi restart vẫn là residual (X-06) — test này không
 * khẳng định ngược lại.
 */
const TTL_MS = 30 * 60 * 1000;
const T0 = new Date('2026-12-22T10:00:00+07:00').getTime();

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

function reqWithSession(id: string | undefined, url = 'http://127.0.0.1:3533/api/base?action=__khong_co__') {
  return {
    cookies: {
      get: (name: string) =>
        name === SESSION_COOKIE && id ? { value: id } : undefined,
    },
    nextUrl: new URL(url),
  } as never;
}

describe('dot2390 refreshSessionCookieHeader (sliding Max-Age)', () => {
  it('hoạt động sau 20 phút: Set-Cookie Max-Age=1800 và sống qua mốc 30 phút gốc', () => {
    vi.stubEnv('NODE_ENV', 'production');
    // dot-2817: production signed-only, trình cookie signed.
    vi.stubEnv('BFF_SESSION_SECRET', 'dot2390-secret-du-dai-32-ky-tu-tro-len');
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });
    const value = sessionCookieValue(id);

    vi.setSystemTime(T0 + 20 * 60 * 1000);
    const header = refreshSessionCookieHeader(value);
    expect(header).toContain(`${SESSION_COOKIE}=${value};`);
    expect(header).toContain('HttpOnly; SameSite=Lax; Path=/');
    expect(header).toContain('Max-Age=1800');
    expect(header).toContain('; Secure');

    // Qua mốc browser xóa cookie theo Max-Age gốc (T0+30m) vẫn còn phiên.
    vi.setSystemTime(T0 + TTL_MS + 60 * 1000);
    expect(getSession(value)?.userCode).toBe('000000');
    destroySession(value);
  });

  it('chuỗi hoạt động mỗi 20 phút giữ phiên sống 2 giờ (không logout cứng)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });
    for (let step = 1; step <= 6; step += 1) {
      vi.setSystemTime(T0 + step * 20 * 60 * 1000);
      expect(getSession(id)?.userCode).toBe('000000');
      expect(refreshSessionCookieHeader(id)).toContain('Max-Age=1800');
    }
    destroySession(id);
  });

  it('throttle: trong 60 giây từ lần cấp cookie trước không cấp lại, sau đó cấp', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });
    expect(SESSION_COOKIE_REFRESH_INTERVAL_MS).toBe(60 * 1000);

    vi.setSystemTime(T0 + 30 * 1000);
    expect(refreshSessionCookieHeader(id)).toBeNull();

    vi.setSystemTime(T0 + 61 * 1000);
    expect(refreshSessionCookieHeader(id)).toContain('Max-Age=1800');

    // Mốc throttle tính từ lần cấp gần nhất, không phải từ login.
    vi.setSystemTime(T0 + 90 * 1000);
    expect(refreshSessionCookieHeader(id)).toBeNull();
    vi.setSystemTime(T0 + 122 * 1000);
    expect(refreshSessionCookieHeader(id)).toContain('Max-Age=1800');
    destroySession(id);
  });

  it('idle quá 30 phút: hết hạn thật, refresh không hồi sinh', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });
    vi.setSystemTime(T0 + TTL_MS + 1000);
    expect(refreshSessionCookieHeader(id)).toBeNull();
    expect(getSession(id)).toBeNull();
    expect(refreshSessionCookieHeader(id)).toBeNull();
  });

  it('id rỗng/lạ/đã destroy: null, không mint session mới', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    expect(refreshSessionCookieHeader(undefined)).toBeNull();
    expect(refreshSessionCookieHeader(null)).toBeNull();
    expect(refreshSessionCookieHeader('')).toBeNull();
    expect(refreshSessionCookieHeader('khong-ton-tai')).toBeNull();
    const { id } = createSession({ userCode: '000000' });
    destroySession(id);
    vi.setSystemTime(T0 + 5 * 60 * 1000);
    expect(refreshSessionCookieHeader(id)).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('ngoài production refresh không Secure; sessionCookieHeader kẹp Max-Age', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });
    vi.setSystemTime(T0 + 5 * 60 * 1000);
    const header = refreshSessionCookieHeader(id);
    expect(header).toContain('Max-Age=1800');
    expect(header).not.toContain('Secure');
    destroySession(id);

    expect(sessionCookieHeader('sid-x', T0 - 60_000)).toContain('Max-Age=0');
    expect(sessionCookieHeader('sid-x', Number.NaN)).toContain('Max-Age=0');
    expect(sessionCookieHeader('sid-x', T0 + 10 * TTL_MS)).toContain('Max-Age=1800');
  });
});

describe('dot2390 withSessionRefresh + wiring BFF', () => {
  it('gắn Set-Cookie khi đến hạn, giữ nguyên response khi chưa đến hạn/không session', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });

    const early = withSessionRefresh(reqWithSession(id), new Response('{}', { status: 200 }));
    expect(early.headers.get('set-cookie')).toBeNull();

    vi.setSystemTime(T0 + 5 * 60 * 1000);
    const due = withSessionRefresh(reqWithSession(id), new Response('{}', { status: 403 }));
    expect(due.status).toBe(403);
    expect(due.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=${id};`);
    expect(due.headers.get('set-cookie')).toContain('Max-Age=1800');

    const anon = withSessionRefresh(reqWithSession(undefined), new Response('{}', { status: 401 }));
    expect(anon.headers.get('set-cookie')).toBeNull();
    destroySession(id);
  });

  it('base-bff dispatch sau guard (403 allowlist) refresh cookie; 401 không Set-Cookie', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000' });
    vi.setSystemTime(T0 + 10 * 60 * 1000);

    const forbidden = await baseBffGet(reqWithSession(id));
    expect(forbidden.status).toBe(403);
    expect(forbidden.headers.get('set-cookie')).toContain('Max-Age=1800');

    const anon = await baseBffGet(reqWithSession(undefined));
    expect(anon.status).toBe(401);
    expect(anon.headers.get('set-cookie')).toBeNull();
    destroySession(id);
  });

  it('GET /api/auth/session refresh cookie khi session sống, 401 trần khi không', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000', userName: 'Quan tri' });
    vi.setSystemTime(T0 + 10 * 60 * 1000);

    const ok = await sessionGET(reqWithSession(id, 'http://127.0.0.1:3533/api/auth/session'));
    expect(ok.status).toBe(200);
    expect(ok.headers.get('set-cookie')).toContain('Max-Age=1800');

    const anon = await sessionGET(
      reqWithSession(undefined, 'http://127.0.0.1:3533/api/auth/session'),
    );
    expect(anon.status).toBe(401);
    expect(anon.headers.get('set-cookie')).toBeNull();
    destroySession(id);
  });

  it('sso-adopt nhánh đã-có-session refresh; middleware/require-operator không refresh mù', () => {
    const root = join(process.cwd(), 'src');
    const adopt = readFileSync(join(root, 'app/api/auth/sso-adopt/route.ts'), 'utf8');
    expect(adopt).toContain('refreshSessionCookieHeader');
    const middleware = readFileSync(join(root, 'middleware.ts'), 'utf8');
    expect(middleware).not.toContain('refreshSessionCookieHeader');
    expect(middleware).not.toContain('withSessionRefresh');
    const requireOperator = readFileSync(join(root, 'lib/require-operator.ts'), 'utf8');
    expect(requireOperator).not.toContain('refreshSessionCookieHeader');
    expect(requireOperator).not.toContain('withSessionRefresh');
  });
});
