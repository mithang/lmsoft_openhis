import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { applySecurityHeaders } from '@/lib/security-headers';
import { middleware } from '@/middleware';

/**
 * Vòng 40 S5 web-base-web, nền V2.2 17e1df18e — rà soát
 * session/CSRF/header bảo mật của BFF (src/app/api,
 * src/middleware.ts, lib session/csrf).
 *
 * Quy trình: (1) Planning — rà session (trượt 30 phút, trần 12
 * giờ, ký cookie, xoay id khi đổi mật khẩu), CSRF (Origin/
 * Sec-Fetch vòng 29/30/39), no-store (vòng 27–34) và header
 * bảo mật toàn cổng; (2) Review — senior tự duyệt defect dưới
 * đây; (3) Development — test đỏ trước, sửa fail-closed tối
 * thiểu ở middleware, không đổi kiến trúc SSO, không đụng
 * Shell.tsx/globals.css/DrugUsage; (4) Testing — targeted +
 * hồi quy CSRF/session, không next build, không đăng nhập
 * thật; (5) Review — đọc lại diff; (6) Publishing — chỉ
 * commit branch slice, parent merge/push.
 *
 * Defect: toàn cổng không phát header bảo mật nào (grep
 * x-content-type/referrer-policy/permissions-policy/
 * content-security/strict-transport trong src + next.config
 * đều rỗng; web-base-hosp chỉ có Referrer-Policy ở vài route
 * auth). Trang quản trị và JSON BFF đã xác thực vì thế:
 * - thiếu nosniff: trình duyệt được phép đoán lại kiểu nội
 *   dung response (MIME sniffing) thay vì tin Content-Type
 *   máy chủ khai;
 * - thiếu Referrer-Policy: điều hướng từ trang chứa mã tài
 *   khoản/truy vấn lọc sang cổng khác (SSO, liên kết ngoài)
 *   mang nguyên URL đầy đủ trong Referer theo mặc định
 *   trình duyệt;
 * - thiếu Permissions-Policy: camera/micro/vị trí/thanh toán
 *   vẫn ở trạng thái mặc định cho phép dù cổng không dùng
 *   tính năng nào trong số đó;
 * - thiếu CSP tối thiểu: object/base/form-action không bị
 *   khóa, biểu mẫu bị chèn/sửa đích gửi được ra host lạ.
 *
 * Hợp đồng sửa (lib/security-headers.ts, gắn ở middleware
 * cho MỌI nhánh response: qua thẳng, rewrite /login, rewrite
 * sso-adopt, 401 chưa đăng nhập, 403 CSRF):
 * - X-Content-Type-Options: nosniff.
 * - Referrer-Policy: same-origin (giữ Referer nội bộ cho
 *   dự phòng CSRF browser cũ, cắt Referer khi rời cổng).
 * - Permissions-Policy: tắt camera/microphone/geolocation/
 *   payment/usb/display-capture (cổng không dùng).
 * - Content-Security-Policy tối thiểu không vỡ Next inline:
 *   object-src 'none'; base-uri 'self'; form-action 'self'
 *   (mọi biểu mẫu của cổng gửi cùng cổng, không object/base).
 * - Strict-Transport-Security chỉ khi request thật sự qua
 *   https (X-Forwarded-Proto đầu tiên là https hoặc giao
 *   thức URL là https): http nội bộ/demo không bị khóa
 *   https oan, không includeSubDomains/preload vì chưa biết
 *   các subdomain vận hành thật.
 * - Cố ý KHÔNG đặt X-Frame-Options/frame-ancestors/CORP:
 *   vòng 39 S3 giữ khả năng nhúng cổng trong vỏ SSO (khác
 *   cổng là khác origin, SAMEORIGIN sẽ vỡ nhúng) — khóa
 *   khung là quyết định kiến trúc SSO riêng, ghi residual
 *   thay vì tự quyết ở slice này.
 */
const HOST = '127.0.0.1:3538';
const ORIGIN = `http://${HOST}`;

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

function expectSecurityHeaders(res: ReturnType<typeof middleware>) {
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  expect(res.headers.get('referrer-policy')).toBe('same-origin');
  const permissions = res.headers.get('permissions-policy') ?? '';
  for (const feature of [
    'camera=()',
    'microphone=()',
    'geolocation=()',
    'payment=()',
    'usb=()',
    'display-capture=()',
  ]) {
    expect(permissions).toContain(feature);
  }
  expect(res.headers.get('content-security-policy')).toBe(
    "object-src 'none'; base-uri 'self'; form-action 'self'",
  );
  // Không khóa khung ở slice này (giữ nhúng vỏ SSO vòng 39).
  expect(res.headers.get('x-frame-options')).toBeNull();
}

