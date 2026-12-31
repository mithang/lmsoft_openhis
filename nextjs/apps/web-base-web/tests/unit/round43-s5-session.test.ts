import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
} from '@/lib/session';
import { middleware } from '@/middleware';

/**
 * Vòng 43 S5 web-base-web, nền V2.2 a3111ee05 — review session
 * trang chủ: trượt idle 30 phút không đá cứng khi còn hoạt
 * động, đích ?next= không open-redirect, cờ cookie phiên và
 * CSRF same-site giữ nguyên.
 *
 * Defect thật ở cờ cookie (lib/session.ts): thuộc tính Secure
 * chỉ gắn khi NODE_ENV=production. Triển khai https mà
 * NODE_ENV không phải production (staging/custom server, đúng
 * trường hợp web-base-hosp đã sửa ở dot-2792) cấp cookie phiên
 * không Secure — trình duyệt được phép gửi cookie phiên qua
 * http thường, lộ id phiên trên đường truyền không mã hóa nếu
 * người dùng/điều hướng chạm bản http của cùng host. Header
 * xóa cookie cũng thiếu Secure tương ứng nên không khớp cookie
 * đã cấp ở triển khai https đó.
 *
 * Hợp đồng sửa (chỉ lib/session.ts, không đổi kiến trúc SSO):
 * - Secure khi NODE_ENV=production HOẶC NEXT_PUBLIC_APP_URL
 *   (địa chỉ công khai đã dùng cho metadataBase ở layout) là
 *   https:// — không có công tắc hạ Secure ở production.
 * - http nội bộ/demo (127.0.0.1) không bị ép Secure để không
 *   vỡ đăng nhập vòng lặp nội bộ; URL hỏng/không phải https://
 *   không tự bật Secure.
 * - Header cấp và header xóa dùng chung một quyết định Secure
 *   để xóa đúng cookie đã cấp; HttpOnly/SameSite=Lax/Path=/
 *   giữ nguyên.
 *
 * Residual ghi rõ, không sửa mù ở slice này: trang chủ là RSC
 * thuần (requireOperator trượt expiry phía máy chủ) và không
 * gọi BFF phía client, nên Max-Age cookie chỉ được phát lại
 * qua các route BFF đã wiring withSessionRefresh. Refresh mù
 * ở middleware đã bị loại từ dot-2390 (gia hạn cả cookie
 * chết/giả, chặn sso-adopt sau restart mất store); muốn cookie
 * trượt theo điều hướng RSC thuần cần client poll
 * /api/auth/session ở Shell/layout — ngoài phạm vi file của
 * slice S5, để parent giao slice sở hữu Shell.
 */

const TEST_SECRET = 'round43-s5-test-secret-du-32-ky-tu-xx';
const HOST = '127.0.0.1:3538';
const ORIGIN = `http://${HOST}`;

function operator(code: string) {
  return { userId: `id-${code}`, userCode: code, userName: code } as never;
}

function req(
  path: string,
  init: { method?: string; headers?: Record<string, string>; cookie?: string } = {},
): NextRequest {
  const headers: Record<string, string> = { host: HOST, ...(init.headers ?? {}) };
  if (init.cookie !== undefined) headers.cookie = init.cookie;
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('vòng 43 S5 — cờ Secure của cookie phiên theo https công khai', () => {
  it('https công khai mà NODE_ENV không phải production: cấp và xóa đều Secure', () => {
    vi.stubEnv('NODE_ENV', 'staging');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://base-web.benh-vien.example');
    const header = sessionCookieHeader(
      '00000000-0000-4000-8000-000000000043',
      Date.now() + 30 * 60_000,
    );
    expect(header).toContain(`${SESSION_COOKIE}=`);
    expect(header).toContain('; HttpOnly');
    expect(header).toContain('; SameSite=Lax');
    expect(header).toContain('; Path=/');
    expect(header).toContain('; Secure');
    const clear = clearSessionCookieHeader();
    expect(clear).toContain('Max-Age=0');
    expect(clear).toContain('; HttpOnly');
    expect(clear).toContain('; SameSite=Lax');
    expect(clear).toContain('; Secure');
  });

  it('production luôn Secure kể cả URL công khai http (không hạ cấp)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
    expect(
      sessionCookieHeader(
        '00000000-0000-4000-8000-000000000043',
        Date.now() + 30 * 60_000,
      ),
    ).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');
  });

  it('http nội bộ, URL trống/hỏng/không phải https:// thì không ép Secure', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    for (const url of [
      'http://127.0.0.1:3538',
      '',
      '   ',
      'https:base-web.benh-vien.example',
      'https:/base-web.benh-vien.example',
      'ftp://base-web.benh-vien.example',
    ]) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', url);
      expect(
        sessionCookieHeader(
          '00000000-0000-4000-8000-000000000043',
          Date.now() + 30 * 60_000,
        ),
        url,
      ).not.toContain('Secure');
      expect(clearSessionCookieHeader(), url).not.toContain('Secure');
    }
    // Scheme hoa vẫn là https thật.
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'HTTPS://base-web.benh-vien.example');
    expect(clearSessionCookieHeader()).toContain('; Secure');
  });
});

