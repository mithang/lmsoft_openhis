import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import * as cookies from '@/lib/cookies';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { resolveAdoptTarget } from '@/lib/redirect-target';
import { loginOrSsoAdoptTarget } from '@/lib/require-operator';
import { middleware } from '@/middleware';

/**
 * Vòng 35 S1 (residual vòng 34): cookie BFF chết + cookie SSO
 * còn sống thì requireOperator chuyển sang sso-adopt nhưng đích
 * cố định là trang chủ — deep link người dùng đang mở bị mất
 * sau khi nhận lại phiên. Nay middleware ghi đè header đường
 * trang hiện tại (chỉ middleware được đặt, giá trị client tự
 * khai bị xóa ở mọi nhánh) và requireOperator dùng đường đó
 * làm đích adopt qua resolveAdoptTarget: chỉ path nội bộ,
 * chặn open-redirect (`//host`, scheme, backslash kể cả dạng
 * mã hóa `%2f`/`%5c`), ký tự điều khiển/khoảng trắng, và vòng
 * lặp adopt/login (`/login`, `/api/...` kể cả lách qua đoạn
 * chấm/param `;`). Không chắc chắn (thiếu header, đích bẩn,
 * quá dài) thì fail-closed về trang chủ như vòng 34.
 */

const CURRENT_PATH_HEADER =
  (cookies as { CURRENT_PATH_HEADER?: string }).CURRENT_PATH_HEADER ??
  'x-ohis-current-path';

