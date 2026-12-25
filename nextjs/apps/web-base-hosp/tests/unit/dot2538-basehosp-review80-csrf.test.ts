import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';
import { SESSION_COOKIE } from '@/lib/cookies';
import { checkSameOrigin, isMutatingMethod } from '@/lib/csrf';

/**
 * dot-2538 (review80 slice2, X-10): CSRF parity cho POST /api/base và
 * mọi route ghi /api/* của web-base-hosp.
 *
 * Hiện trạng trước dot: cookie session SameSite=Lax (session.ts) chặn
 * cookie trên POST cross-site trong browser hiện đại, nhưng BFF không
 * kiểm Origin/Referer/Sec-Fetch-Site tường minh — same-site (cổng/
 * subdomain khác cùng site, vd cổng portal khác trên 127.0.0.1) vẫn
 * gửi được cookie Lax kèm POST, và không có lớp phòng thủ thứ hai nếu
 * SameSite bị nới/đổi sau này. Gốc MVC có AddAntiforgery +
 * [ValidateAntiForgeryToken] trên action ghi (Program.cs HOSP.Web).
 *
 * Hợp đồng mới (middleware, lớp tập trung như antiforgery filter gốc):
 * - Method ghi (POST/PUT/PATCH/DELETE) tới /api/* (kể cả /api/auth/*):
 *   Origin (ưu tiên) hoặc Referer phải cùng host với Host/
 *   X-Forwarded-Host của request; thiếu cả hai, Origin "null", lệch
 *   host/cổng, URL hỏng -> 403 CSRF_ORIGIN_FORBIDDEN fail-closed,
 *   không echo giá trị header client gửi.
 * - Sec-Fetch-Site có mặt mà không phải same-origin/none (cross-site,
 *   same-site, giá trị lạ) -> 403 dù Origin khớp.
 * - GET/HEAD/OPTIONS không đổi: sso-adopt/return-sso-home (điều hướng
 *   top-level từ SSO/link gốc) và đọc /api/base giữ nguyên, không phá
 *   login/SSO. Browser fetch cùng cổng luôn gửi Origin nên UI thật
 *   không đổi; client node (e2e global-setup) khai Origin như browser.
 */
const HOST = '127.0.0.1:3533';

function headers(init: Record<string, string>): Headers {
  return new Headers({ host: HOST, ...init });
}

