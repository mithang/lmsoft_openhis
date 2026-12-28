import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as legacyRedirectGET } from '@/app/api/legacy-redirect/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { buildDynamicMenu, displayMenuLabel } from '@/lib/dynamic-menu';
import { middleware } from '@/middleware';

/**
 * dot-3054 retest pilot vòng 95 + 98 (web-check live trên V2.2
 * `e190c5002`, báo cáo verify-demo-webcheck-report.md):
 *
 * Vòng 95 FAIL: khách chưa đăng nhập vào trang trong nhận 200 với
 * thân trang /login do middleware REWRITE (không lộ dữ liệu, BFF
 * 401) thay vì redirect — thanh địa chỉ vẫn hiện trang trong, tiêu
 * chí pilot "trang trong phải chặn" không đạt và deep link sau đăng
 * nhập bị mất (rewrite /login trần không mang next).
 * Senior tự approve: khách GET/HEAD trang trong -> middleware
 * rewrite nội bộ tới handler legacy-redirect (mẫu dot-2555: Location
 * do middleware sinh bị standalone viết lại host localhost, mất
 * cookie host-bound 127.0.0.1; handler trả 307 Location TƯƠNG ĐỐI
 * thì browser tự giải theo host hiện tại) mang đích gốc qua header
 * x-guest-login-next do middleware ghi đè; handler re-validate đích
 * bằng resolveAdoptTarget (chỉ path nội bộ, cắt access_token) rồi
 * 307 `/login?next=<đích>`. Method ghi tới page giữ rewrite /login
 * fail-closed như cũ (307 giữ method sẽ POST vào trang login).
 * Có cookie SSO vẫn sso-adopt, BFF khách vẫn 401, asset public
 * dot-3050 vẫn exempt.
 *
 * Vòng 98 FAIL: còn "Quan tri vien" (lời chào, tên DB) và nhóm
 * "NHA THUOC THUOC BAO TRI" không dấu trên trang chủ. dot-3043
 * (lời chào qua displayMenuLabel) + dot-3050 (mapping nhóm
 * Sys_Module 1111) đã merge vào base `e3c060def`; retest dưới đây
 * khóa cả hai nhãn ở đúng đường render trang chủ (greeting +
 * cây menu động) để xác nhận đóng, không sửa thêm.
 */
const ORIGIN = 'http://127.0.0.1:3533';
const appRoot = join(__dirname, '..', '..');

function req(
  path: string,
  init: { method?: string; cookie?: string; headers?: Record<string, string> } = {},
) {
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      host: '127.0.0.1:3533',
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.headers ?? {}),
    },
  });
}

const session = `${SESSION_COOKIE}=sess-1`;
const sso = `${SSO_COOKIE}=sso-1`;

function rewriteTarget(res: ReturnType<typeof middleware>): string | null {
  return res.headers.get('x-middleware-rewrite');
}

function guestNextHeader(res: ReturnType<typeof middleware>): string | null {
  return res.headers.get('x-middleware-request-x-guest-login-next');
}

/** Chạy trọn chuỗi middleware -> handler như wire thật (không mạng). */
function guestWire(path: string, init: Parameters<typeof req>[1] = {}) {
  const mw = middleware(req(path, init));
  const next = guestNextHeader(mw);
  const handlerRes =
    next === null
      ? null
      : legacyRedirectGET(
          req('/api/legacy-redirect', {
            headers: {
              'x-guest-login-next': next,
              'x-legacy-path':
                mw.headers.get('x-middleware-request-x-legacy-path') ?? '',
            },
          }),
        );
  return { mw, handlerRes };
}

