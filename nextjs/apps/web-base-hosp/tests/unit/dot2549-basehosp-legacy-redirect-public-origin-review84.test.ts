import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { buildLegacyRedirectLocation } from '@/lib/legacy-route-redirects';

/**
 * dot-2549 review84 slice1 (X-01 fix, defect live r83): hết 500, 307
 * đúng đích nhưng Location `http://localhost:3533/...` — Next
 * standalone suy diễn host `localhost` bất kể Host header thật của
 * browser (N-01), nên dot-2543 dựng Location từ `headers.get('host')`
 * vẫn nhận `localhost:3533`, đẩy browser rời 127.0.0.1 và mất cookie
 * SSO/BFF host-bound (trang đích hiện form đăng nhập). Đồng thời
 * `x-forwarded-proto: https` làm scheme Location thành https — trái
 * ý định không tin forwarded header.
 *
 * Fix: origin CHỈ từ cấu hình public origin hiện có của portal
 * (`NEXT_PUBLIC_APP_URL`, mặc định .env.local.example
 * http://127.0.0.1:3533) đã validate chặt là origin trần
 * http/https canonical; bỏ hẳn Host/x-forwarded-host/x-forwarded-
 * proto/protocol suy diễn của request. Config thiếu/hỏng ->
 * fail-closed không redirect (rơi về luồng session/404 cũ, không
 * 500, không open-redirect). Giữ 307 + no-store, chỉ GET/HEAD.
 */

const CONFIG_ORIGIN = 'http://127.0.0.1:3533';

