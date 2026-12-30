import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE } from '@/lib/cookies';
import { checkSameOrigin, isMutatingMethod } from '@/lib/csrf';
import { middleware } from '@/middleware';

/**
 * Vòng 29 slice S5 web-base-web, nền V2.2 3886acac5 — rà soát
 * session/security còn lại, tránh MustChangePassword/Shell.
 *
 * Quy trình 6 bước: (1) Planning — rà session/middleware/auth
 * route đối chiếu vòng 18-20/24/27 và cổng web-base-hosp;
 * (2) Review — senior tự duyệt chỉ sửa một lỗ có test đỏ;
 * (3) Development — test đỏ trước, sửa tối thiểu fail-closed;
 * (4) Testing — targeted + hồi quy middleware/session + tsc,
 * không đăng nhập thật, không gọi upstream; (5) Review — đọc
 * lại diff, tiếng Việt có dấu; (6) Publishing — chỉ commit
 * branch slice, không merge/push (parent tích hợp).
 *
 * Lỗ hổng: mọi request ghi /api/* (POST /api/base ghi nghiệp vụ,
 * đăng nhập, đăng xuất, đổi mật khẩu) chỉ dựa cookie phiên
 * SameSite=Lax. Lax vẫn gửi cookie kèm POST same-site — cổng
 * khác cùng host 127.0.0.1 khác cổng hoặc subdomain cùng site
 * gửi fetch/form POST (body JSON qua text/plain không cần
 * preflight, BFF parse JSON không xét Content-Type) là ghi
 * được bằng phiên nạn nhân, không lớp kiểm Origin nào.
 * web-base-hosp đã đóng họ này ở X-10 (dot-2538, lib/csrf.ts);
 * web-base-web chưa có. Nay middleware kiểm Origin/Referer
 * fail-closed cho method ghi /api/* trước mọi exempt, cùng hợp
 * đồng hosp: Sec-Fetch-Site lạ chặn, thiếu/hỏng Origin lẫn
 * Referer chặn, không echo header client khai vào response.
 * Browser thật luôn gửi Origin khi POST cùng cổng nên luồng
 * giao diện giữ nguyên; client không phải browser muốn ghi
 * phải khai Origin cùng cổng như browser.
 */
const HOST = '127.0.0.1:3538';
const ORIGIN = `http://${HOST}`;

function req(
  path: string,
  init: { method?: string; headers?: Record<string, string>; cookie?: boolean } = {},
): NextRequest {
  const headers: Record<string, string> = { host: HOST, ...(init.headers ?? {}) };
  if (init.cookie !== false) {
    headers.cookie = `${SESSION_COOKIE}=phien-gia-lap`;
  }
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers,
  });
}

async function expectCsrfBlocked(res: ReturnType<typeof middleware>) {
  expect(res.status).toBe(403);
  expect(res.headers.get('cache-control')).toBe('no-store');
  const body = (await res.clone().json()) as Record<string, unknown>;
  expect(body.ok).toBe(false);
  expect(body.kind).toBe('CSRF_ORIGIN_FORBIDDEN');
  return body;
}

function expectPassThrough(res: ReturnType<typeof middleware>) {
  expect(res.status).toBe(200);
  expect(res.headers.get('x-middleware-rewrite')).toBeNull();
}

describe('vòng 29 S5 — CSRF: ghi /api/* nguồn lạ bị chặn ở middleware', () => {
  it('POST /api/base từ cổng khác cùng host (same-site, cookie Lax vẫn đi) -> 403, không echo Origin', async () => {
    const res = middleware(
      req('/api/base', {
        method: 'POST',
        headers: { origin: 'http://127.0.0.1:5208', 'sec-fetch-site': 'same-site' },
      }),
    );
    const body = await expectCsrfBlocked(res);
    expect(JSON.stringify(body)).not.toContain('5208');
  });

  it('POST /api/base thiếu cả Origin lẫn Referer -> 403 fail-closed', async () => {
    await expectCsrfBlocked(middleware(req('/api/base', { method: 'POST' })));
  });

  it('POST đăng nhập/đăng xuất nguồn lạ cũng chặn (exempt session không exempt CSRF)', async () => {
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/login', {
          method: 'POST',
          cookie: false,
          headers: { origin: 'https://host-la.example' },
        }),
      ),
    );
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/logout', {
          method: 'POST',
          headers: { origin: 'http://127.0.0.1:3539' },
        }),
      ),
    );
  });

  it('Sec-Fetch-Site same-site/cross-site chặn kể cả Origin khớp; giá trị lạ cũng chặn', async () => {
    for (const site of ['same-site', 'cross-site', 'la']) {
      await expectCsrfBlocked(
        middleware(
          req('/api/base', {
            method: 'POST',
            headers: { origin: ORIGIN, 'sec-fetch-site': site },
          }),
        ),
      );
    }
  });

  it('Origin hỏng: "null", có path, có userinfo, scheme lạ, thiếu Host đều chặn', async () => {
    for (const origin of [
      'null',
      `${ORIGIN}/duong-dan`,
      `http://nguoi-dung@${HOST}`,
      `ftp://${HOST}`,
      'khong-phai-url',
    ]) {
      await expectCsrfBlocked(
        middleware(req('/api/base', { method: 'POST', headers: { origin } })),
      );
    }
    const noHost = new NextRequest(`${ORIGIN}/api/base`, {
      method: 'POST',
      headers: { origin: ORIGIN, cookie: `${SESSION_COOKIE}=phien-gia-lap` },
    });
    // NextRequest tự suy Host từ URL khi không khai — xóa tường
    // minh để mô phỏng request thiếu Host thật.
    noHost.headers.delete('host');
    await expectCsrfBlocked(middleware(noHost));
  });

  it('PUT/PATCH/DELETE nguồn lạ chặn như POST', async () => {
    for (const method of ['PUT', 'PATCH', 'DELETE']) {
      await expectCsrfBlocked(
        middleware(
          req('/api/base', { method, headers: { origin: 'https://host-la.example' } }),
        ),
      );
    }
  });
});

