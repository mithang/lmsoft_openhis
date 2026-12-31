import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE } from '@/lib/cookies';
import { checkSameOrigin, checkSsoAdoptGet } from '@/lib/csrf';
import { middleware } from '@/middleware';

/**
 * Vòng 54 S5 web-base-web, nền V2.2 2aba93792 — rà soát
 * session/CSRF/logout hardening, phạm vi duy nhất middleware
 * và lib xác thực (lib/csrf.ts), không đổi kiến trúc SSO.
 *
 * Quy trình 6 bước: (1) Planning — đọc middleware, lib/csrf,
 * lib/session, route đăng nhập/đăng xuất/nhận phiên SSO và
 * test khóa các vòng 29/30/39/48; (2) Review — senior tự
 * duyệt, chỉ sửa lỗ có test đỏ, không đổi kiến trúc SSO;
 * (3) Development — test đỏ trước, sửa tối thiểu fail-closed;
 * (4) Testing — targeted + hồi quy CSRF/session/middleware,
 * không build, không đăng nhập thật, không gọi upstream;
 * (5) Review — đọc lại diff, tiếng Việt có dấu;
 * (6) Publishing — chỉ commit branch slice, không merge/push
 * (parent tích hợp).
 *
 * Khuyết thật thứ nhất: cổng CSRF cho hai GET phá trạng thái
 * (return-sso-home hủy phiên vòng 30 S1, sso-adopt mint/đổi
 * danh tính phiên vòng 39 S3) so exact trên path đã giải mã
 * nhưng chưa chuẩn hóa slash lặp. Biến thể `//api/auth/...`
 * và `/api//auth/...` không khớp exact nên bỏ qua kiểm
 * Sec-Fetch-Site, trong khi Next tự chuẩn hóa slash lặp về
 * route thật bằng redirect 308 (normalizeRepeatedSlashes ở
 * base-server) và proxy chuẩn hóa nội bộ cũng đưa về đúng
 * handler — an toàn của đường hủy/đổi phiên vì thế phụ
 * thuộc vòng chuẩn hóa thứ hai có qua lại middleware hay
 * không, thay vì fail-closed ngay tại cổng CSRF như biến
 * thể mã hóa phần trăm đã đóng ở vòng 30. Nay middleware
 * chuẩn hóa slash lặp (và dấu gạch chéo ngược, đoạn chấm
 * sau giải mã) trước khi so exact; điều hướng cùng cổng
 * tới biến thể vẫn qua như đường chuẩn.
 *
 * Khuyết thật thứ hai: dự phòng Origin/Referer của
 * checkSsoAdoptGet (browser cũ thiếu Sec-Fetch-Site) chỉ so
 * hostname, không xét userinfo và không xét Origin mang
 * path/query/hash như checkSameOrigin vòng 29 — Origin tự
 * chế dạng `http://ke-la@127.0.0.1:5208/duong-dan` vẫn qua
 * cổng nhận phiên dù Origin thật của browser không bao giờ
 * mang userinfo/path. Kèm theo, host đích chỉ bị loại khi
 * chứa khoảng trắng/gạch chéo/@ nên `127.0.0.1:abc`,
 * `127.0.0.1:` hay `[::1]xyz` vẫn cho hostname khớp ở
 * đường adopt. Nay dự phòng adopt xét userinfo/path như
 * checkSameOrigin (Referer vẫn được mang path, khác cổng
 * cùng hostname vẫn là SSO hợp lệ) và host đích phải đúng
 * dạng hostname/IP[:cổng số 1-65535] hoặc [IPv6][:cổng].
 */
const HOST = '127.0.0.1:3538';
const ORIGIN = `http://${HOST}`;

function req(
  path: string,
  init: { method?: string; headers?: Record<string, string> } = {},
): NextRequest {
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      host: HOST,
      cookie: `${SESSION_COOKIE}=phien-gia-lap`,
      ...(init.headers ?? {}),
    },
  });
}

function headersOf(map: Record<string, string>): Headers {
  return new Headers(map);
}

