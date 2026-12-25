import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';

/**
 * dot-2543 review82 slice1 (X-01 fix): defect live r81 — legacy URL hợp
 * lệ trả 500 vì middleware đặt Location TƯƠNG ĐỐI, Next standalone
 * parse `new URL(location)` không có base -> ERR_INVALID_URL.
 * Fix gốc: Location TUYỆT ĐỐI. Bản dot-2543 dựng origin từ Host
 * header, nhưng live r83 (dot-2549) chứng minh standalone suy diễn
 * Host middleware thấy thành localhost bất kể browser (N-01), nên
 * origin nay chỉ từ cấu hình NEXT_PUBLIC_APP_URL đã validate chặt;
 * test này cập nhật theo hợp đồng dot-2549, regression host-suy-diễn
 * khóa riêng ở dot2549-...-review84.test.ts.
 * Giữ nguyên 307 + no-store, chỉ GET/HEAD, bảng mapping dot-2537.
 */

const CONFIG_ORIGIN = 'http://127.0.0.1:3533';

/** Mô phỏng đúng chỗ standalone vỡ: parse Location không base. */
function standaloneParseLocation(res: Response): URL {
  const location = res.headers.get('location');
  expect(location).not.toBeNull();
  return new URL(location as string);
}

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

describe('dot-2543 X-01: Location tuyệt đối từ public origin cấu hình (dot-2549)', () => {
  it('GET: 307 + no-store, Location tuyệt đối giữ 127.0.0.1, standalone parse được', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    const res = legacyRequest('/Sys/Duty/Index?keyValue=abc', {
      host: '127.0.0.1:3533',
    });
    expect(res.status).toBe(307);
    expect(res.headers.get('cache-control')).toContain('no-store');
    // Điểm vỡ r81: new URL(location) không base không còn throw
    // (trên base Location tương đối -> ERR_INVALID_URL tại đây).
    expect(standaloneParseLocation(res).pathname).toBe('/to-chuc/chuc-vu');
    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3533/to-chuc/chuc-vu',
    );
  });

  it('HEAD cũng redirect tuyệt đối; đích / và /login không vòng lặp', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    const head = legacyRequest(
      '/User/Index',
      { host: '127.0.0.1:3533' },
      { method: 'HEAD' },
    );
    expect(head.status).toBe(307);
    expect(head.headers.get('location')).toBe(
      'http://127.0.0.1:3533/to-chuc/nguoi-dung',
    );

    const home = legacyRequest('/Home/Index', { host: '127.0.0.1:3533' });
    expect(home.headers.get('location')).toBe('http://127.0.0.1:3533/');

    const login = legacyRequest('/Login/Index', { host: '127.0.0.1:3533' });
    expect(login.headers.get('location')).toBe('http://127.0.0.1:3533/login');
  });

  it('config hostname/cổng/scheme https được giữ nguyên, Host request không quyết định', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.benhvien.example.vn:8443');
    const res = legacyRequest(
      '/Department/Index',
      { host: 'localhost:3533' },
      { url: 'http://localhost/Department/Index' },
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'https://his.benhvien.example.vn:8443/to-chuc/khoa-phong',
    );
  });

  it('cổng mặc định tường minh trong config (http:80/https:443) chuẩn hóa bỏ cổng, vẫn redirect', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://his.example.vn:80');
    const http = legacyRequest('/Duty/Index', { host: 'localhost:3533' });
    expect(http.headers.get('location')).toBe(
      'http://his.example.vn/to-chuc/chuc-vu',
    );
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.example.vn:443');
    const https = legacyRequest(
      '/Duty/Index',
      { host: 'localhost:3533' },
      { url: 'http://localhost/Duty/Index' },
    );
    expect(https.headers.get('location')).toBe(
      'https://his.example.vn/to-chuc/chuc-vu',
    );
  });

  it('config IPv6 canonical + hostname một nhãn intranet hợp lệ', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://[::1]:3533');
    const v6 = legacyRequest('/Duty/Index', { host: 'localhost:3533' });
    expect(v6.headers.get('location')).toBe(
      'http://[::1]:3533/to-chuc/chuc-vu',
    );
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://hisserver:3533');
    const intranet = legacyRequest('/Duty/Index', { host: 'localhost:3533' });
    expect(intranet.headers.get('location')).toBe(
      'http://hisserver:3533/to-chuc/chuc-vu',
    );
  });

  it('không tin x-forwarded-host/-proto lạ: chỉ config quyết định đích', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    const res = legacyRequest('/Sys/Duty/Index', {
      host: 'localhost:3533',
      'x-forwarded-host': 'evil.example',
      'x-forwarded-proto': 'https',
    });
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3533/to-chuc/chuc-vu',
    );
  });

  it('config thiếu/hỏng/giả -> fail-closed: không redirect, không Location lạ', () => {
    const badConfigs = [
      '',
      'evil.example/path',
      'http://user@evil.example',
      'http://evil.example@127.0.0.1:3533',
      '//evil.example',
      'http://evil.example\\@127.0.0.1',
      'http://127.0.0.1:3533, evil.example',
      'http://127.0.0.1:0',
      'http://127.0.0.1:65536',
      'http://127.0.0.1:03533', // cổng leading-zero: URL parser chuẩn hóa khác
      'http://127.0.0.1:abc',
      'http://2130706433', // số nguyên -> URL parser đổi thành 127.0.0.1
      'http://127.000.0.1', // octet leading-zero mơ hồ
      'http://999.0.0.1',
      'http://evil%2eexample',
      'http://a_b.example',
      'http://example..vn',
      'http://-bad-.example.vn',
      'http://[0:0:0:0:0:0:0:1]:3533', // IPv6 không canonical
      'http://[::1',
      'http://::1',
      'http://127.0.0.1:3533/path', // không phải origin trần
    ];
    for (const config of badConfigs) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', config);
      const res = legacyRequest('/Sys/Duty/Index', {
        host: '127.0.0.1:3533',
        'x-forwarded-host': 'evil.example',
      });
      expect(res.status, config).not.toBe(307);
      expect(res.headers.get('location'), config).toBeNull();
      vi.unstubAllEnvs();
    }
  });

  it('chỉ GET/HEAD: POST legacy vẫn không redirect dù config hợp lệ', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = legacyRequest(
        '/User/Index',
        { host: '127.0.0.1:3533' },
        { method },
      );
      expect(res.status, method).not.toBe(307);
      expect(res.headers.get('location'), method).toBeNull();
    }
  });

  it('ngoài bảng mapping vẫn fail-closed như dot-2537 (config hợp lệ cũng không redirect)', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', CONFIG_ORIGIN);
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const res = legacyRequest(path, { host: '127.0.0.1:3533' });
      expect(res.status, path).not.toBe(307);
      expect(res.headers.get('location'), path).toBeNull();
    }
  });
});