describe('dot-2538 X-10 checkSameOrigin', () => {
  it('method ghi nhận diện đúng, method đọc không bị chặn', () => {
    for (const m of ['POST', 'PUT', 'PATCH', 'DELETE', 'post']) {
      expect(isMutatingMethod(m), m).toBe(true);
    }
    for (const m of ['GET', 'HEAD', 'OPTIONS']) {
      expect(isMutatingMethod(m), m).toBe(false);
    }
  });

  it('Origin cùng host:cổng -> qua (fetch UI thật)', () => {
    expect(checkSameOrigin(headers({ origin: `http://${HOST}` })).ok).toBe(true);
    expect(
      checkSameOrigin(
        headers({ origin: `http://${HOST}`, 'sec-fetch-site': 'same-origin' }),
      ).ok,
    ).toBe(true);
  });

  it('Origin lệch host hoặc lệch cổng (same-site cổng khác) -> chặn', () => {
    expect(checkSameOrigin(headers({ origin: 'http://evil.example' })).ok).toBe(false);
    // Cổng portal khác trên cùng 127.0.0.1 là same-site: cookie Lax vẫn
    // đi kèm POST, Origin khác cổng phải bị chặn tường minh.
    expect(checkSameOrigin(headers({ origin: 'http://127.0.0.1:5208' })).ok).toBe(false);
    expect(checkSameOrigin(headers({ origin: 'https://127.0.0.1:3533.evil.example' })).ok).toBe(false);
  });

  it('thiếu Origin+Referer, Origin null/hỏng/có path -> fail-closed', () => {
    expect(checkSameOrigin(headers({})).ok).toBe(false);
    expect(checkSameOrigin(headers({ origin: 'null' })).ok).toBe(false);
    expect(checkSameOrigin(headers({ origin: 'not a url' })).ok).toBe(false);
    expect(checkSameOrigin(headers({ origin: `http://${HOST}/api/base` })).ok).toBe(false);
    expect(checkSameOrigin(headers({ origin: `http://user@${HOST}` })).ok).toBe(false);
    expect(checkSameOrigin(new Headers({ origin: `http://${HOST}` })).ok).toBe(false);
  });

  it('không có Origin thì Referer cùng host -> qua, lệch -> chặn', () => {
    expect(
      checkSameOrigin(headers({ referer: `http://${HOST}/to-chuc/nguoi-dung` })).ok,
    ).toBe(true);
    expect(checkSameOrigin(headers({ referer: 'http://evil.example/x' })).ok).toBe(false);
    // Origin có mặt thì quyết định theo Origin, Referer khớp không cứu.
    expect(
      checkSameOrigin(
        headers({ origin: 'http://evil.example', referer: `http://${HOST}/` }),
      ).ok,
    ).toBe(false);
  });

  it('Sec-Fetch-Site cross-site/same-site/lạ -> chặn dù Origin khớp', () => {
    for (const v of ['cross-site', 'same-site', 'garbage']) {
      expect(
        checkSameOrigin(headers({ origin: `http://${HOST}`, 'sec-fetch-site': v })).ok,
        v,
      ).toBe(false);
    }
    expect(
      checkSameOrigin(headers({ origin: `http://${HOST}`, 'sec-fetch-site': 'none' })).ok,
    ).toBe(true);
  });

  it('sau reverse proxy: X-Forwarded-Host đầu tiên là host công khai', () => {
    const h = new Headers({
      host: '127.0.0.1:3533',
      'x-forwarded-host': 'his.benhvien.example, proxy.internal',
      origin: 'https://his.benhvien.example',
    });
    expect(checkSameOrigin(h).ok).toBe(true);
    const bad = new Headers({
      host: '127.0.0.1:3533',
      'x-forwarded-host': 'his.benhvien.example',
      origin: 'https://evil.example',
    });
    expect(checkSameOrigin(bad).ok).toBe(false);
  });
});

describe('dot-2538 X-10 middleware wiring', () => {
  const cookie = `${SESSION_COOKIE}=session-id`;

  function req(
    path: string,
    init: { method?: string; headers?: Record<string, string> } = {},
  ): NextRequest {
    return new NextRequest(`http://${HOST}${path}`, {
      method: init.method,
      headers: { host: HOST, cookie, ...init.headers },
    });
  }

  it('POST /api/base Origin lệch/thiếu -> 403 typed, không echo header', async () => {
    for (const init of [
      { method: 'POST', headers: { origin: 'http://evil.example' } },
      { method: 'POST' },
      { method: 'POST', headers: { origin: 'http://127.0.0.1:5208' } },
    ]) {
      const res = middleware(req('/api/base', init));
      expect(res.status).toBe(403);
      const body = (await res.json()) as Record<string, unknown>;
      expect(body.ok).toBe(false);
      expect(body.kind).toBe('CSRF_ORIGIN_FORBIDDEN');
      expect(JSON.stringify(body)).not.toContain('evil.example');
      expect(JSON.stringify(body)).not.toContain('5208');
    }
  });

  it('POST /api/base + route ghi khác Origin cùng cổng -> qua middleware', () => {
    for (const path of [
      '/api/base',
      '/api/doi-mat-khau',
      '/api/hosp/notice',
      '/api/thong-bao',
      '/api/auth/logout',
      '/api/auth/login',
    ]) {
      const res = middleware(
        req(path, { method: 'POST', headers: { origin: `http://${HOST}` } }),
      );
      expect(res.headers.get('x-middleware-next'), path).toBe('1');
    }
  });

  it('POST /api/auth/login Origin lệch -> 403 (login CSRF), GET SSO giữ nguyên', () => {
    const login = middleware(
      req('/api/auth/login', { method: 'POST', headers: { origin: 'http://evil.example' } }),
    );
    expect(login.status).toBe(403);
    // Điều hướng GET adopt/return-home không mang Origin: không chặn.
    for (const path of ['/api/auth/sso-adopt?next=/', '/api/auth/return-sso-home', '/api/base?action=X_Y']) {
      const res = middleware(req(path));
      expect(res.headers.get('x-middleware-next'), path).toBe('1');
    }
  });
});
