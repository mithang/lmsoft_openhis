import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { GET, HEAD } from '@/app/api/legacy-redirect/route';
import {
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
} from '@/lib/legacy-route-redirects';

/**
 * dot-2555 review86 slice1 (X-01 wire-host): 307 legacy đúng đích/
 * no-store nhưng Location trên wire bị Next standalone viết lại thành
 * `localhost` (live r83/r85 FAIL — browser rời 127.0.0.1, mất cookie
 * SSO/BFF host-bound), kể cả Location tuyệt đối dựng từ
 * NEXT_PUBLIC_APP_URL (dot-2549). Location tương đối từ middleware
 * thì 500 ERR_INVALID_URL (r81). Tiền lệ PASS live: route handler
 * sso-adopt trả 302 Location tương đối.
 *
 * Fix: middleware REWRITE nội bộ tới /api/legacy-redirect mang
 * pathname gốc qua header x-legacy-path (ghi đè header client);
 * handler re-resolve từ bảng legacy đã validate rồi trả 307 Location
 * TƯƠNG ĐỐI + no-store. Không query dest tự do, không tin
 * Host/forwarded/config — không open-redirect, không phụ thuộc host.
 */

function mw(path: string, init: { method?: string; headers?: Record<string, string>; url?: string } = {}) {
  return middleware(
    new NextRequest(init.url ?? `http://127.0.0.1:3533${path}`, {
      method: init.method ?? 'GET',
      headers: init.headers,
    }),
  );
}

function handlerReq(legacyPath: string | null, init: { method?: string; query?: string } = {}) {
  const headers: Record<string, string> = {};
  if (legacyPath !== null) headers[LEGACY_REDIRECT_HEADER] = legacyPath;
  return new NextRequest(
    `http://localhost:3533${LEGACY_REDIRECT_PATH}${init.query ?? ''}`,
    { method: init.method ?? 'GET', headers },
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot-2555 X-01: middleware rewrite nội bộ, không sinh Location', () => {
  it('regression r83/r85: Host localhost + forwarded lạ + query gốc -> rewrite handler, không Location wire', () => {
    const res = mw('/Sys/Duty/Index?keyValue=abc', {
      url: 'http://localhost:3533/Sys/Duty/Index?keyValue=abc',
      headers: {
        host: 'localhost:3533',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-proto': 'https',
        // Header giả của client phải bị middleware ghi đè bằng path thật.
        [LEGACY_REDIRECT_HEADER]: '/User/Index',
      },
    });
    expect(res.status).not.toBe(307);
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(LEGACY_REDIRECT_PATH);
    expect(
      res.headers.get(`x-middleware-request-${LEGACY_REDIRECT_HEADER}`),
    ).toBe('/Sys/Duty/Index');
  });

  it('không phụ thuộc NEXT_PUBLIC_APP_URL: config thiếu/hỏng vẫn rewrite (hết fail-closed oan dot-2549)', () => {
    for (const config of [undefined, '', 'http://evil.example', 'không-phải-url']) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', config ?? '');
      const res = mw('/Department/Index', { headers: { host: 'localhost:3533' } });
      expect(res.headers.get('x-middleware-rewrite'), JSON.stringify(config)).toContain(
        LEGACY_REDIRECT_PATH,
      );
      expect(res.headers.get('location'), JSON.stringify(config)).toBeNull();
      vi.unstubAllEnvs();
    }
  });

  it('chỉ GET/HEAD: POST legacy không rewrite handler, không Location', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = mw('/User/Index', { method });
      expect(res.headers.get('x-middleware-rewrite') ?? '', method).not.toContain(
        LEGACY_REDIRECT_PATH,
      );
      expect(res.headers.get('location'), method).toBeNull();
    }
    const head = mw('/User/Index', { method: 'HEAD' });
    expect(head.headers.get('x-middleware-rewrite')).toContain(LEGACY_REDIRECT_PATH);
  });

  it('ngoài bảng mapping: khách chỉ qua handler ở nhánh khách 307 /login (dot-3054), không đích legacy', () => {
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const res = mw(path);
      expect(res.headers.get('x-middleware-rewrite') ?? '', path).toContain(
        LEGACY_REDIRECT_PATH,
      );
      // Nhánh khách: x-legacy-path rỗng tường minh, đích gốc ở
      // x-guest-login-next — handler không cấp đích legacy nào.
      expect(
        res.headers.get(`x-middleware-request-${LEGACY_REDIRECT_HEADER}`),
        path,
      ).toBe('');
      expect(
        res.headers.get('x-middleware-request-x-guest-login-next'),
        path,
      ).toBe(path);
      expect(res.headers.get('location'), path).toBeNull();
    }
  });

  it('route handler exempt session exact-match; biến thể prefix/suffix vẫn bị guard', () => {
    const ok = mw(LEGACY_REDIRECT_PATH);
    expect(ok.status).toBe(200);
    expect(ok.headers.get('x-middleware-rewrite')).toBeNull();
    for (const path of [`${LEGACY_REDIRECT_PATH}/`, `${LEGACY_REDIRECT_PATH}/extra`, `${LEGACY_REDIRECT_PATH}x`]) {
      const res = mw(path);
      expect(res.status, path).toBe(401);
    }
  });

  it('CSRF không vỡ: POST cross-origin tới handler bị 403 trước exempt', () => {
    const res = mw(LEGACY_REDIRECT_PATH, {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
    });
    expect(res.status).toBe(403);
  });
});