const NAVIGATE = { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' };

function adoptTarget(currentPath: string | null | undefined): string {
  return loginOrSsoAdoptTarget({
    hasSessionCookie: true,
    hasSsoCookie: true,
    requestHeaders: new Headers(NAVIGATE),
    currentPath,
  } as Parameters<typeof loginOrSsoAdoptTarget>[0]);
}

describe('mrqc vòng 35 S1 — giữ deep link an toàn sau sso-adopt khi cookie BFF chết', () => {
  it('hằng header đường hiện tại nằm ở lib/cookies (edge-safe cho middleware)', () => {
    expect(
      (cookies as { CURRENT_PATH_HEADER?: string }).CURRENT_PATH_HEADER,
    ).toBe('x-ohis-current-path');
  });

  it('điều hướng thật + deep link nội bộ -> adopt đúng đích, kể cả query mã hóa', () => {
    expect(adoptTarget('/ho-so')).toBe('/api/auth/sso-adopt?next=%2Fho-so');
    expect(adoptTarget('/ho-so/xem-truoc?zyh=1&kw=a%20b')).toBe(
      '/api/auth/sso-adopt?next=%2Fho-so%2Fxem-truoc%3Fzyh%3D1%26kw%3Da%2520b',
    );
    expect(adoptTarget('/')).toBe('/api/auth/sso-adopt?next=%2F');
    expect(adoptTarget('/nguoi-dung/nv01#thong-tin')).toBe(
      '/api/auth/sso-adopt?next=%2Fnguoi-dung%2Fnv01%23thong-tin',
    );
  });

  it('đích lạ/bẩn/vòng lặp -> fail-closed về trang chủ, không rời cổng', () => {
    const unsafe: Array<string | null | undefined> = [
      null,
      undefined,
      '',
      '//host-la.example/ho-so',
      '///host-la.example/ho-so',
      'https://host-la.example/ho-so',
      'javascript:alert(1)',
      '/\\host-la.example',
      '/\\/host-la.example',
      '/%2f%2fhost-la.example',
      '/%5chost-la.example',
      '/ho-so%2f..%2flogin',
      '/ho-so/../login',
      '/login',
      '/login?next=/ho-so',
      '/login/quen-mat-khau',
      '/api/auth/sso-adopt?next=/ho-so',
      '/api/auth/logout',
      '/api',
      '/login;tab=1',
      '/api;tab=1/auth/sso-adopt',
      '/ho-so\t',
      '/\n/host-la.example',
      '/ho-so\u0085',
      '/ho-so co-khoang-trang',
      '/ho-so\u00a0',
      `/${'a'.repeat(2100)}`,
      '/ho-so%',
      'ho-so',
    ];
    for (const currentPath of unsafe) {
      expect(adoptTarget(currentPath), JSON.stringify(currentPath)).toBe(
        '/api/auth/sso-adopt?next=%2F',
      );
    }
  });

  it('thiếu cookie hoặc điều hướng phụ -> /login như vòng 34, không adopt', () => {
    const base = {
      hasSessionCookie: true,
      hasSsoCookie: true,
      requestHeaders: new Headers(NAVIGATE),
      currentPath: '/ho-so',
    };
    expect(
      loginOrSsoAdoptTarget({ ...base, hasSsoCookie: false } as never),
    ).toBe('/login');
    expect(
      loginOrSsoAdoptTarget({ ...base, hasSessionCookie: false } as never),
    ).toBe('/login');
    expect(
      loginOrSsoAdoptTarget({
        ...base,
        requestHeaders: new Headers({
          'sec-fetch-dest': 'empty',
          'sec-fetch-mode': 'cors',
        }),
      } as never),
    ).toBe('/login');
  });

  it('resolveAdoptTarget dùng chung login/adopt cũng chặn vòng lặp + dạng mã hóa', () => {
    expect(resolveAdoptTarget('/ho-so/xem-truoc?zyh=1')).toBe(
      '/ho-so/xem-truoc?zyh=1',
    );
    for (const bad of [
      '/login?next=/ho-so',
      '/api/auth/sso-adopt?next=/ho-so',
      '/%2f%2fhost-la.example',
      '/ho-so/../api/auth/logout',
    ]) {
      expect(resolveAdoptTarget(bad), bad).toBe('/');
    }
  });

  it('middleware ghi đè đường trang thật khi còn cookie phiên, xóa header nội bộ giả mạo', () => {
    const res = middleware(
      new NextRequest('http://127.0.0.1:3020/ho-so/xem-truoc?zyh=1', {
        headers: {
          cookie: `${SESSION_COOKIE}=cookie-chet`,
          [CURRENT_PATH_HEADER]: '//host-la.example',
          'x-adopt-next': '/duong-gia-mao',
          ...NAVIGATE,
        },
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expect(res.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`)).toBe(
      '/ho-so/xem-truoc?zyh=1',
    );
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBeNull();
  });

  it('middleware xóa header nội bộ giả mạo ở nhánh exempt, API và rewrite login/adopt', () => {
    const spoof = {
      [CURRENT_PATH_HEADER]: '/duong-gia-mao',
      'x-adopt-next': '/duong-gia-mao',
    };
    // Gọi thẳng sso-adopt: header giả không được tới handler.
    const exempt = middleware(
      new NextRequest('http://127.0.0.1:3020/api/auth/sso-adopt?next=/ho-so', {
        headers: spoof,
      }),
    );
    expect(
      exempt.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`),
    ).toBeNull();
    expect(exempt.headers.get('x-middleware-request-x-adopt-next')).toBeNull();

    // API có cookie phiên: không đặt đường trang, xóa cả hai.
    const api = middleware(
      new NextRequest('http://127.0.0.1:3020/api/ho-so', {
        headers: { cookie: `${SESSION_COOKIE}=cookie-song`, ...spoof },
      }),
    );
    expect(api.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`)).toBeNull();
    expect(api.headers.get('x-middleware-request-x-adopt-next')).toBeNull();

    // Không cookie phiên, có SSO: rewrite adopt, x-adopt-next là đường
    // thật ghi đè giả mạo, đường hiện tại bị xóa.
    const adopt = middleware(
      new NextRequest('http://127.0.0.1:3020/ho-so?zyh=2', {
        headers: { cookie: `${SSO_COOKIE}=token-sso`, ...spoof, ...NAVIGATE },
      }),
    );
    expect(adopt.headers.get('x-middleware-request-x-adopt-next')).toBe(
      '/ho-so?zyh=2',
    );
    expect(
      adopt.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`),
    ).toBeNull();

    // Không cookie nào: rewrite /login, cả hai header bị xóa.
    const login = middleware(
      new NextRequest('http://127.0.0.1:3020/ho-so', { headers: spoof }),
    );
    expect(login.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`)).toBeNull();
    expect(login.headers.get('x-middleware-request-x-adopt-next')).toBeNull();
  });
});
