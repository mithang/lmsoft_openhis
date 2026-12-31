import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  sessionCookieHeader,
  sessionCookieValue,
  withSessionRefresh,
} from '@/lib/session';
import { middleware } from '@/middleware';

/**
 * Vòng 49 S1 web-base-web, nền V2.2 f8700bbc8 — review
 * session/auth còn lại: idle trượt, đăng xuất, cờ cookie,
 * CSRF regression (chỉ lib/session.ts + middleware).
 *
 * Khuyết thật tìm thấy ở withSessionRefresh: helper chỉ ép
 * Cache-Control no-store khi phiên còn sống tại thời điểm
 * BỌC response (header refresh phát được hoặc getSession
 * còn trả operator). Hợp đồng của helper là bọc response
 * SAU guard, nhưng giữa guard và lúc bọc handler thường
 * await upstream — trong khoảng chờ đó người dùng đăng
 * xuất ở tab khác (destroySession) hoặc đổi mật khẩu xoay
 * id phiên (rotateSessionId) thì record chết, refresh trả
 * null, getSession trả null, và response chứa dữ liệu đã
 * xác thực lấy bằng phiên cũ trả về KHÔNG no-store: cache
 * trình duyệt/trung gian được phép giữ và phát lại sau
 * đăng xuất/đổi tài khoản trên máy dùng chung, đúng họ
 * lỗi vòng 30 S5 đã đóng cho phút throttle nhưng còn sót
 * ở nhánh phiên chết giữa chừng.
 *
 * Sửa tối thiểu: cookie trình kèm đúng dạng phiên của cổng
 * này (resolvePresentedSessionId nhận: id trần ở dev, id
 * ký đúng chữ ký khi có secret mạnh/production) thì response
 * sau guard luôn no-store, kể cả record đã chết lúc bọc;
 * vẫn không phát Set-Cookie hồi sinh phiên chết. Cookie
 * thiếu/rác giữ nguyên response như khóa vòng 19 S5 —
 * guard thật không qua được bằng cookie đó nên helper
 * không tự ép header lên response công khai bị bọc nhầm.
 */

const operator = (code: string) => ({
  userId: `user-${code}`,
  userCode: code,
  userName: `Người kiểm ${code}`,
  topOrganizeId: 'org-r49',
});

