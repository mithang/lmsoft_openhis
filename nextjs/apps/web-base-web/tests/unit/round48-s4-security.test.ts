import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { CURRENT_PATH_HEADER, SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { resolveSafeNextPath } from '@/lib/safe-next';
import { middleware } from '@/middleware';

/**
 * Vòng 48 S4 web-base-web, nền V2.2 e13eb690e — rà soát
 * CSRF same-site, path mã hóa, open redirect ?next= và header
 * bảo mật ở middleware/lib csrf/security-headers.
 *
 * Quy trình: (1) Planning — đọc middleware + lib/csrf.ts +
 * lib/security-headers.ts + lib/safe-next.ts và test khóa các
 * vòng 29/30/39/40; (2) Review — CSRF Origin/Sec-Fetch,
 * GET phá trạng thái (path mã hóa đã giải mã trước khi so),
 * safe-next và header bảo mật đều fail-closed, nhưng còn một
 * lỗ ranh giới tin cậy: hai header nội bộ do middleware đặt
 * (x-adopt-next cho route sso-adopt đọc làm đích dự phòng,
 * x-ohis-current-path cho requireOperator đọc làm deep link)
 * chỉ được ghi đè ở nhánh rewrite adopt và nhánh trang có
 * cookie phiên. Các nhánh còn lại (exempt /login, /api/auth/*,
 * asset; API có cookie phiên; rewrite /login) trả
 * NextResponse.next()/rewrite không kèm request headers, nên
 * giá trị client tự khai đi nguyên vẹn tới route handler/trang
 * đích như thể middleware đã đặt — handler tương lai đọc hai
 * header này sẽ tin dữ liệu client. Hiện tại đích adopt vẫn
 * qua resolveSafeNextPath và current-path bị ghi đè ở nhánh
 * trang nên chưa khai thác được thành open redirect, nhưng
 * ranh giới "header nội bộ chỉ middleware được đặt" phải đóng
 * ở mọi nhánh, không phụ thuộc từng handler tự phòng thủ.
 * (3) Development — middleware xóa hai header nội bộ khỏi
 * request headers ở mọi nhánh qua thẳng/rewrite, chỉ đặt lại
 * giá trị thật ở đúng nhánh cần (adopt/trang có phiên);
 * (4) Testing — test này (đỏ trước khi sửa ở các nhánh chưa
 * xóa) + hồi quy CSRF/adopt/header/asset, không build, không
 * đăng nhập thật; (5) Review — diff + tiếng Việt có dấu;
 * (6) Publishing — chỉ commit branch slice, parent merge/push.
 */
const HOST = '127.0.0.1:3538';
const ORIGIN = `http://${HOST}`;
const SPOOFED = {
  'x-adopt-next': '/duong-gia-mao',
  [CURRENT_PATH_HEADER]: '/duong-gia-mao',
};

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

/**
 * Danh sách header request mà middleware tuyên bố ghi đè
 * (x-middleware-override-headers): Next server xóa mọi header
 * gốc không nằm trong danh sách này trước khi vào handler,
 * nên header nội bộ vắng mặt ở đây mới thật sự bị chặn —
 * không có danh sách ghi đè nghĩa là client khai gì đi nấy.
 */
function overrideNames(res: ReturnType<typeof middleware>): string[] {
  const raw = res.headers.get('x-middleware-override-headers');
  expect(raw).toBeTruthy();
  return (raw ?? '').split(',').map((name) => name.trim().toLowerCase());
}

describe('vòng 48 S4 — header nội bộ middleware không bị client giả mạo', () => {
  it('exempt gọi thẳng sso-adopt: x-adopt-next/current-path giả mạo bị xóa khỏi request vào handler', () => {
    const res = middleware(
      req('/api/auth/sso-adopt', {
        headers: {
          ...SPOOFED,
          'sec-fetch-dest': 'document',
          'sec-fetch-mode': 'navigate',
          'sec-fetch-site': 'same-origin',
        },
        cookie: `${SSO_COOKIE}=00000000-0000-4000-8000-000000000048`,
      }),
    );
    expect(res.status).toBe(200);
    const names = overrideNames(res);
    expect(names).not.toContain('x-adopt-next');
    expect(names).not.toContain(CURRENT_PATH_HEADER);
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBeNull();
    expect(
      res.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`),
    ).toBeNull();
  });

  it('exempt /login và asset nhận diện: header nội bộ giả mạo bị xóa', () => {
    for (const path of ['/login', '/icon.svg', '/api/health']) {
      const res = middleware(req(path, { headers: { ...SPOOFED } }));
      expect(res.status).toBe(200);
      const names = overrideNames(res);
      expect(names).not.toContain('x-adopt-next');
      expect(names).not.toContain(CURRENT_PATH_HEADER);
    }
  });

  it('API có cookie phiên qua thẳng: header nội bộ giả mạo bị xóa, header thường giữ nguyên', () => {
    const res = middleware(
      req('/api/menu', {
        headers: { ...SPOOFED, 'x-custom-client': 'giu-nguyen' },
        cookie: `${SESSION_COOKIE}=phien-bff-r48`,
      }),
    );
    expect(res.status).toBe(200);
    const names = overrideNames(res);
    expect(names).not.toContain('x-adopt-next');
    expect(names).not.toContain(CURRENT_PATH_HEADER);
    expect(res.headers.get('x-middleware-request-x-custom-client')).toBe(
      'giu-nguyen',
    );
  });

  it('khách không cookie SSO vào trang: rewrite /login không mang header nội bộ giả mạo', () => {
    const res = middleware(req('/co-so', { headers: { ...SPOOFED } }));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/login');
    const names = overrideNames(res);
    expect(names).not.toContain('x-adopt-next');
    expect(names).not.toContain(CURRENT_PATH_HEADER);
  });

  it('rewrite adopt: x-adopt-next là đường thật ghi đè giá trị giả mạo, current-path bị xóa', () => {
    const res = middleware(
      req('/co-so?tab=1', {
        headers: {
          ...SPOOFED,
          'sec-fetch-dest': 'document',
          'sec-fetch-mode': 'navigate',
        },
        cookie: `${SSO_COOKIE}=00000000-0000-4000-8000-000000000048`,
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(res.headers.get('x-middleware-request-x-adopt-next')).toBe(
      '/co-so?tab=1',
    );
    expect(overrideNames(res)).not.toContain(CURRENT_PATH_HEADER);
  });

  it('trang có cookie phiên: current-path là đường thật, x-adopt-next giả mạo bị xóa', () => {
    const res = middleware(
      req('/co-so?tab=2', {
        headers: { ...SPOOFED },
        cookie: `${SESSION_COOKIE}=phien-bff-r48`,
      }),
    );
    expect(res.status).toBe(200);
    expect(
      res.headers.get(`x-middleware-request-${CURRENT_PATH_HEADER}`),
    ).toBe('/co-so?tab=2');
    expect(overrideNames(res)).not.toContain('x-adopt-next');
  });
});

describe('vòng 48 S4 — guard rà soát CSRF/path mã hóa/open redirect/header', () => {
  it('GET phá trạng thái path mã hóa (%72) gọi hộ same-site vẫn 403', async () => {
    for (const path of [
      '/api/auth/%72eturn-sso-home',
      '/api/auth/sso-%61dopt',
    ]) {
      const res = middleware(
        req(path, {
          headers: {
            'sec-fetch-dest': 'image',
            'sec-fetch-mode': 'no-cors',
            'sec-fetch-site': 'same-site',
          },
          cookie: `${SESSION_COOKIE}=phien-bff-r48`,
        }),
      );
      expect(res.status).toBe(403);
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    }
  });

  it('POST same-site cổng khác (Origin lệch cổng) vẫn 403 không echo Origin', async () => {
    const res = middleware(
      req('/api/base', {
        method: 'POST',
        headers: { origin: 'http://127.0.0.1:9999' },
        cookie: `${SESSION_COOKIE}=phien-bff-r48`,
      }),
    );
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('9999');
  });

  it('đích ?next= protocol-relative/mã hóa/backslash đều về trang chủ', () => {
    for (const next of [
      '//host-la.example',
      '/%2f%2fhost-la.example',
      '/\\host-la.example',
      'https://host-la.example',
      '/api/auth/return-sso-home',
    ]) {
      expect(resolveSafeNextPath(next)).toBe('/');
    }
    expect(resolveSafeNextPath('/co-so?tab=1')).toBe('/co-so?tab=1');
  });
});