function legacyRequest(
  path: string,
  headers: Record<string, string>,
  init: { method?: string; url?: string } = {},
) {
  return middleware(
    new NextRequest(init.url ?? `http://127.0.0.1:3533${path}`, {
      method: init.method ?? 'GET',
      headers,
    }),
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot-2549 X-01: Location từ NEXT_PUBLIC_APP_URL, không từ Host suy diễn', () => {
  it('regression r83: Host localhost (standalone suy diễn) + forwarded lạ vẫn về 127.0.0.1 config', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    const res = legacyRequest(
      '/Sys/Duty/Index?keyValue=abc',
      {
        // Đúng điều kiện live r83: middleware nhìn thấy host localhost
        // dù browser đang ở 127.0.0.1, kèm forwarded header lạ.
        host: 'localhost:3533',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-proto': 'https',
      },
      { url: 'http://localhost:3533/Sys/Duty/Index?keyValue=abc' },
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3533/to-chuc/chuc-vu',
    );
    // Standalone parse Location không base không throw (defect r81).
    expect(new URL(res.headers.get('location') as string).pathname).toBe(
      '/to-chuc/chuc-vu',
    );
  });

  it('HEAD + đích / và /login dùng đúng origin config, không vòng lặp', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    const head = legacyRequest(
      '/User/Index',
      { host: 'localhost:3533' },
      { method: 'HEAD', url: 'http://localhost:3533/User/Index' },
    );
    expect(head.status).toBe(307);
    expect(head.headers.get('location')).toBe(
      'http://127.0.0.1:3533/to-chuc/nguoi-dung',
    );

    const home = legacyRequest('/Home/Index', { host: 'localhost:3533' });
    expect(home.headers.get('location')).toBe('http://127.0.0.1:3533/');

    const login = legacyRequest('/Login/Index', { host: 'localhost:3533' });
    expect(login.headers.get('location')).toBe('http://127.0.0.1:3533/login');
  });

  it('config https domain bệnh viện: scheme/host/cổng config quyết định, Host request bị bỏ qua', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.benhvien.example.vn:8443');
    const res = legacyRequest(
      '/Department/Index',
      { host: 'localhost:3533', 'x-forwarded-proto': 'http' },
      { url: 'http://localhost:3533/Department/Index' },
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'https://his.benhvien.example.vn:8443/to-chuc/khoa-phong',
    );
  });

  it('config hợp lệ: slash cuối, cổng mặc định, IPv6 canonical, intranet một nhãn', () => {
    const cases: Array<[string, string]> = [
      ['http://127.0.0.1:3533/', 'http://127.0.0.1:3533/to-chuc/chuc-vu'],
      ['http://his.example.vn:80', 'http://his.example.vn/to-chuc/chuc-vu'],
      ['https://his.example.vn:443', 'https://his.example.vn/to-chuc/chuc-vu'],
      ['http://[::1]:3533', 'http://[::1]:3533/to-chuc/chuc-vu'],
      ['http://hisserver:3533', 'http://hisserver:3533/to-chuc/chuc-vu'],
    ];
    for (const [config, expected] of cases) {
      expect(buildLegacyRedirectLocation('/to-chuc/chuc-vu', config), config).toBe(
        expected,
      );
    }
  });

  it('config thiếu/hỏng -> fail-closed: không redirect, không Location lạ, không 500', () => {
    const badConfigs: Array<string | undefined> = [
      undefined,
      '',
      '   ',
      '127.0.0.1:3533', // thiếu scheme
      '//evil.example',
      'ftp://127.0.0.1:3533',
      'javascript:alert(1)',
      'http://user@127.0.0.1:3533',
      'http://127.0.0.1:3533@evil.example',
      'http://127.0.0.1:3533/path', // không phải origin trần
      'http://127.0.0.1:3533/?next=/x',
      'http://127.0.0.1:3533/#frag',
      'http://127.0.0.1:0',
      'http://127.0.0.1:65536',
      'http://127.0.0.1:03533', // cổng leading-zero
      'http://2130706433', // số nguyên -> parser đổi thành 127.0.0.1
      'http://127.000.0.1', // octet leading-zero
      'http://999.0.0.1',
      'http://evil%2eexample',
      'http://a_b.example',
      'http://example..vn',
      'http://-bad-.example.vn',
      'http://[0:0:0:0:0:0:0:1]:3533', // IPv6 không canonical
      'http://127.0.0.1:3533,evil.example',
      'http://127.0.0.1:3533\\@evil.example',
      ' http://127.0.0.1:3533/path ',
    ];
    for (const config of badConfigs) {
      expect(
        buildLegacyRedirectLocation('/to-chuc/chuc-vu', config),
        JSON.stringify(config),
      ).toBeNull();
      vi.stubEnv('NEXT_PUBLIC_APP_URL', config ?? '');
      const res = legacyRequest('/Sys/Duty/Index', {
        host: '127.0.0.1:3533',
      });
      expect(res.status, JSON.stringify(config)).not.toBe(307);
      expect(res.status, JSON.stringify(config)).not.toBe(500);
      expect(res.headers.get('location'), JSON.stringify(config)).toBeNull();
      vi.unstubAllEnvs();
    }
  });

  it('đích không phải path nội bộ -> null kể cả config hợp lệ (không open-redirect)', () => {
    for (const destination of [
      '//evil.example/x',
      'https://evil.example/x',
      '/\\evil.example',
      '/to-chuc?next=//evil.example',
      '/to-chuc#frag',
      'to-chuc',
      '',
    ]) {
      expect(
        buildLegacyRedirectLocation(destination, CONFIG_ORIGIN),
        destination,
      ).toBeNull();
    }
  });

  it('chỉ GET/HEAD + ngoài bảng mapping vẫn fail-closed dù config hợp lệ', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = legacyRequest(
        '/User/Index',
        { host: 'localhost:3533' },
        { method },
      );
      expect(res.status, method).not.toBe(307);
      expect(res.headers.get('location'), method).toBeNull();
    }
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const res = legacyRequest(path, { host: 'localhost:3533' });
      expect(res.status, path).not.toBe(307);
      expect(res.headers.get('location'), path).toBeNull();
    }
  });
});