const reqWithCookie = (value: string | undefined) => ({
  cookies: {
    get: (name: string) =>
      name === SESSION_COOKIE && value !== undefined ? { value } : undefined,
  },
});

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('vòng 49 S1 — response sau guard vẫn no-store khi phiên chết giữa handler', () => {
  it('đăng xuất ở tab khác trong lúc handler chờ upstream: no-store, không hồi sinh phiên', () => {
    const { id } = createSession(operator('NV49OUT'));
    // Guard của handler qua được, handler bắt đầu chờ upstream.
    expect(getSession(id)?.userCode).toBe('NV49OUT');
    // Tab khác đăng xuất trong lúc chờ: record chết trước khi bọc.
    destroySession(id);

    const res = withSessionRefresh(
      reqWithCookie(id),
      new Response('{"ok":true}', {
        headers: { 'Cache-Control': 'private' },
      }),
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('xoay id phiên sau đổi mật khẩu trong lúc handler chờ: response theo cookie cũ vẫn no-store', () => {
    const { id } = createSession(operator('NV49ROT'));
    expect(getSession(id)?.userCode).toBe('NV49ROT');
    const rotated = rotateSessionId(id, operator('NV49ROT'));
    expect(rotated).not.toBeNull();
    try {
      const res = withSessionRefresh(
        reqWithCookie(id),
        new Response('{"ok":true}'),
      );
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(getSession(id)).toBeNull();
      expect(getSession(rotated?.id)?.userCode).toBe('NV49ROT');
    } finally {
      destroySession(rotated?.id);
    }
  });

  it('cookie ký đúng chữ ký nhưng record đã hủy: vẫn no-store, không phát cookie mới', () => {
    vi.stubEnv('BFF_SESSION_SECRET', 'round49-s1-test-secret-du-32-ky-tu-xx');
    const { id } = createSession(operator('NV49SIG'));
    const presented = sessionCookieValue(id);
    expect(presented).not.toBe(id);
    expect(getSession(presented)?.userCode).toBe('NV49SIG');
    destroySession(presented);

    const res = withSessionRefresh(
      reqWithCookie(presented),
      new Response('{"ok":true}'),
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(presented)).toBeNull();
  });

  it('cookie thiếu/rác: response giữ nguyên như khóa vòng 19 S5', () => {
    for (const value of [undefined, '', 'rác; Domain=evil.example', 'a'.repeat(300)]) {
      const res = withSessionRefresh(
        reqWithCookie(value),
        new Response('ok', { headers: { 'Cache-Control': 'private' } }),
      );
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(res.headers.get('cache-control')).toBe('private');
    }
  });
});

describe('vòng 49 S1 — guard hành vi đúng giữ nguyên', () => {
  it('idle trượt 30 phút theo hoạt động; cookie phát lại sau throttle đủ cờ, phút throttle vẫn no-store', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T08:00:00+07:00'));
    const { id } = createSession(operator('NV49IDLE'));
    try {
      const throttled = withSessionRefresh(
        reqWithCookie(id),
        new Response('{"ok":true}'),
      );
      expect(throttled.headers.get('set-cookie')).toBeNull();
      expect(throttled.headers.get('cache-control')).toBe('no-store');

      vi.advanceTimersByTime(61_000);
      const due = withSessionRefresh(
        reqWithCookie(id),
        new Response('{"ok":true}'),
      );
      const setCookie = due.headers.get('set-cookie') ?? '';
      expect(setCookie).toContain(`${SESSION_COOKIE}=${id}`);
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=Lax');
      expect(setCookie).toContain('Path=/');
      expect(setCookie).toContain('Max-Age=1800');
      expect(due.headers.get('cache-control')).toBe('no-store');

      vi.advanceTimersByTime(29 * 60 * 1000);
      expect(getSession(id)?.userCode).toBe('NV49IDLE');
      vi.advanceTimersByTime(31 * 60 * 1000);
      expect(getSession(id)).toBeNull();
    } finally {
      destroySession(id);
    }
  });

  it('cờ cookie cấp/xóa khớp nhau ở https công khai: HttpOnly, SameSite=Lax, Path=/, Secure', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://base-web.benh-vien.example');
    const issued = sessionCookieHeader(
      '00000000-0000-4000-8000-000000000049',
      Date.now() + 30 * 60_000,
    );
    const cleared = clearSessionCookieHeader();
    for (const header of [issued, cleared]) {
      expect(header).toContain('HttpOnly');
      expect(header).toContain('SameSite=Lax');
      expect(header).toContain('Path=/');
      expect(header).toContain('Secure');
    }
    expect(cleared).toContain(`${SESSION_COOKIE}=;`);
    expect(cleared).toContain('Max-Age=0');
  });

  it('CSRF regression: POST đăng xuất same-site khác cổng bị chặn 403, cùng nguồn qua middleware', () => {
    const crossPort = middleware(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', {
        method: 'POST',
        headers: {
          host: '127.0.0.1:3538',
          origin: 'http://127.0.0.1:9999',
          'sec-fetch-site': 'same-site',
          cookie: `${SESSION_COOKIE}=phien-r49`,
        },
      }),
    );
    expect(crossPort.status).toBe(403);
    expect(crossPort.headers.get('cache-control')).toBe('no-store');

    const sameOrigin = middleware(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', {
        method: 'POST',
        headers: {
          host: '127.0.0.1:3538',
          origin: 'http://127.0.0.1:3538',
          'sec-fetch-site': 'same-origin',
          cookie: `${SESSION_COOKIE}=phien-r49`,
        },
      }),
    );
    expect(sameOrigin.status).toBe(200);
  });
});