describe('vòng 29 S5 — CSRF: luồng hợp lệ giữ nguyên', () => {
  it('POST cùng cổng (Origin khớp, Sec-Fetch-Site same-origin/none) qua thẳng', () => {
    expectPassThrough(
      middleware(
        req('/api/base', {
          method: 'POST',
          headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin' },
        }),
      ),
    );
    expectPassThrough(
      middleware(
        req('/api/auth/login', {
          method: 'POST',
          cookie: false,
          headers: { origin: ORIGIN, 'sec-fetch-site': 'none' },
        }),
      ),
    );
  });

  it('thiếu Origin thì Referer cùng cổng qua, Referer cổng khác chặn', async () => {
    expectPassThrough(
      middleware(
        req('/api/base', { method: 'POST', headers: { referer: `${ORIGIN}/co-so` } }),
      ),
    );
    await expectCsrfBlocked(
      middleware(
        req('/api/base', {
          method: 'POST',
          headers: { referer: 'http://127.0.0.1:5208/trang' },
        }),
      ),
    );
  });

  it('GET/HEAD không bị cổng CSRF (guard phiên cũ quyết định)', () => {
    expectPassThrough(middleware(req('/api/base')));
    expectPassThrough(
      middleware(req('/api/base', { headers: { origin: 'https://host-la.example' } })),
    );
    // Không cookie: vẫn 401 JSON như cũ, không đổi thành 403 CSRF.
    const unauth = middleware(req('/api/base', { cookie: false }));
    expect(unauth.status).toBe(401);
  });

  it('sau reverse proxy: X-Forwarded-Host/Port khớp Origin công khai thì qua, lệch thì chặn', async () => {
    expectPassThrough(
      middleware(
        req('/api/base', {
          method: 'POST',
          headers: {
            origin: 'https://his.example:8443',
            'x-forwarded-host': 'his.example',
            'x-forwarded-port': '8443',
          },
        }),
      ),
    );
    await expectCsrfBlocked(
      middleware(
        req('/api/base', {
          method: 'POST',
          headers: {
            origin: 'https://his.example:8443',
            'x-forwarded-host': 'his.example',
            'x-forwarded-port': 'khong-phai-so',
          },
        }),
      ),
    );
    // Cổng mặc định đúng scheme là cùng endpoint (proxy gắn :443).
    expectPassThrough(
      middleware(
        req('/api/base', {
          method: 'POST',
          headers: { origin: 'https://his.example', 'x-forwarded-host': 'his.example:443' },
        }),
      ),
    );
  });

  it('helper thuần: isMutatingMethod + checkSameOrigin lý do fail-closed', () => {
    expect(isMutatingMethod('post')).toBe(true);
    expect(isMutatingMethod('DELETE')).toBe(true);
    expect(isMutatingMethod('GET')).toBe(false);
    expect(isMutatingMethod('HEAD')).toBe(false);
    expect(
      checkSameOrigin(new Headers({ host: HOST, origin: ORIGIN })),
    ).toEqual({ ok: true });
    expect(checkSameOrigin(new Headers({ host: HOST }))).toEqual({
      ok: false,
      reason: 'missing-origin',
    });
    expect(
      checkSameOrigin(new Headers({ host: HOST, origin: 'https://host-la.example' })),
    ).toEqual({ ok: false, reason: 'origin-mismatch' });
  });
});
