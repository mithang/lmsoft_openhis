import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';
import { SSO_COOKIE } from '@/lib/cookies';

/**
 * dot-2855 review153 slice6 (X-04/X-09 session/BFF trust):
 * dot-2561 đã ép http + gỡ forwarded-* cho rewrite legacy-redirect
 * (defect live r87: X-Forwarded-Proto https -> req.url
 * https://localhost -> router coi external rewrite -> proxy TLS vào
 * standalone plain-HTTP -> 500 EPROTO). Audit r153: middleware còn
 * đúng 2 rewrite nội bộ chưa theo mẫu đó — sso-adopt (không cookie
 * BFF, có cookie SSO) và /login (không cookie nào). Sau reverse-
 * proxy TLS thật, forwarded-proto=https là bình thường, nên cả hai
 * đường vào đăng nhập đều 500 đúng lúc cần login/adopt nhất (X-04).
 * Mẫu số con đóng trọn: 3/3 rewrite nội bộ của middleware ép http,
 * gỡ forwarded-* khỏi hop nội bộ, đích vẫn cố định trong code
 * (không Host/forwarded/client chọn đích -> không open-redirect,
 * X-09). Handler sso-adopt/login không đọc forwarded-* (grep 0),
 * Secure cookie suy từ env (sessionCookieSecureAttr) nên gỡ không
 * đổi hành vi; Location tương đối của adopt giữ https/host cookie
 * phía browser như dot-2561.
 */

const HTTPS_STANDALONE = 'https://localhost:3533';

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

describe('dot-2855 X-04: rewrite sso-adopt không phụ thuộc forwarded-proto', () => {
  it('forwarded-proto https + cookie SSO -> rewrite http nội bộ, giữ x-adopt-next', () => {
    const res = mw('/to-chuc/nguoi-dung?tab=1', {
      url: `${HTTPS_STANDALONE}/to-chuc/nguoi-dung?tab=1`,
      headers: {
        host: '127.0.0.1:3533',
        'x-forwarded-proto': 'https',
        cookie: `${SSO_COOKIE}=zzfake-sso-key`,
        'x-adopt-next': 'https://evil.example/steal',
      },
    });
    const rewrite = res.headers.get('x-middleware-rewrite') ?? '';
    expect(rewrite.startsWith('http://localhost:3533/api/auth/sso-adopt')).toBe(true);
    expect(res.headers.get('location')).toBeNull();
    // Header client giả bị ghi đè bằng đích thật của request.
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBe(
      '/to-chuc/nguoi-dung?tab=1',
    );
  });

  it('gỡ forwarded-* khỏi hop adopt; forwarded host lạ không đổi đích', () => {
    const res = mw('/', {
      url: `${HTTPS_STANDALONE}/`,
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-port': '443',
        forwarded: 'proto=https;host=evil.example',
        cookie: `${SSO_COOKIE}=zzfake-sso-key`,
      },
    });
    expect(res.headers.get('x-middleware-rewrite') ?? '').toContain(
      'http://localhost:3533/api/auth/sso-adopt',
    );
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

  it('không forwarded (http trực tiếp) giữ nguyên rewrite adopt như cũ', () => {
    const res = mw('/to-chuc/khoa', {
      url: 'http://localhost:3533/to-chuc/khoa',
      headers: { cookie: `${SSO_COOKIE}=zzfake-sso-key` },
    });
    expect(res.headers.get('x-middleware-rewrite') ?? '').toContain(
      'http://localhost:3533/api/auth/sso-adopt',
    );
  });
});

describe('dot-2855 X-04: khách redirect /login qua handler không phụ thuộc forwarded-proto (dot-3054)', () => {
  it('forwarded-proto https + không cookie -> rewrite http handler khách, không Location ở middleware', () => {
    const res = mw('/to-chuc/nguoi-dung', {
      url: `${HTTPS_STANDALONE}/to-chuc/nguoi-dung`,
      headers: { host: '127.0.0.1:3533', 'x-forwarded-proto': 'https' },
    });
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'http://localhost:3533/api/legacy-redirect',
    );
    expect(res.headers.get('location')).toBeNull();
  });

  it('gỡ forwarded-* khỏi hop khách; cookie trắng vẫn coi như không cookie', () => {
    const res = mw('/', {
      url: `${HTTPS_STANDALONE}/`,
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'evil.example',
        forwarded: 'proto=https;host=evil.example',
        cookie: `${SSO_COOKIE}=%20%20`,
      },
    });
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'http://localhost:3533/api/legacy-redirect',
    );
    for (const name of ['x-forwarded-proto', 'x-forwarded-host', 'forwarded']) {
      expect(res.headers.get(`x-middleware-request-${name}`), name).toBeNull();
    }
  });

  it('không forwarded vẫn rewrite http handler khách như cũ', () => {
    const res = mw('/', { url: 'http://localhost:3533/' });
    expect(res.headers.get('x-middleware-rewrite')).toBe(
      'http://localhost:3533/api/legacy-redirect',
    );
  });
});

describe('dot-2855 mẫu số 3/3: mọi rewrite nội bộ qua helper ép http', () => {
  it('middleware không còn NextResponse.rewrite trực tiếp ngoài helper', () => {
    const src = readFileSync(join(process.cwd(), 'src/middleware.ts'), 'utf8');
    const direct = src.match(/NextResponse\.rewrite\(/g) ?? [];
    // Chỉ 1 chỗ duy nhất trong helper internalRewrite; mọi đích
    // đều gọi helper. Kỳ vọng cũ 3 đã cũ trên base e3c060def
    // (đếm thật 14 sau dot-2962/2997 thêm nhánh legacy/slash);
    // dot-3054 thêm nhánh khách GET/HEAD -> 15.
    expect(direct).toHaveLength(1);
    expect(src.match(/internalRewrite\(\s*req,/g) ?? []).toHaveLength(15);
  });
});
