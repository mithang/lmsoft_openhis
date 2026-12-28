import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';
import { GET, HEAD } from '@/app/api/legacy-redirect/route';
import {
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
} from '@/lib/legacy-route-redirects';

/**
 * dot-2561 review88 slice1 (X-01 forwarded-proto, defect live r87):
 * dot-2555 rewrite nội bộ /api/legacy-redirect trả 307 Location tương
 * đối PASS, nhưng request kèm `X-Forwarded-Proto: https` -> 500,
 * log standalone `Failed to proxy https://localhost:3533/
 * api/legacy-redirect ... EPROTO`.
 *
 * Cơ chế Next 15.5 standalone (đọc source next/dist): resolve-routes
 * suy protocol từ x-forwarded-proto cho initUrl
 * (https://127.0.0.1:3533, hostname --hostname), còn req.url trong
 * middleware dựng từ initProtocol + fetchHostname||localhost nên
 * thành https://localhost:3533/... Rewrite `new URL(path, req.url)`
 * thừa hưởng https + host localhost lệch origin initUrl ->
 * getRelativeURL không rút gọn được -> router coi là external rewrite
 * -> proxyRequest TLS vào chính server plain-HTTP -> EPROTO 500.
 * Không forwarded-proto thì proxy http://localhost tình cờ chạy.
 *
 * Sau reverse-proxy TLS thật, forwarded-proto=https là bình thường
 * nên đây là defect thật. Fix senior approve: rewrite nội bộ ép
 * protocol http (standalone/run-next-portal là plain-HTTP sau proxy
 * TLS; đích Location tương đối nên browser/proxy vẫn giữ https +
 * host cookie bên ngoài) và gỡ forwarded-* khỏi hop nội bộ để hop
 * hai không tự nhận là TLS. Đích vẫn chỉ từ bảng legacy, handler
 * 307/no-store GET/HEAD, ngoài bảng 404 fail-closed như dot-2555.
 */

function mw(
  path: string,
  init: { method?: string; headers?: Record<string, string>; url?: string } = {},
) {
  return middleware(
    new NextRequest(init.url ?? `http://127.0.0.1:3533${path}`, {
      method: init.method ?? 'GET',
      headers: init.headers,
    }),
  );
}

// req.url như Next standalone dựng khi có X-Forwarded-Proto: https
// (initProtocol=https, host localhost — N-01), không phải URL browser.
const HTTPS_STANDALONE = 'https://localhost:3533';

