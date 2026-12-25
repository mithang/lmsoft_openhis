import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { GET, HEAD } from '@/app/api/legacy-redirect/route';
import {
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
} from '@/lib/legacy-route-redirects';

/**
 * dot-2549 review84 slice1 (X-01 fix, defect live r83): Location
 * `http://localhost:3533/...` đẩy browser rời 127.0.0.1, mất cookie
 * host-bound. dot-2549 dựng origin từ NEXT_PUBLIC_APP_URL, nhưng live
 * r85 chứng minh standalone vẫn viết lại host thành localhost trên
 * wire. dot-2555 chốt: middleware rewrite nội bộ tới
 * /api/legacy-redirect (header x-legacy-path), handler re-resolve từ
 * bảng legacy rồi trả 307 Location TƯƠNG ĐỐI + no-store — không
 * Host/forwarded/config nào quyết định đích. Test này cập nhật theo
 * hợp đồng dot-2555, giữ assert an toàn: header lạ/config hỏng không
 * đổi đích, chỉ GET/HEAD, ngoài bảng fail-closed, không
 * open-redirect.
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

describe('dot-2549 X-01: đích tương đối từ bảng, không từ Host/config (dot-2555)', () => {
  it('regression r83/r85: Host localhost + forwarded lạ vẫn đích tương đối đúng bảng', async () => {
    const { res, handlerRes } = await legacyFlow(
      '/Sys/Duty/Index?keyValue=abc',
      {
        host: 'localhost:3533',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-proto': 'https',
      },
      { url: 'http://localhost:3533/Sys/Duty/Index?keyValue=abc' },
    );
    expect(res.headers.get('location')).toBeNull();
    expect(handlerRes?.status).toBe(307);
    expect(handlerRes?.headers.get('cache-control')).toContain('no-store');
    expect(handlerRes?.headers.get('location')).toBe('/to-chuc/chuc-vu');
  });

  it('HEAD + đích / và /login tương đối, không vòng lặp', async () => {
    const head = await legacyFlow(
      '/User/Index',
      { host: 'localhost:3533' },
      { method: 'HEAD', url: 'http://localhost:3533/User/Index' },
    );
    expect(head.handlerRes?.status).toBe(307);
    expect(head.handlerRes?.headers.get('location')).toBe('/to-chuc/nguoi-dung');

    const home = await legacyFlow('/Home/Index', { host: 'localhost:3533' });
    expect(home.handlerRes?.headers.get('location')).toBe('/');

    const login = await legacyFlow('/Login/Index', { host: 'localhost:3533' });
    expect(login.handlerRes?.headers.get('location')).toBe('/login');
  });

  it('config https domain bệnh viện không còn quyết định scheme/host đích', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.benhvien.example.vn:8443');
    const { handlerRes } = await legacyFlow(
      '/Department/Index',
      { host: 'localhost:3533', 'x-forwarded-proto': 'http' },
      { url: 'http://localhost:3533/Department/Index' },
    );
    expect(handlerRes?.status).toBe(307);
    expect(handlerRes?.headers.get('location')).toBe('/to-chuc/khoa-phong');
  });

  it('config hợp lệ mọi dạng đều cho cùng đích tương đối', async () => {
    for (const config of [
      'http://127.0.0.1:3533/',
      'http://his.example.vn:80',
      'https://his.example.vn:443',
      'http://[::1]:3533',
      'http://hisserver:3533',
    ]) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', config);
      const { handlerRes } = await legacyFlow('/Sys/Duty/Index', {
        host: 'localhost:3533',
      });
      expect(handlerRes?.headers.get('location'), config).toBe('/to-chuc/chuc-vu');
      vi.unstubAllEnvs();
    }
  });

  it('config thiếu/hỏng không chặn redirect, không Location lạ, không 500', async () => {
    const badConfigs: Array<string | undefined> = [
      undefined,
      '',
      '   ',
      '127.0.0.1:3533',
      '//evil.example',
      'ftp://127.0.0.1:3533',
      'javascript:alert(1)',
      'http://user@127.0.0.1:3533',
      'http://127.0.0.1:3533/path',
      'http://127.0.0.1:0',
      'http://2130706433',
      'http://evil%2eexample',
      'http://[0:0:0:0:0:0:0:1]:3533',
    ];
    for (const config of badConfigs) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', config ?? '');
      const { handlerRes } = await legacyFlow('/Sys/Duty/Index', {
        host: '127.0.0.1:3533',
      });
      expect(handlerRes?.status, JSON.stringify(config)).toBe(307);
      expect(handlerRes?.headers.get('location'), JSON.stringify(config)).toBe(
        '/to-chuc/chuc-vu',
      );
      vi.unstubAllEnvs();
    }
  });

  it('đích không phải path nội bộ trong bảng -> handler 404, không open-redirect', async () => {
    for (const legacyPath of [
      '//evil.example/x',
      'https://evil.example/x',
      '/\\evil.example',
      '/to-chuc?next=//evil.example',
      'to-chuc',
      '',
    ]) {
      const res = await GET(
        new NextRequest(`http://localhost:3533${LEGACY_REDIRECT_PATH}`, {
          headers: { [LEGACY_REDIRECT_HEADER]: legacyPath },
        }),
      );
      expect(res.status, legacyPath).toBe(404);
      expect(res.headers.get('location'), legacyPath).toBeNull();
    }
  });

  it('chỉ GET/HEAD + ngoài bảng mapping vẫn fail-closed', async () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const { res, handlerRes } = await legacyFlow(
        '/User/Index',
        { host: 'localhost:3533' },
        { method },
      );
      expect(handlerRes, method).toBeNull();
      expect(res.headers.get('location'), method).toBeNull();
    }
    for (const path of ['/SysMedicine/Form', '/Demo/Index', '/User/SubmitForm']) {
      const { res, handlerRes } = await legacyFlow(path, { host: 'localhost:3533' });
      expect(handlerRes, path).toBeNull();
      expect(res.headers.get('location'), path).toBeNull();
    }
  });
});
