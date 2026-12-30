import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { checkSsoAdoptGet, isAdoptNavigation } from '@/lib/csrf';
import { middleware } from '@/middleware';

/**
 * Vòng 39 slice S3 web-base-web, nền V2.2 2ba303b0a — rà soát
 * session/auth: BFF session, cookie flags, idle/sliding, logout,
 * CSRF same-site, redirect ?next=.
 *
 * Quy trình: (1) Planning — rà lib/session, cookies, csrf,
 * safe-next, sso-adopt, sso-home, middleware và route auth;
 * (2) Review — senior tự duyệt defect dưới đây; (3) Development —
 * test đỏ trước, sửa fail-closed tối thiểu, không đổi kiến trúc
 * SSO; (4) Testing — targeted + hồi quy CSRF/session, không
 * next build, không đăng nhập thật; (5) Review — đọc lại diff;
 * (6) Publishing — chỉ commit branch slice, parent merge/push.
 *
 * Defect: GET/HEAD /api/auth/sso-adopt là route đọc phá trạng
 * thái (mint phiên BFF từ cookie SSO; phiên BFF hiện tại thuộc
 * người khác/không chứng minh được cùng người thì hủy phiên cũ
 * trước khi mint — vòng 31 S5) nhưng vòng 30 S1 chỉ gắn cổng
 * Sec-Fetch cho return-sso-home, adopt vẫn exempt trần trong
 * middleware. Trang same-site cổng khác (cookie SameSite=Lax vẫn
 * đi kèm subresource same-site) chèn <img src=".../api/auth/
 * sso-adopt"> là âm thầm đổi danh tính phiên BFF của nạn nhân
 * sang danh tính SSO (login CSRF / đổi phiên), trang cross-site
 * điều hướng top-level thẳng tới adopt cũng vậy (Lax đi kèm GET
 * điều hướng). Tệ hơn, <img> tới bất kỳ đường trang nào khi chưa
 * có cookie BFF nhưng có cookie SSO cũng bị middleware rewrite
 * sang adopt và nhận Set-Cookie phiên mới trên response
 * subresource — mint phiên không hề có điều hướng của người dùng.
 *
 * Hợp đồng sửa: adopt chỉ chạy cho điều hướng thật
 * (Sec-Fetch-Dest document/iframe + Sec-Fetch-Mode navigate khi
 * header có mặt; iframe giữ vì cổng có thể nhúng trong vỏ SSO).
 * Gọi thẳng adopt còn chặn Sec-Fetch-Site cross-site/giá trị lạ;
 * browser cũ không Sec-Fetch thì xét Origin/Referer theo hostname
 * (cổng SSO khác cổng cùng host vẫn qua, host lạ chặn). Nhánh
 * rewrite từ trang chỉ chặn subresource (điều hướng cross-site
 * tới trang, vd liên kết thư điện tử, vẫn nhận phiên như thiết
 * kế SSO). Thiếu mọi header giữ nguyên như điều hướng trực tiếp
 * (residual browser cũ, cùng họ return-sso-home vòng 30).
 */
const HOST = '127.0.0.1:3538';
const ORIGIN = `http://${HOST}`;

function req(
  path: string,
  init: { method?: string; headers?: Record<string, string>; cookie?: string } = {},
): NextRequest {
  const headers: Record<string, string> = { host: HOST, ...(init.headers ?? {}) };
  if (init.cookie !== undefined) headers.cookie = init.cookie;
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers,
  });
}

async function expectCsrfBlocked(res: ReturnType<typeof middleware>) {
  expect(res.status).toBe(403);
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(res.headers.get('set-cookie')).toBeNull();
  const body = (await res.clone().json()) as Record<string, unknown>;
  expect(body.ok).toBe(false);
  expect(body.kind).toBe('CSRF_ORIGIN_FORBIDDEN');
}

function expectPassThrough(res: ReturnType<typeof middleware>) {
  expect(res.status).toBe(200);
  expect(res.headers.get('x-middleware-rewrite')).toBeNull();
}

const BOTH_COOKIES = `${SESSION_COOKIE}=phien-bff; ${SSO_COOKIE}=00000000-0000-4000-8000-000000000001`;
const SSO_ONLY = `${SSO_COOKIE}=00000000-0000-4000-8000-000000000001`;