const SESSION = `${SESSION_COOKIE}=phien-bff-r40`;
const SSO_ONLY = `${SSO_COOKIE}=00000000-0000-4000-8000-000000000040`;

describe('vòng 40 S5 — header bảo mật trên mọi nhánh response middleware', () => {
  it('trang đã có cookie phiên qua thẳng -> đủ header, không HSTS trên http', () => {
    const res = middleware(req('/co-so', { cookie: SESSION }));
    expect(res.status).toBe(200);
    expectSecurityHeaders(res);
    expect(res.headers.get('strict-transport-security')).toBeNull();
  });

  it('khách vào trang -> rewrite /login vẫn đủ header', () => {
    const res = middleware(req('/co-so'));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/login');
    expectSecurityHeaders(res);
  });

  it('khách có cookie SSO điều hướng trang -> rewrite sso-adopt vẫn đủ header', () => {
    const res = middleware(
      req('/co-so', {
        cookie: SSO_ONLY,
        headers: { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' },
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth/sso-adopt');
    expectSecurityHeaders(res);
  });

  it('API chưa đăng nhập -> 401 JSON no-store + đủ header', async () => {
    const res = middleware(req('/api/menu'));
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expectSecurityHeaders(res);
  });

  it('ghi cross-origin bị CSRF chặn -> 403 no-store + đủ header, không echo Origin', async () => {
    const res = middleware(
      req('/api/base', {
        method: 'POST',
        cookie: SESSION,
        headers: { origin: 'http://127.0.0.1:9999', 'sec-fetch-site': 'same-site' },
      }),
    );
    expect(res.status).toBe(403);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expectSecurityHeaders(res);
    expect(JSON.stringify([...res.headers.entries()])).not.toContain('9999');
  });

  it('đường exempt (/login, /api/health, asset nhận diện) cũng đủ header', () => {
    for (const path of ['/login', '/api/health', '/icon.svg', '/manifest.webmanifest']) {
      const res = middleware(req(path));
      expect(res.status).toBe(200);
      expectSecurityHeaders(res);
    }
  });

  it('https thật (X-Forwarded-Proto) -> HSTS 1 năm, không includeSubDomains/preload', () => {
    const res = middleware(
      req('/co-so', {
        cookie: SESSION,
        headers: { 'x-forwarded-proto': 'https' },
      }),
    );
    expect(res.headers.get('strict-transport-security')).toBe('max-age=31536000');
  });

  it('X-Forwarded-Proto chuỗi proxy: phần tử đầu quyết định, giá trị lạ không bật HSTS', () => {
    const httpsFirst = middleware(
      req('/co-so', {
        cookie: SESSION,
        headers: { 'x-forwarded-proto': 'https, http' },
      }),
    );
    expect(httpsFirst.headers.get('strict-transport-security')).toBe(
      'max-age=31536000',
    );
    for (const proto of ['http, https', 'httpsx', ' httpsx ', '']) {
      const res = middleware(
        req('/co-so', {
          cookie: SESSION,
          headers: { 'x-forwarded-proto': proto },
        }),
      );
      expect(res.headers.get('strict-transport-security')).toBeNull();
    }
  });
});

describe('vòng 40 S5 — applySecurityHeaders ghi đè, không nhân đôi', () => {
  it('header yếu có sẵn bị ghi đè thành giá trị chốt, một giá trị duy nhất', () => {
    const res = {
      headers: new Headers({
        'x-content-type-options': 'sniff',
        'referrer-policy': 'unsafe-url',
        'content-security-policy': "default-src * 'unsafe-inline'",
      }),
    };
    applySecurityHeaders(res, new Headers({ host: HOST }), 'http:');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('same-origin');
    expect(res.headers.get('content-security-policy')).toBe(
      "object-src 'none'; base-uri 'self'; form-action 'self'",
    );
  });

  it('giao thức URL https (không cần X-Forwarded-Proto) -> HSTS', () => {
    const res = { headers: new Headers() };
    applySecurityHeaders(res, new Headers({ host: HOST }), 'https:');
    expect(res.headers.get('strict-transport-security')).toBe('max-age=31536000');
  });
});
