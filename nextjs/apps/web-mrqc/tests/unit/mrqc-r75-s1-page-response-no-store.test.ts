import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { middleware } from '@/middleware';

/**
 * Vòng 75 S1 (residual vòng 74): response nghiệp vụ sau guard
 * (vòng 29) và mọi response /api/auth/** (vòng 74) đã no-store,
 * nhưng response TRANG sau đăng nhập — HTML điều hướng và payload
 * RSC khi chuyển trang phía client — chưa được chốt ở tầng
 * middleware. Trang đã xác thực mang danh tính người dùng và dữ
 * liệu hồ sơ bệnh án; nếu chỉ trông vào mặc định của framework
 * thì trang nào không chạm hàm động (cookie/header) hoặc bản
 * dựng đổi mặc định sẽ để cache trình duyệt/trung gian trên máy
 * trạm dùng chung giữ và phát lại nội dung của người trước sau
 * đăng xuất/đổi tài khoản (nút Back, cache dùng chung). Nay
 * middleware đặt Cache-Control: no-store tường minh cho mọi
 * response trang (kể cả rewrite về đăng nhập/sso-adopt dưới URL
 * được bảo vệ và trang đăng nhập), 401 API do chính middleware
 * trả; asset tĩnh /_next và /api/health giữ nguyên để không phá
 * cache asset băm nội dung.
 */

const ORIGIN = 'http://127.0.0.1:3020';
const SESSION = `${SESSION_COOKIE}=phien-r75`;
const SSO = `${SSO_COOKIE}=sso-r75`;

function expectNoStore(res: Response) {
  expect(res.headers.get('cache-control')).toBe('no-store');
}

describe('mrqc r75 s1 — response trang sau đăng nhập luôn no-store', () => {
  it('điều hướng HTML trang được bảo vệ khi còn cookie phiên: no-store, vẫn qua thẳng', () => {
    const res = middleware(
      new NextRequest(`${ORIGIN}/ho-so`, {
        headers: {
          cookie: SESSION,
          'sec-fetch-dest': 'document',
          'sec-fetch-mode': 'navigate',
        },
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expectNoStore(res);
  });

  it('payload RSC chuyển trang phía client khi còn cookie phiên: no-store', () => {
    const res = middleware(
      new NextRequest(`${ORIGIN}/ho-so?_rsc=abc123`, {
        headers: { cookie: SESSION, RSC: '1', 'Next-Router-State-Tree': '%5B%5D' },
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expectNoStore(res);
  });

  it('chưa đăng nhập: rewrite về đăng nhập và rewrite sso-adopt dưới URL được bảo vệ đều no-store', () => {
    const toLogin = middleware(new NextRequest(`${ORIGIN}/ho-so`));
    expect(toLogin.headers.get('x-middleware-rewrite')).toContain('/login');
    expectNoStore(toLogin);

    const toAdopt = middleware(
      new NextRequest(`${ORIGIN}/ho-so`, { headers: { cookie: SSO } }),
    );
    expect(toAdopt.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expectNoStore(toAdopt);
  });

  it('trang đăng nhập: no-store; 401 API do middleware trả: no-store', () => {
    const login = middleware(new NextRequest(`${ORIGIN}/login`));
    expect(login.headers.get('x-middleware-rewrite')).toBeNull();
    expectNoStore(login);

    const api = middleware(new NextRequest(`${ORIGIN}/api/ho-so`));
    expect(api.status).toBe(401);
    expectNoStore(api);

    // API còn cookie phiên: route sau guard đã no-store (vòng 29),
    // middleware chốt thêm một lớp để route nào quên bọc cũng
    // không lọt response dữ liệu đã xác thực vào cache.
    const apiAuthed = middleware(
      new NextRequest(`${ORIGIN}/api/ho-so`, { headers: { cookie: SESSION } }),
    );
    expect(apiAuthed.headers.get('x-middleware-rewrite')).toBeNull();
    expectNoStore(apiAuthed);
  });

  it('asset tĩnh và health giữ nguyên, không bị ép no-store', () => {
    const asset = middleware(
      new NextRequest(`${ORIGIN}/_next/static/chunks/app-abc123.js`),
    );
    expect(asset.headers.get('cache-control')).toBeNull();

    const health = middleware(new NextRequest(`${ORIGIN}/api/health`));
    expect(health.headers.get('cache-control')).toBeNull();
  });
});
