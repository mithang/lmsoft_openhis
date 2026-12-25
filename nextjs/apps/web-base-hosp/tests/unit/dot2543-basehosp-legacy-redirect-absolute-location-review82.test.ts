import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { GET, HEAD } from '@/app/api/legacy-redirect/route';
import {
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
} from '@/lib/legacy-route-redirects';

/**
 * dot-2543 review82 slice1 (X-01 fix): defect live r81 — legacy URL hợp
 * lệ trả 500 vì middleware đặt Location TƯƠNG ĐỐI, Next standalone
 * parse `new URL(location)` không có base -> ERR_INVALID_URL.
 * Lịch sử: dot-2543 dựng Location tuyệt đối từ Host, dot-2549 từ
 * NEXT_PUBLIC_APP_URL, nhưng live r83/r85 chứng minh standalone viết
 * lại host thành localhost trên wire bất kể nguồn (mất cookie
 * host-bound 127.0.0.1). dot-2555 chốt: middleware rewrite nội bộ
 * tới /api/legacy-redirect, handler trả 307 Location TƯƠNG ĐỐI
 * (mẫu sso-adopt PASS live). Test này cập nhật theo hợp đồng
 * dot-2555, giữ assert an toàn cũ: chỉ GET/HEAD, ngoài bảng
 * fail-closed, header/config lạ không đổi đích.
 */

async function legacyFlow(
  path: string,
  headers: Record<string, string>,
  init: { method?: string; url?: string } = {},
) {
  const method = init.method ?? 'GET';
  const res = middleware(
    new NextRequest(init.url ?? `http://127.0.0.1:3533${path}`, {
      method,
      headers,
    }),
  );
  const legacyPath = res.headers.get(
    `x-middleware-request-${LEGACY_REDIRECT_HEADER}`,
  );
  const handlerRes =
    res.headers.get('x-middleware-rewrite')?.includes(LEGACY_REDIRECT_PATH) &&
    legacyPath
      ? await (method === 'HEAD' ? HEAD : GET)(
          new NextRequest(`http://localhost:3533${LEGACY_REDIRECT_PATH}`, {
            method,
            headers: { [LEGACY_REDIRECT_HEADER]: legacyPath },
          }),
        )
      : null;
  return { res, handlerRes };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot-2543 X-01: rewrite handler + 307 tương đối (dot-2555)', () => {
  it('GET: middleware không Location, handler 307 + no-store tương đối giữ host browser', async () => {
    const { res, handlerRes } = await legacyFlow('/Sys/Duty/Index?keyValue=abc', {
      host: '127.0.0.1:3533',
    });
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(LEGACY_REDIRECT_PATH);
    expect(handlerRes?.status).toBe(307);
    expect(handlerRes?.headers.get('cache-control')).toContain('no-store');
    // Query gốc bị bỏ; tương đối giải theo origin browser 127.0.0.1.
    expect(handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
    expect(
      new URL(handlerRes?.headers.get('location') as string, 'http://127.0.0.1:3533')
        .pathname,
    ).toBe('/to-chuc/chuc-vu');
  });

  it('HEAD cũng redirect; đích / và /login không vòng lặp', async () => {
    const head = await legacyFlow(
      '/User/Index',
      { host: '127.0.0.1:3533' },
      { method: 'HEAD' },
    );
    expect(head.handlerRes?.status).toBe(307);
    expect(head.handlerRes?.headers.get('location')).toBe('/to-chuc/nguoi-dung');

    const home = await legacyFlow('/Home/Index', { host: '127.0.0.1:3533' });
    expect(home.handlerRes?.headers.get('location')).toBe('/');

    const login = await legacyFlow('/Login/Index', { host: '127.0.0.1:3533' });
    expect(login.handlerRes?.headers.get('location')).toBe('/login');
  });

  it('config hostname/cổng/scheme https không còn quyết định đích', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.benhvien.example.vn:8443');
    const { handlerRes } = await legacyFlow(
      '/Department/Index',
      { host: 'localhost:3533' },
      { url: 'http://localhost/Department/Index' },
    );
    expect(handlerRes?.status).toBe(307);
    expect(handlerRes?.headers.get('location')).toBe('/to-chuc/khoa-phong');
  });

  it('cổng mặc định tường minh trong config không ảnh hưởng đích tương đối', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://his.example.vn:80');
    const http = await legacyFlow('/Duty/Index', { host: 'localhost:3533' });
    expect(http.handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.example.vn:443');
    const https = await legacyFlow(
      '/Duty/Index',
      { host: 'localhost:3533' },
      { url: 'http://localhost/Duty/Index' },
    );
    expect(https.handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('config IPv6/intranet không ảnh hưởng đích tương đối', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://[::1]:3533');
    const v6 = await legacyFlow('/Duty/Index', { host: 'localhost:3533' });
    expect(v6.handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://hisserver:3533');
    const intranet = await legacyFlow('/Duty/Index', { host: 'localhost:3533' });
    expect(intranet.handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('không tin x-forwarded-host/-proto lạ: đích chỉ từ bảng', async () => {
    const { handlerRes } = await legacyFlow('/Sys/Duty/Index', {
      host: 'localhost:3533',
      'x-forwarded-host': 'evil.example',
      'x-forwarded-proto': 'https',
    });
    expect(handlerRes?.status).toBe(307);
    expect(handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('config thiếu/hỏng/giả không còn chặn redirect, cũng không đổi đích', async () => {
    const badConfigs = [
      '',
      'evil.example/path',
      'http://user@evil.example',
      '//evil.example',
      'http://127.0.0.1:0',
      'http://2130706433',
      'http://[0:0:0:0:0:0:0:1]:3533',
      'http://127.0.0.1:3533/path',
    ];
    for (const config of badConfigs) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', config);
      const { handlerRes } = await legacyFlow('/Sys/Duty/Index', {
        host: '127.0.0.1:3533',
        'x-forwarded-host': 'evil.example',
      });
      expect(handlerRes?.status, config).toBe(307);
      expect(handlerRes?.headers.get('location'), config).toBe('/to-chuc/chuc-vu');
      vi.unstubAllEnvs();
    }
  });

  it('chỉ GET/HEAD: POST legacy vẫn không redirect', async () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const { res, handlerRes } = await legacyFlow(
        '/User/Index',
        { host: '127.0.0.1:3533' },
        { method },
      );
      expect(handlerRes, method).toBeNull();
      expect(res.headers.get('location'), method).toBeNull();
    }
  });

  it('ngoài bảng mapping vẫn fail-closed như dot-2537', async () => {
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const { res, handlerRes } = await legacyFlow(path, { host: '127.0.0.1:3533' });
      expect(handlerRes, path).toBeNull();
      expect(res.headers.get('location'), path).toBeNull();
    }
  });
});