describe('dot-2561 X-01: rewrite nội bộ không phụ thuộc forwarded-proto', () => {
  it('regression r87: forwarded-proto https -> rewrite http nội bộ, không https proxy EPROTO', () => {
    const res = mw('/Sys/Duty/Index?keyValue=abc', {
      url: `${HTTPS_STANDALONE}/Sys/Duty/Index?keyValue=abc`,
      headers: {
        host: '127.0.0.1:3533',
        'x-forwarded-proto': 'https',
        [LEGACY_REDIRECT_HEADER]: '/User/Index',
      },
    });
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      `http://localhost:3533${LEGACY_REDIRECT_PATH}`,
    );
    expect(res.headers.get('location')).toBeNull();
    expect(
      res.headers.get(`x-middleware-request-${LEGACY_REDIRECT_HEADER}`),
    ).toBe('/Sys/Duty/Index');
  });

  it('forwarded host/proto lạ + RFC7239 Forwarded: vẫn http nội bộ, không open-redirect', () => {
    const cases: Record<string, string>[] = [
      { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https' },
      { 'x-forwarded-proto': 'https, http', 'x-forwarded-port': '443' },
      { forwarded: 'for=203.0.113.7;proto=https;host=evil.example' },
    ];
    for (const headers of cases) {
      const res = mw('/Department/Index', {
        url: `${HTTPS_STANDALONE}/Department/Index`,
        headers,
      });
      expect(res.headers.get('x-middleware-rewrite'), JSON.stringify(headers)).toBe(
        `http://localhost:3533${LEGACY_REDIRECT_PATH}`,
      );
      expect(res.headers.get('location'), JSON.stringify(headers)).toBeNull();
    }
  });

  it('gỡ forwarded-* khỏi hop nội bộ: hop hai không tự nhận TLS/host lạ', () => {
    const res = mw('/User/Index', {
      url: `${HTTPS_STANDALONE}/User/Index`,
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-port': '443',
        forwarded: 'proto=https;host=evil.example',
      },
    });
    for (const name of [
      'x-forwarded-proto',
      'x-forwarded-host',
      'x-forwarded-port',
      'forwarded',
    ]) {
      expect(res.headers.get(`x-middleware-request-${name}`), name).toBeNull();
      expect(
        (res.headers.get('x-middleware-override-headers') ?? '').split(','),
        name,
      ).not.toContain(name);
    }
  });

  it('không forwarded (http trực tiếp) giữ nguyên rewrite http như r87 PASS', () => {
    const res = mw('/User/Index', { url: 'http://localhost:3533/User/Index' });
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      `http://localhost:3533${LEGACY_REDIRECT_PATH}`,
    );
  });

  it('HEAD forwarded https vẫn rewrite http; method ghi + ngoài bảng fail-closed', () => {
    const head = mw('/User/Index', {
      method: 'HEAD',
      url: `${HTTPS_STANDALONE}/User/Index`,
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(head.headers.get('x-middleware-rewrite')).toBe(
      `http://localhost:3533${LEGACY_REDIRECT_PATH}`,
    );
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = mw('/User/Index', {
        method,
        url: `${HTTPS_STANDALONE}/User/Index`,
        headers: { 'x-forwarded-proto': 'https' },
      });
      expect(res.headers.get('x-middleware-rewrite') ?? '', method).not.toContain(
        LEGACY_REDIRECT_PATH,
      );
      expect(res.headers.get('location'), method).toBeNull();
    }
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const res = mw(path, {
        url: `${HTTPS_STANDALONE}${path}`,
        headers: { 'x-forwarded-proto': 'https' },
      });
      // dot-3054: khách ngoài bảng qua handler ở nhánh khách (307
      // /login?next) — rewrite nội bộ vẫn ép http, không đích legacy.
      expect(res.headers.get('x-middleware-rewrite') ?? '', path).toBe(
        `http://localhost:3533${LEGACY_REDIRECT_PATH}`,
      );
      expect(
        res.headers.get('x-middleware-request-x-guest-login-next'),
        path,
      ).toBe(path);
    }
  });
});

describe('dot-2561 X-01: handler giữ 307 tương đối/no-store sau proxy TLS', () => {
  function handlerReq(
    legacyPath: string | null,
    init: { method?: string; query?: string } = {},
  ) {
    const headers: Record<string, string> = {
      'x-forwarded-proto': 'https',
      'x-forwarded-host': 'his.benhvien.example',
    };
    if (legacyPath !== null) headers[LEGACY_REDIRECT_HEADER] = legacyPath;
    return new NextRequest(`${HTTPS_STANDALONE}${LEGACY_REDIRECT_PATH}${init.query ?? ''}`, {
      method: init.method ?? 'GET',
      headers,
    });
  }

  it('GET/HEAD khớp bảng -> 307 Location tương đối (giữ https + host cookie bên ngoài)', async () => {
    const res = await GET(handlerReq('/Sys/Duty/Index'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('/to-chuc/chuc-vu');
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(
      new URL(res.headers.get('location') as string, 'https://his.benhvien.example').href,
    ).toBe('https://his.benhvien.example/to-chuc/chuc-vu');

    const head = await HEAD(handlerReq('/User/Index', { method: 'HEAD' }));
    expect(head.status).toBe(307);
    expect(head.headers.get('location')).toBe('/to-chuc/nguoi-dung');
    expect(head.headers.get('cache-control')).toContain('no-store');
  });

  it('query dest tự do bị bỏ; ngoài bảng/thiếu header -> 404 không Location', async () => {
    const res = await GET(
      handlerReq('/Sys/Duty/Index', { query: '?dest=https://evil.example&next=//evil.example' }),
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('/to-chuc/chuc-vu');
    for (const legacyPath of [null, '', '/SysMedicine/Form', '//evil.example/x']) {
      const notFound = await GET(handlerReq(legacyPath));
      expect(notFound.status, JSON.stringify(legacyPath)).toBe(404);
      expect(notFound.headers.get('location'), JSON.stringify(legacyPath)).toBeNull();
      expect(notFound.headers.get('cache-control')).toContain('no-store');
    }
  });
});