describe('vòng 54 S5 — GET phá trạng thái: biến thể slash lặp vẫn qua cổng CSRF', () => {
  it('img cross-site tới //api/auth/return-sso-home -> 403, không lách exact-match', async () => {
    const res = middleware(
      req('//api/auth/return-sso-home', {
        headers: { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'image' },
      }),
    );
    expect(res.status).toBe(403);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.clone().json()) as Record<string, unknown>;
    expect(body.kind).toBe('CSRF_ORIGIN_FORBIDDEN');
  });

  it('img same-site tới /api//auth/return-sso-home -> 403 như đường chuẩn', () => {
    const res = middleware(
      req('/api//auth/return-sso-home', {
        headers: { 'sec-fetch-site': 'same-site', 'sec-fetch-dest': 'image' },
      }),
    );
    expect(res.status).toBe(403);
  });

  it('điều hướng cross-site tới /api/auth//sso-adopt -> 403, không mint phiên gọi hộ', () => {
    const res = middleware(
      req('/api/auth//sso-adopt', {
        headers: {
          'sec-fetch-site': 'cross-site',
          'sec-fetch-dest': 'document',
          'sec-fetch-mode': 'navigate',
        },
      }),
    );
    expect(res.status).toBe(403);
  });

  it('điều hướng cùng cổng tới biến thể slash lặp và đường chuẩn vẫn qua cổng', () => {
    for (const path of [
      '//api/auth/return-sso-home',
      '/api/auth/return-sso-home',
      '/api/auth//sso-adopt',
    ]) {
      const res = middleware(
        req(path, {
          headers: {
            'sec-fetch-site': 'same-origin',
            'sec-fetch-dest': 'document',
            'sec-fetch-mode': 'navigate',
          },
        }),
      );
      expect(res.status, path).toBe(200);
    }
  });

  it('đăng xuất POST cùng cổng qua, khác cổng cùng host bị chặn như cũ', () => {
    const ok = middleware(
      req('/api/auth/logout', {
        method: 'POST',
        headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin' },
      }),
    );
    expect(ok.status).toBe(200);
    const blocked = middleware(
      req('/api/auth/logout', {
        method: 'POST',
        headers: {
          origin: 'http://127.0.0.1:5208',
          'sec-fetch-site': 'same-site',
        },
      }),
    );
    expect(blocked.status).toBe(403);
  });
});

describe('vòng 54 S5 — dự phòng Origin/Referer của sso-adopt xét như checkSameOrigin', () => {
  it('SSO khác cổng cùng hostname: Origin chuẩn và Referer mang path vẫn qua', () => {
    expect(
      checkSsoAdoptGet(
        headersOf({ host: HOST, origin: 'http://127.0.0.1:5208' }),
      ).ok,
    ).toBe(true);
    expect(
      checkSsoAdoptGet(
        headersOf({
          host: HOST,
          referer: 'http://127.0.0.1:5208/trang-chu-sso',
        }),
      ).ok,
    ).toBe(true);
    expect(checkSsoAdoptGet(headersOf({ host: HOST })).ok).toBe(true);
  });

  it('Origin mang userinfo hoặc path/query/hash -> chặn, không chỉ so hostname', () => {
    for (const origin of [
      'http://ke-la@127.0.0.1:5208',
      'http://127.0.0.1:5208/duong-dan',
      'http://127.0.0.1:5208?next=/co-so',
      'http://127.0.0.1:5208#phan-doan',
    ]) {
      expect(
        checkSsoAdoptGet(headersOf({ host: HOST, origin })).ok,
        origin,
      ).toBe(false);
    }
    expect(
      checkSsoAdoptGet(
        headersOf({ host: HOST, referer: 'http://ke-la@127.0.0.1:5208/' }),
      ).ok,
    ).toBe(false);
  });

  it('host đích hỏng dạng cổng/IPv6 -> chặn ở cả adopt lẫn ghi cùng cổng', () => {
    for (const host of ['127.0.0.1:abc', '127.0.0.1:', '127.0.0.1:99999', '[::1]xyz', '[::1]:abc', ':3538']) {
      expect(
        checkSsoAdoptGet(
          headersOf({ host, origin: 'http://127.0.0.1:5208' }),
        ).ok,
        host,
      ).toBe(false);
    }
    expect(
      checkSameOrigin(
        headersOf({ host: '[::1]xyz', origin: 'http://[::1]' }),
      ).ok,
    ).toBe(false);
  });

  it('host IPv6 đúng dạng vẫn qua adopt khác cổng và ghi cùng cổng', () => {
    expect(
      checkSsoAdoptGet(
        headersOf({ host: '[::1]:3538', origin: 'http://[::1]:5208' }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        headersOf({ host: '[::1]:3538', origin: 'http://[::1]:3538' }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(headersOf({ host: HOST, origin: ORIGIN })).ok,
    ).toBe(true);
  });
});
