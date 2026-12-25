import { describe, expect, it } from 'vitest';
import {
  adoptTargetFromRequest,
  resolveAdoptTarget,
} from '@/lib/login-target';

/**
 * dot-2714 review130 slice6 — session/BFF/return-url residual sau
 * dot-2707. resolveAdoptTarget chỉ kiểm đích là path nội bộ, chưa
 * chặn đích trỏ thẳng vào chính endpoint auth:
 * - next=/api/auth/sso-adopt?next=... : route adopt mint/refresh
 *   session rồi 302 về chính nó — vòng redirect vô hạn
 *   (ERR_TOO_MANY_REDIRECTS), mỗi vòng validate Redis + slide
 *   session. Link độc gửi nạn nhân (cookie SSO SameSite=Lax đi kèm
 *   điều hướng top-level) là kích được, không cần nạn nhân thao tác.
 * - next=/api/auth/return-sso-home : adopt vừa mint session xong
 *   redirect sang endpoint hủy phiên — logout CSRF qua return-url.
 * - next=/api/auth/logout|session|client-ip|login : đích là API
 *   auth (405/JSON), không phải trang deep link hợp lệ; middleware
 *   chỉ đặt next=<page path>, LoginForm chỉ cần đích trang.
 * Đích auth phải fail-closed về `/` như đích ngoài, kể cả biến thể
 * encoded/dot-segment/trailing-slash mà router chuẩn hoá về cùng
 * endpoint. Trang thường (kể cả path chứa "auth" không phải
 * /api/auth/) giữ nguyên.
 */
describe('dot2714 resolveAdoptTarget — đích endpoint auth fail-closed', () => {
  it('next trỏ sso-adopt (loop) / return-sso-home (hủy phiên) -> /', () => {
    for (const next of [
      '/api/auth/sso-adopt',
      '/api/auth/sso-adopt?next=/to-chuc',
      '/api/auth/sso-adopt?next=/api/auth/sso-adopt%3Fnext%3D/to-chuc',
      '/api/auth/return-sso-home',
      '/api/auth/logout',
      '/api/auth/session',
      '/api/auth/client-ip',
      '/api/auth/login',
      '/api/auth',
      '/api/auth/',
    ]) {
      expect(resolveAdoptTarget(next), next).toBe('/');
    }
  });

  it('biến thể encoded/dot-segment/trailing-slash về cùng endpoint -> /', () => {
    for (const next of [
      '/api/auth/sso-adopt/',
      '/x/../api/auth/sso-adopt?next=/to-chuc',
      '/api/auth/%73so-adopt?next=/to-chuc',
      '/%61pi/auth/return-sso-home',
      '/api%2fauth%2fsso-adopt?next=/to-chuc',
      '/api/auth/%2e%2e/auth/sso-adopt',
      '/api//auth/sso-adopt?next=/to-chuc',
      '/API/AUTH/SSO-ADOPT?next=/to-chuc',
    ]) {
      expect(resolveAdoptTarget(next), next).toBe('/');
    }
  });

  it('adoptTargetFromRequest: header/query next là endpoint auth -> /', () => {
    const req = (headers: Record<string, string>, url: string) =>
      ({
        headers: { get: (n: string) => headers[n] ?? null },
        nextUrl: new URL(url),
        url,
      }) as never;
    expect(
      adoptTargetFromRequest(
        req(
          { 'x-adopt-next': '/api/auth/sso-adopt?next=/to-chuc' },
          'http://127.0.0.1:3533/api/auth/sso-adopt',
        ),
      ),
    ).toBe('/');
    expect(
      adoptTargetFromRequest(
        req(
          {},
          'http://127.0.0.1:3533/api/auth/sso-adopt?next=/api/auth/return-sso-home',
        ),
      ),
    ).toBe('/');
  });

  it('đích trang hợp lệ giữ nguyên (không hồi quy deep link)', () => {
    for (const next of [
      '/',
      '/to-chuc',
      '/du-lieu-co-ban/danh-muc-thuoc?kw=auth',
      '/apiary/auth/sso-adopt',
      '/x/api/auth/sso-adopt',
      '/auth/sso-adopt',
      '/login?next=/to-chuc',
    ]) {
      expect(resolveAdoptTarget(next), next).toBe(next);
    }
  });
});