describe('vòng 43 S5 — trượt idle trang chủ, không đá cứng 30 phút', () => {
  it('hoạt động đều dưới 30 phút giữ phiên; cookie phát lại sau throttle đủ cờ', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
    vi.useFakeTimers();
    const t0 = Date.now();
    vi.setSystemTime(t0);
    const { id } = createSession(operator('r43-home'));
    try {
      // Chưa qua throttle 60 giây: không phát lại cookie.
      vi.setSystemTime(t0 + 30_000);
      expect(refreshSessionCookieHeader(id)).toBeNull();
      // Qua throttle: phát lại Max-Age trượt đầy 30 phút kèm cờ.
      vi.setSystemTime(t0 + 61_000);
      const refreshed = refreshSessionCookieHeader(id);
      expect(refreshed).toContain(`${SESSION_COOKIE}=${id}`);
      expect(refreshed).toContain('Max-Age=1800');
      expect(refreshed).toContain('; HttpOnly');
      expect(refreshed).toContain('; SameSite=Lax');
      expect(refreshed).toContain('; Path=/');
      // Điều hướng trang chủ (getSession như requireOperator)
      // ở phút 29 và 58: phiên trượt, không đá cứng phút 30.
      vi.setSystemTime(t0 + 29 * 60_000);
      expect(getSession(id)).not.toBeNull();
      vi.setSystemTime(t0 + 58 * 60_000);
      expect(getSession(id)).not.toBeNull();
      // Im lặng quá 30 phút kể từ hoạt động cuối mới hết hạn.
      vi.setSystemTime(t0 + 58 * 60_000 + 31 * 60_000);
      expect(getSession(id)).toBeNull();
      expect(refreshSessionCookieHeader(id)).toBeNull();
    } finally {
      destroySession(id);
    }
  });
});

describe('vòng 43 S5 — ?next= không open-redirect, CSRF same-site giữ nguyên', () => {
  it('đích next lạ/vùng cấm về /, đích nội bộ hợp lệ giữ nguyên', () => {
    for (const bad of [
      '//host-la.example',
      'https://host-la.example/co-so',
      '/\\host-la.example',
      '/api/auth/return-sso-home',
      '/co-so/../api/auth/logout',
      '/login?next=/co-so',
    ]) {
      expect(resolveSafeNextPath(bad), bad).toBe('/');
    }
    expect(resolveSafeNextPath('/')).toBe('/');
    expect(resolveSafeNextPath('/co-so?tab=1')).toBe('/co-so?tab=1');
  });

  it('khách có cookie SSO vào trang chủ: rewrite adopt mang next=/ nội bộ', () => {
    const res = middleware(
      req('/', {
        cookie: `${SSO_COOKIE}=00000000-0000-4000-8000-000000000043`,
        headers: { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' },
      }),
    );
    const rewrite = res.headers.get('x-middleware-rewrite') ?? '';
    expect(rewrite).toContain('/api/auth/sso-adopt');
    expect(rewrite).toContain('next=%2F');
    expect(rewrite).not.toContain('host-la');
  });

  it('khách không cookie vào trang chủ: rewrite /login, không adopt', () => {
    const res = middleware(req('/'));
    const rewrite = res.headers.get('x-middleware-rewrite') ?? '';
    expect(rewrite).toContain('/login');
    expect(rewrite).not.toContain('sso-adopt');
  });

  it('POST same-site khác cổng bị chặn 403, cùng nguồn qua, GET trang chủ có phiên qua', () => {
    const session = `${SESSION_COOKIE}=phien-bff-r43`;
    const sameSite = middleware(
      req('/api/base', {
        method: 'POST',
        cookie: session,
        headers: { origin: 'http://127.0.0.1:9999', 'sec-fetch-site': 'same-site' },
      }),
    );
    expect(sameSite.status).toBe(403);
    const sameOrigin = middleware(
      req('/api/base', {
        method: 'POST',
        cookie: session,
        headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin' },
      }),
    );
    expect(sameOrigin.status).toBe(200);
    const home = middleware(req('/', { cookie: session }));
    expect(home.status).toBe(200);
    expect(home.headers.get('x-middleware-rewrite')).toBeNull();
  });
});
