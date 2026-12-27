import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { SESSION_COOKIE } from '@/lib/cookies';
import { checkSameOrigin } from '@/lib/csrf';

/**
 * dot-2869 (review155 slice6, X-22/X-23 Origin+audit closure):
 * probe CSRF/Origin BFF cho write actions trên nền dot-2538.
 *
 * Defect còn lại tìm bằng probe tĩnh:
 * 1. Cổng mặc định: Origin https://his.example (URL parser bỏ :443)
 *    đối Host/X-Forwarded-Host his.example:443 (proxy thường gắn
 *    cổng tường minh) -> mismatch 403 chặn oan mọi ghi production;
 *    tương tự http :80. Chỉ chuẩn hóa cổng mặc định đúng scheme,
 *    cổng khác scheme/khác cổng thật vẫn chặn.
 * 2. X-Forwarded-Host rỗng/trắng (proxy gắn header trống) đè mất
 *    Host hợp lệ -> missing-host chặn oan; header trống coi như
 *    vắng, rơi về Host. XFH có giá trị vẫn quyết định như cũ.
 * 3. Audit: CSRF 403 ở middleware im lặng hoàn toàn — ghi nhạy cảm
 *    bị chặn nguồn lạ không để vết (authz-audit chỉ chạy trong
 *    base-bff sau session). Nay ghi 1 dòng csrf_audit JSON
 *    (ts/method/pathname/reason), không echo Origin/Referer/Host/
 *    cookie client khai.
 * Giữ nguyên fail-closed: Origin lạ/thiếu/null/path/userinfo,
 * Sec-Fetch-Site lạ, trailing-dot host (không chuẩn hóa — giữ
 * chặn như SvelteKit exact-origin), cổng thật lệch.
 */
const HOST = '127.0.0.1:3533';

describe('dot-2869 X-22/X-23 Origin cổng mặc định + XFH trống', () => {
  it('https Origin không cổng khớp Host/XFH :443; http khớp :80', () => {
    expect(
      checkSameOrigin(
        new Headers({ host: 'his.example:443', origin: 'https://his.example' }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          host: '127.0.0.1:3533',
          'x-forwarded-host': 'his.example:443',
          origin: 'https://his.example:443',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({ host: 'his.example:80', origin: 'http://his.example' }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        new Headers({
          host: 'his.example',
          referer: 'https://his.example/to-chuc/nguoi-dung',
        }),
      ).ok,
    ).toBe(true);
  });

  it('cổng mặc định sai scheme hoặc cổng thật lệch vẫn chặn', () => {
    // https Origin (443) đối Host :80 là endpoint khác, không cứu.
    expect(
      checkSameOrigin(
        new Headers({ host: 'his.example:80', origin: 'https://his.example' }),
      ).ok,
    ).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({ host: 'his.example:443', origin: 'http://his.example' }),
      ).ok,
    ).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({ host: 'his.example:8443', origin: 'https://his.example' }),
      ).ok,
    ).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({ host: HOST, origin: 'http://127.0.0.1:5208' }),
      ).ok,
    ).toBe(false);
  });

  it('X-Forwarded-Host trống/trắng rơi về Host; XFH có giá trị vẫn quyết', () => {
    for (const xfh of ['', '   ', ', proxy.internal']) {
      expect(
        checkSameOrigin(
          new Headers({
            host: HOST,
            'x-forwarded-host': xfh,
            origin: `http://${HOST}`,
          }),
        ).ok,
        JSON.stringify(xfh),
      ).toBe(true);
    }
    // XFH thật lệch Origin vẫn chặn dù Host khớp Origin.
    expect(
      checkSameOrigin(
        new Headers({
          host: HOST,
          'x-forwarded-host': 'his.example',
          origin: `http://${HOST}`,
        }),
      ).ok,
    ).toBe(false);
  });

  it('fail-closed giữ nguyên: lạ/thiếu/null/trailing-dot/Sec-Fetch lạ', () => {
    expect(checkSameOrigin(new Headers({ host: HOST })).ok).toBe(false);
    expect(
      checkSameOrigin(new Headers({ host: HOST, origin: 'null' })).ok,
    ).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({ host: 'his.example', origin: 'https://his.example.' }),
      ).ok,
    ).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({
          host: HOST,
          origin: `http://${HOST}`,
          'sec-fetch-site': 'cross-site',
        }),
      ).ok,
    ).toBe(false);
  });
});

describe('dot-2869 X-23 audit CSRF 403 ở middleware', () => {
  const cookie = `${SESSION_COOKIE}=session-id-secret`;

  function req(headers: Record<string, string>): NextRequest {
    return new NextRequest(`http://${HOST}/api/base`, {
      method: 'POST',
      headers: { host: HOST, cookie, ...headers },
    });
  }

  it('Origin lạ/thiếu -> 403 + 1 dòng csrf_audit không echo header/cookie', async () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    try {
      for (const headers of [
        { origin: 'http://evil.example' },
        {},
        { origin: `http://${HOST}`, 'sec-fetch-site': 'cross-site' },
      ]) {
        spy.mockClear();
        const res = middleware(req(headers));
        expect(res.status).toBe(403);
        expect(spy).toHaveBeenCalledTimes(1);
        const line = String(spy.mock.calls[0][0]);
        const parsed = JSON.parse(line) as Record<string, string>;
        expect(parsed.type).toBe('csrf_audit');
        expect(parsed.method).toBe('POST');
        expect(parsed.pathname).toBe('/api/base');
        expect(parsed.reason).toBeTruthy();
        expect(line).not.toContain('evil.example');
        expect(line).not.toContain('session-id-secret');
        expect(line).not.toContain(HOST);
      }
    } finally {
      spy.mockRestore();
    }
  });

  it('Origin đúng -> qua middleware, không ghi audit chặn', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    try {
      const res = middleware(req({ origin: `http://${HOST}` }));
      expect(res.headers.get('x-middleware-next')).toBe('1');
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