describe('dot-2555 X-01: handler trả 307 Location tương đối + no-store', () => {
  it('GET khớp bảng -> 307 tương đối đúng đích, browser tự giữ host 127.0.0.1', async () => {
    const res = await GET(handlerReq('/Sys/Duty/Index'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('/to-chuc/chuc-vu');
    expect(res.headers.get('cache-control')).toContain('no-store');
    // Tương đối giải theo origin browser thật, không localhost wire.
    expect(new URL(res.headers.get('location') as string, 'http://127.0.0.1:3533').href).toBe(
      'http://127.0.0.1:3533/to-chuc/chuc-vu',
    );
  });

  it('HEAD + đích / + /login + alias Index + hoa/thường MVC', async () => {
    const head = await HEAD(handlerReq('/User/Index', { method: 'HEAD' }));
    expect(head.status).toBe(307);
    expect(head.headers.get('location')).toBe('/to-chuc/nguoi-dung');

    expect((await GET(handlerReq('/Home/Index'))).headers.get('location')).toBe('/');
    expect((await GET(handlerReq('/Login/Index'))).headers.get('location')).toBe('/login');
    expect((await GET(handlerReq('/Duty'))).headers.get('location')).toBe('/to-chuc/chuc-vu');
    expect((await GET(handlerReq('/sys/duty/index'))).headers.get('location')).toBe(
      '/to-chuc/chuc-vu',
    );
  });

  it('không open-redirect: query dest tự do bị bỏ, đích chỉ từ bảng', async () => {
    const res = await GET(
      handlerReq('/Sys/Duty/Index', { query: '?dest=https://evil.example&next=//evil.example' }),
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('header thiếu/ngoài bảng/độc -> 404 không Location (gọi thẳng handler cũng fail-closed)', async () => {
    for (const legacyPath of [
      null,
      '',
      '/SysMedicine/Form',
      '/Demo/Index',
      '//evil.example/x',
      'https://evil.example/x',
      '/\\evil.example',
      '/User/Index/extra',
      '/User/%49ndex',
    ]) {
      const res = await GET(handlerReq(legacyPath));
      expect(res.status, JSON.stringify(legacyPath)).toBe(404);
      expect(res.headers.get('location'), JSON.stringify(legacyPath)).toBeNull();
    }
  });
});
