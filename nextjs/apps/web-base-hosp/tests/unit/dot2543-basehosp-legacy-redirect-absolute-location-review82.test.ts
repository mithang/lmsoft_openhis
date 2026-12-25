import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';

/**
 * dot-2543 review82 slice1 (X-01 fix): defect live r81 — legacy URL hợp
 * lệ trả 500 vì middleware đặt Location TƯƠNG ĐỐI, Next standalone
 * parse `new URL(location)` không có base -> ERR_INVALID_URL.
 *
 * Fix: Location TUYỆT ĐỐI dựng từ Host header của chính request (giữ
 * 127.0.0.1, cookie SSO host-bound không vỡ — N-01), KHÔNG tin
 * x-forwarded-host, Host hỏng/thiếu -> fail-closed không redirect
 * (rơi về luồng session/404 cũ, không 500, không open-redirect).
 * Giữ nguyên 307 + no-store, chỉ GET/HEAD, bảng mapping dot-2537.
 */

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

describe('dot-2543 X-01: Location tuyệt đối từ Host đã validate', () => {
  it('GET: 307 + no-store, Location tuyệt đối giữ 127.0.0.1, standalone parse được', () => {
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

  it('Host hostname/cổng hợp lệ + scheme https của request được giữ nguyên', () => {
    const res = legacyRequest(
      '/Department/Index',
      { host: 'his.benhvien.example.vn:8443' },
      { url: 'https://localhost/Department/Index' },
    );
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'https://his.benhvien.example.vn:8443/to-chuc/khoa-phong',
    );
  });

  it('cổng mặc định tường minh (http:80/https:443) chuẩn hóa bỏ cổng, vẫn redirect', () => {
    const http = legacyRequest('/Duty/Index', { host: 'his.example.vn:80' });
    expect(http.headers.get('location')).toBe(
      'http://his.example.vn/to-chuc/chuc-vu',
    );
    const https = legacyRequest(
      '/Duty/Index',
      { host: 'his.example.vn:443' },
      { url: 'https://localhost/Duty/Index' },
    );
    expect(https.headers.get('location')).toBe(
      'https://his.example.vn/to-chuc/chuc-vu',
    );
  });

  it('IPv6 canonical + hostname một nhãn intranet hợp lệ', () => {
    const v6 = legacyRequest('/Duty/Index', { host: '[::1]:3533' });
    expect(v6.headers.get('location')).toBe(
      'http://[::1]:3533/to-chuc/chuc-vu',
    );
    const intranet = legacyRequest('/Duty/Index', { host: 'hisserver:3533' });
    expect(intranet.headers.get('location')).toBe(
      'http://hisserver:3533/to-chuc/chuc-vu',
    );
  });

  it('không tin x-forwarded-host lạ: chỉ Host của request quyết định đích', () => {
    const res = legacyRequest('/Sys/Duty/Index', {
      host: '127.0.0.1:3533',
      'x-forwarded-host': 'evil.example',
      'x-forwarded-proto': 'https',
    });
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://127.0.0.1:3533/to-chuc/chuc-vu',
    );
  });

  it('Host thiếu/hỏng/giả -> fail-closed: không redirect, không Location lạ', () => {
    const badHosts: Array<Record<string, string>> = [
      {}, // thiếu Host (NextRequest không tự sinh host header)
      { host: '' },
      { host: 'evil.example/path' },
      { host: 'user@evil.example' },
      { host: 'evil.example@127.0.0.1:3533' },
      { host: '//evil.example' },
      { host: 'evil.example\\@127.0.0.1' },
      { host: '127.0.0.1:3533, evil.example' },
      { host: '127.0.0.1:0' },
      { host: '127.0.0.1:65536' },
      { host: '127.0.0.1:03533' }, // cổng leading-zero: URL parser chuẩn hóa khác
      { host: '127.0.0.1:abc' },
      { host: '2130706433' }, // số nguyên -> URL parser đổi thành 127.0.0.1
      { host: '127.000.0.1' }, // octet leading-zero mơ hồ
      { host: '999.0.0.1' },
      { host: 'evil%2eexample' },
      { host: 'a_b.example' },
      { host: 'example..vn' },
      { host: '-bad-.example.vn' },
      { host: '[0:0:0:0:0:0:0:1]:3533' }, // IPv6 không canonical
      { host: '[::1' },
      { host: '::1' },
      { 'x-forwarded-host': 'evil.example' }, // chỉ forwarded, không Host
    ];
    for (const headers of badHosts) {
      const res = legacyRequest('/Sys/Duty/Index', headers);
      expect(res.status, JSON.stringify(headers)).not.toBe(307);
      expect(res.headers.get('location'), JSON.stringify(headers)).toBeNull();
    }
  });

  it('chỉ GET/HEAD: POST legacy vẫn không redirect dù Host hợp lệ', () => {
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

  it('ngoài bảng mapping vẫn fail-closed như dot-2537 (Host hợp lệ cũng không redirect)', () => {
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const res = legacyRequest(path, { host: '127.0.0.1:3533' });
      expect(res.status, path).not.toBe(307);
      expect(res.headers.get('location'), path).toBeNull();
    }
  });
});
