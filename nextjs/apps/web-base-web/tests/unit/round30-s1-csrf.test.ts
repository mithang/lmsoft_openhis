import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE } from '@/lib/cookies';
import { middleware } from '@/middleware';

/**
 * Vòng 30 slice S1 web-base-web, nền V2.2 1983409d3 — rà soát lại
 * CSRF same-site vòng 29 S5 (middleware chỉ kiểm method ghi khi
 * pathname bắt đầu "/api/").
 *
 * Quy trình: (1) Planning — rà method/path/origin/host/proxy và
 * request ghi ngoài /api; (2) Review — senior tự duyệt hai lỗ thật
 * dưới đây, sửa tối thiểu fail-closed trong middleware + lib/csrf;
 * (3) Development — test đỏ này trước, rồi sửa; (4) Testing —
 * targeted + hồi quy vòng 29 + tsc, không next build, không đăng
 * nhập thật; (5) Review — đọc lại diff, lỗi tiếng Việt có dấu;
 * (6) Publishing — chỉ commit branch slice, parent merge/push.
 *
 * Lỗ 1 (path): cổng CSRF vòng 29 chỉ chạy khi pathname bắt đầu
 * đúng "/api/". POST tới "/api" (không slash), path mã hóa
 * "/%61pi/base", "/api%2fbase", "//api/base" hoặc POST ngoài /api
 * (server action/page handler tương lai) đều bỏ qua kiểm Origin —
 * quyết định an toàn phụ thuộc cách Next chuẩn hóa/giải mã path khi
 * định tuyến, lớp middleware không tự khóa được. Portal không có
 * hợp đồng ghi cross-origin hợp lệ nào (không webhook/callback,
 * mọi fetch ghi của giao diện cùng cổng, không server action hiện
 * tại), nên method ghi mọi path đều phải cùng nguồn.
 *
 * Lỗ 2 (method): GET/HEAD /api/auth/return-sso-home hủy phiên BFF
 * + xóa cookie (route GET duy nhất phá trạng thái; HEAD tự suy từ
 * GET) nhưng vòng 29 chỉ kiểm method ghi. Trang same-site cổng
 * khác chèn <img> (cookie Lax vẫn đi kèm subresource same-site)
 * hoặc trang cross-site điều hướng top-level (Lax vẫn đi kèm GET
 * điều hướng) là đăng xuất hộ nạn nhân — logout CSRF. Liên kết
 * hợp lệ duy nhất nằm trong chính cổng này (Sec-Fetch-Site
 * same-origin) hoặc gõ/bookmark trực tiếp (none/không header), nên
 * chặn khi Sec-Fetch-Site khai same-site/cross-site/giá trị lạ;
 * browser cũ không gửi Sec-Fetch-Site thì xét Origin/Referer nếu
 * có mặt, thiếu cả hai vẫn cho qua như điều hướng trực tiếp.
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
  expect(String(body.error)).toContain('nguồn gửi không cùng cổng');
  return body;
}

function expectPassThrough(res: ReturnType<typeof middleware>) {
  expect(res.status).toBe(200);
  expect(res.headers.get('x-middleware-rewrite')).toBeNull();
}

describe('vòng 30 S1 — CSRF: method ghi ngoài tiền tố /api/ vẫn bị kiểm Origin', () => {
  it('POST path mã hóa/trùng slash/thiếu slash nguồn lạ -> 403, không echo Origin', async () => {
    for (const path of ['/%61pi/base', '/api%2fbase', '//api/base', '/api']) {
      const body = await expectCsrfBlocked(
        middleware(
          req(path, {
            method: 'POST',
            headers: { origin: 'http://127.0.0.1:5208', 'sec-fetch-site': 'same-site' },
          }),
        ),
      );
      expect(JSON.stringify(body)).not.toContain('5208');
    }
  });

  it('POST ngoài /api (page/server action tương lai) nguồn lạ hoặc thiếu Origin -> 403', async () => {
    await expectCsrfBlocked(
      middleware(
        req('/co-so', { method: 'POST', headers: { origin: 'https://host-la.example' } }),
      ),
    );
    await expectCsrfBlocked(middleware(req('/login', { method: 'POST', cookie: false })));
    await expectCsrfBlocked(
      middleware(
        req('/co-so', { method: 'DELETE', headers: { origin: 'http://127.0.0.1:3539' } }),
      ),
    );
  });

  it('POST ngoài /api cùng cổng vẫn qua (server action hợp lệ không vỡ)', () => {
    expectPassThrough(
      middleware(
        req('/co-so', {
          method: 'POST',
          headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin' },
        }),
      ),
    );
  });
});

describe('vòng 30 S1 — CSRF: GET/HEAD hủy phiên return-sso-home không bị gọi hộ', () => {
  it('Sec-Fetch-Site same-site/cross-site/giá trị lạ -> 403 kể cả khi có cookie phiên', async () => {
    for (const site of ['same-site', 'cross-site', 'la']) {
      await expectCsrfBlocked(
        middleware(req('/api/auth/return-sso-home', { headers: { 'sec-fetch-site': site } })),
      );
      await expectCsrfBlocked(
        middleware(
          req('/api/auth/return-sso-home', {
            method: 'HEAD',
            headers: { 'sec-fetch-site': site },
          }),
        ),
      );
    }
  });

  it('browser cũ không Sec-Fetch-Site: Referer/Origin cổng khác -> 403', async () => {
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/return-sso-home', {
          headers: { referer: 'http://127.0.0.1:5208/trang' },
        }),
      ),
    );
    await expectCsrfBlocked(
      middleware(
        req('/api/auth/return-sso-home', {
          headers: { origin: 'https://host-la.example' },
        }),
      ),
    );
  });

  it('luồng hợp lệ giữ nguyên: same-origin, none, không header, Referer cùng cổng đều qua', () => {
    expectPassThrough(
      middleware(
        req('/api/auth/return-sso-home', { headers: { 'sec-fetch-site': 'same-origin' } }),
      ),
    );
    expectPassThrough(
      middleware(req('/api/auth/return-sso-home', { headers: { 'sec-fetch-site': 'none' } })),
    );
    expectPassThrough(middleware(req('/api/auth/return-sso-home')));
    expectPassThrough(
      middleware(
        req('/api/auth/return-sso-home', { headers: { referer: `${ORIGIN}/co-so` } }),
      ),
    );
  });

  it('GET thường khác không bị cổng mới (đọc /api/base, trang chủ vẫn qua)', () => {
    expectPassThrough(
      middleware(req('/api/base', { headers: { 'sec-fetch-site': 'cross-site' } })),
    );
    expectPassThrough(middleware(req('/', { headers: { 'sec-fetch-site': 'cross-site' } })));
  });
});