describe('dot-3054 pilot 95: khách vào trang trong bị redirect /login kèm next', () => {
  it.each(['/', '/to-chuc', '/gioi-thieu', '/forbidden', '/thanh-toan/hang-muc-phi'])(
    'khách GET %s: rewrite nội bộ tới handler, handler 307 /login?next=%s',
    (path) => {
      const { mw, handlerRes } = guestWire(path);
      expect(rewriteTarget(mw)).toContain('/api/legacy-redirect');
      expect(rewriteTarget(mw)).not.toContain('/login');
      expect(guestNextHeader(mw)).toBe(path);
      expect(handlerRes?.status).toBe(307);
      expect(handlerRes?.headers.get('location')).toBe(
        `/login?next=${encodeURIComponent(path)}`,
      );
      expect(handlerRes?.headers.get('cache-control')).toBe('no-store');
    },
  );

  it('deep link kèm query được giữ trong next (trước đây mất khi rewrite /login trần)', () => {
    const { handlerRes } = guestWire('/to-chuc/khoa-phong?tu-khoa=cap+cuu');
    expect(handlerRes?.status).toBe(307);
    expect(handlerRes?.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/to-chuc/khoa-phong?tu-khoa=cap+cuu')}`,
    );
  });

  it('slash-cuối: next là canonical đã cắt access_token, không quay lại dạng slash', () => {
    const { mw, handlerRes } = guestWire('/to-chuc/?access_token=abc123');
    expect(guestNextHeader(mw)).toBe('/to-chuc');
    expect(handlerRes?.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/to-chuc')}`,
    );
    expect(handlerRes?.headers.get('location')).not.toContain('abc123');
  });

  it('access_token trong query deep link bị cắt khỏi next ở handler', () => {
    const { handlerRes } = guestWire('/to-chuc?access_token=abc123&x=1');
    const location = handlerRes?.headers.get('location') ?? '';
    expect(location).not.toContain('abc123');
    expect(decodeURIComponent(location)).toContain('/to-chuc?x=1');
  });

  it('header giả của khách bị middleware ghi đè (không lái được next/legacy)', () => {
    const { mw, handlerRes } = guestWire('/to-chuc', {
      headers: {
        'x-guest-login-next': 'https://evil.example/phish',
        'x-legacy-path': '/Duty/Index',
        'x-legacy-next': 'https://evil.example/phish',
        'x-legacy-slash-target': 'https://evil.example/phish',
      },
    });
    expect(guestNextHeader(mw)).toBe('/to-chuc');
    expect(mw.headers.get('x-middleware-request-x-legacy-path')).toBe('');
    expect(handlerRes?.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/to-chuc')}`,
    );
  });

  it('gọi thẳng handler kèm header giả: chỉ tới /login?next=<nội bộ>, độc thì về /', () => {
    for (const forged of [
      'https://evil.example/phish',
      '//evil.example/phish',
      '/\\evil.example',
      '/api/auth/sso-adopt',
      '/login',
    ]) {
      const res = legacyRedirectGET(
        req('/api/legacy-redirect', {
          headers: { 'x-guest-login-next': forged },
        }),
      );
      expect(res.status, forged).toBe(307);
      expect(res.headers.get('location'), forged).toBe(
        `/login?next=${encodeURIComponent('/')}`,
      );
    }
  });

  it('khách HEAD trang trong: cùng đường redirect như GET', () => {
    const mw = middleware(req('/to-chuc', { method: 'HEAD' }));
    expect(rewriteTarget(mw)).toContain('/api/legacy-redirect');
    expect(guestNextHeader(mw)).toBe('/to-chuc');
  });

  it('method ghi tới page của khách: giữ rewrite /login fail-closed, không 307 giữ method', () => {
    const mw = middleware(
      req('/to-chuc', { method: 'POST', headers: { origin: ORIGIN } }),
    );
    expect(rewriteTarget(mw)).toContain('/login');
    expect(guestNextHeader(mw)).toBeNull();
  });

  it('khách có cookie SSO: vẫn sso-adopt kèm đích gốc, không redirect login', () => {
    const mw = middleware(req('/to-chuc', { cookie: sso }));
    expect(rewriteTarget(mw)).toContain('/api/auth/sso-adopt');
    expect(guestNextHeader(mw)).toBeNull();
  });

  it('đã đăng nhập: qua thẳng; /login + asset public của khách vẫn exempt', () => {
    for (const path of ['/', '/to-chuc', '/gioi-thieu']) {
      const mw = middleware(req(path, { cookie: session }));
      expect(rewriteTarget(mw), path).toBeNull();
      expect(mw.status, path).toBe(200);
    }
    for (const path of ['/login', '/icon.svg', '/manifest.webmanifest', '/favicon.ico']) {
      const mw = middleware(req(path));
      expect(rewriteTarget(mw), path).toBeNull();
      expect(guestNextHeader(mw), path).toBeNull();
    }
  });

  it('BFF của khách vẫn 401 JSON, không redirect login', async () => {
    const mw = middleware(req('/api/menu'));
    expect(mw.status).toBe(401);
    expect(rewriteTarget(mw)).toBeNull();
    await expect(mw.json()).resolves.toMatchObject({ ok: false });
  });
});

describe('dot-3054 pilot 98 retest: nhãn trang chủ có dấu đầy đủ', () => {
  it('lời chào: "Quan tri vien" (tên DB) hiện "Quản trị viên" qua displayMenuLabel', () => {
    expect(displayMenuLabel('Quan tri vien')).toBe('Quản trị viên');
    expect(`Xin chào ${displayMenuLabel('Quan tri vien')}`).toBe(
      'Xin chào Quản trị viên',
    );
    // Đường render thật ở trang chủ phải qua helper, không in thô userName.
    const home = readFileSync(join(appRoot, 'src/app/page.tsx'), 'utf8');
    expect(home).toContain('displayMenuLabel(operator.userName)');
  });

  it('nhóm nhà thuốc: nhãn DB Sys_Module 1111 hiện có dấu trong cây menu động', () => {
    expect(displayMenuLabel('Nha thuoc Thuoc Bao tri')).toBe(
      'Nhà thuốc - Thuốc - Bảo trì',
    );
    const state = buildDynamicMenu([
      {
        id: '1111',
        parentId: null,
        name: 'Nha thuoc Thuoc Bao tri',
        urlAddress: null,
        ChildNodes: [
          {
            id: 'leaf-thuoc',
            parentId: '1111',
            name: 'Danh muc thuoc',
            urlAddress: '/du-lieu-co-ban/danh-muc-thuoc',
            ChildNodes: [],
          },
        ],
      },
    ]);
    expect(state.kind).toBe('authorized');
    expect(state.items[0].label).toBe('Nhà thuốc - Thuốc - Bảo trì');
    // CSS uppercase ở nav giữ dấu: dạng hoa hiển thị phải có dấu.
    expect(state.items[0].label.toUpperCase()).toBe(
      'NHÀ THUỐC - THUỐC - BẢO TRÌ',
    );
    expect(state.items[0].children[0].label).toBe('Danh mục thuốc');
  });
});