describe('vòng 39 S3 — adopt trực tiếp không bị gọi hộ qua subresource/cross-site', () => {
  it('img/script/fetch same-site tới adopt -> 403, kể cả HEAD và path mã hóa', async () => {
    for (const dest of ['image', 'script', 'style', 'empty', 'font']) {
      await expectCsrfBlocked(
        middleware(
          req('/api/auth/sso-adopt?next=/co-so', {
            cookie: BOTH_COOKIES,
            headers: {
              'sec-fetch-site': 'same-site',
              'sec-fetch-dest': dest,
              'sec-fetch-mode': dest === 'empty' ? 'cors' : 'no-cors',
            },
          }),
        ),
      );
    }
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/sso-adopt', {
          method: 'HEAD',
          cookie: BOTH_COOKIES,
          headers: {
            'sec-fetch-site': 'same-site',
            'sec-fetch-dest': 'image',
            'sec-fetch-mode': 'no-cors',
          },
        }),
      ),
    );
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/sso%2dadopt', {
          cookie: BOTH_COOKIES,
          headers: {
            'sec-fetch-site': 'same-site',
            'sec-fetch-dest': 'image',
            'sec-fetch-mode': 'no-cors',
          },
        }),
      ),
    );
  });

  it('điều hướng cross-site hoặc Sec-Fetch-Site lạ thẳng tới adopt -> 403', async () => {
    for (const site of ['cross-site', 'la']) {
      await expectCsrfBlocked(
        middleware(
          req('/api/auth/sso-adopt?next=/co-so', {
            cookie: BOTH_COOKIES,
            headers: {
              'sec-fetch-site': site,
              'sec-fetch-dest': 'document',
              'sec-fetch-mode': 'navigate',
            },
          }),
        ),
      );
    }
  });

  it('browser cũ không Sec-Fetch: Referer/Origin host lạ -> 403, cùng host khác cổng qua', async () => {
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/sso-adopt', {
          cookie: BOTH_COOKIES,
          headers: { referer: 'https://host-la.example/trang' },
        }),
      ),
    );
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/sso-adopt', {
          cookie: BOTH_COOKIES,
          headers: { origin: 'https://host-la.example' },
        }),
      ),
    );
    expectPassThrough(
      middleware(
        req('/api/auth/sso-adopt', {
          cookie: BOTH_COOKIES,
          headers: { referer: 'http://127.0.0.1:5208/trang-chu' },
        }),
      ),
    );
  });

  it('luồng hợp lệ giữ nguyên: điều hướng same-origin/same-site/none, iframe vỏ SSO, không header', () => {
    for (const site of ['same-origin', 'same-site', 'none']) {
      expectPassThrough(
        middleware(
          req('/api/auth/sso-adopt?next=/co-so', {
            cookie: BOTH_COOKIES,
            headers: {
              'sec-fetch-site': site,
              'sec-fetch-dest': 'document',
              'sec-fetch-mode': 'navigate',
            },
          }),
        ),
      );
    }
    expectPassThrough(
      middleware(
        req('/api/auth/sso-adopt', {
          cookie: BOTH_COOKIES,
          headers: {
            'sec-fetch-site': 'same-site',
            'sec-fetch-dest': 'iframe',
            'sec-fetch-mode': 'navigate',
          },
        }),
      ),
    );
    expectPassThrough(middleware(req('/api/auth/sso-adopt', { cookie: BOTH_COOKIES })));
  });
});

describe('vòng 39 S3 — rewrite trang sang adopt chỉ cho điều hướng thật', () => {
  it('img/fetch tới trang khi chỉ có cookie SSO -> rewrite /login, không rewrite adopt', () => {
    for (const [dest, mode] of [
      ['image', 'no-cors'],
      ['empty', 'cors'],
      ['script', 'no-cors'],
    ] as const) {
      const res = middleware(
        req('/co-so', {
          cookie: SSO_ONLY,
          headers: {
            'sec-fetch-site': 'same-site',
            'sec-fetch-dest': dest,
            'sec-fetch-mode': mode,
          },
        }),
      );
      expect(res.headers.get('x-middleware-rewrite')).toContain('/login');
      expect(res.headers.get('x-middleware-rewrite')).not.toContain('sso-adopt');
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });

  it('điều hướng tới trang (kể cả cross-site, iframe, không header) vẫn rewrite adopt', () => {
    const cases: Record<string, string>[] = [
      { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' },
      { 'sec-fetch-site': 'same-site', 'sec-fetch-dest': 'iframe', 'sec-fetch-mode': 'navigate' },
      {},
    ];
    for (const headers of cases) {
      const res = middleware(req('/co-so', { cookie: SSO_ONLY, headers }));
      expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth/sso-adopt');
    }
  });

  it('đã có cookie BFF: subresource tới trang giữ nguyên qua lớp 1, không bị cổng adopt', () => {
    expectPassThrough(
      middleware(
        req('/co-so', {
          cookie: BOTH_COOKIES,
          headers: {
            'sec-fetch-site': 'same-site',
            'sec-fetch-dest': 'image',
            'sec-fetch-mode': 'no-cors',
          },
        }),
      ),
    );
  });
});

describe('vòng 39 S3 — helper csrf thuần', () => {
  it('checkSsoAdoptGet/isAdoptNavigation phân biệt điều hướng và subresource', () => {
    const nav = new Headers({
      host: HOST,
      'sec-fetch-site': 'same-site',
      'sec-fetch-dest': 'document',
      'sec-fetch-mode': 'navigate',
    });
    expect(checkSsoAdoptGet(nav).ok).toBe(true);
    expect(isAdoptNavigation(nav)).toBe(true);

    const img = new Headers({
      host: HOST,
      'sec-fetch-site': 'same-site',
      'sec-fetch-dest': 'image',
      'sec-fetch-mode': 'no-cors',
    });
    expect(checkSsoAdoptGet(img).ok).toBe(false);
    expect(isAdoptNavigation(img)).toBe(false);

    // Giá trị header lạ/rỗng khi có mặt là fail-closed, không đoán.
    expect(
      checkSsoAdoptGet(new Headers({ host: HOST, 'sec-fetch-dest': 'la' })).ok,
    ).toBe(false);
    expect(
      checkSsoAdoptGet(new Headers({ host: HOST, 'sec-fetch-mode': 'la' })).ok,
    ).toBe(false);
    expect(checkSsoAdoptGet(new Headers({ host: HOST })).ok).toBe(true);
    expect(isAdoptNavigation(new Headers({ host: HOST }))).toBe(true);
  });
});
