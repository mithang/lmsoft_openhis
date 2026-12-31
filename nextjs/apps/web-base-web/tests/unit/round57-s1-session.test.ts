import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
  resolvePresentedSessionId,
  sessionCookieHeader,
  sessionCookieSecureAttr,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 57 S1 web-base-web, nền V2.2 6ce914557 — rà soát
 * session/auth/middleware, phạm vi lib/session.ts (không
 * Shell.tsx, không merge/push, parent tích hợp).
 *
 * Quy trình: (1) Planning — đọc lib/session, lib/app-org-auth
 * và middleware, đối chiếu các vòng 54–56 để không lặp việc;
 * (2) Review — senior tự duyệt: CSRF/redirect ở middleware và
 * ký cookie/trần tuyệt đối ở session đã kín các vòng trước,
 * khuyết thật còn ở cách nhận diện môi trường vận hành thật;
 * (3) Development — test đỏ trước, sửa tối thiểu fail-closed;
 * (4) Testing — targeted + hồi quy session, không build,
 * không đăng nhập thật; (5) Review — đọc lại diff, tiếng
 * Việt có dấu; (6) Publishing — chỉ commit branch slice,
 * không merge/push.
 *
 * Khuyết thật: ba chốt an toàn của session đều so NODE_ENV
 * đúng từng ký tự với 'production' — thiếu secret mạnh thì
 * createSession phải throw (dot-3384), cookie id trần phải
 * bị từ chối, cookie phải mang Secure (vòng 43 S5). Nhưng
 * biến môi trường do người vận hành/custom server đặt rất dễ
 * lệch hoa-thường hoặc thừa khoảng trắng ('Production',
 * 'PRODUCTION', ' production ' — họ biến thể vòng 55/56 đã
 * đóng ở phía dữ liệu): cả ba chốt cùng fail-open một lúc,
 * cổng vận hành thật mint phiên trần không ký, nhận id trần
 * trình thẳng và cấp cookie không Secure mà không báo lỗi
 * cấu hình nào. Nay nhận diện môi trường vận hành thật theo
 * giá trị đã cắt khoảng trắng, không phân biệt hoa-thường;
 * giá trị khác ('development', 'test', 'staging', 'prod',
 * 'productionx', rỗng) giữ nguyên hành vi cũ, không tự đoán
 * bí danh.
 */
const STRONG = 'round57-secret-du-dai-32-ky-tu-tro-len';
const operator = { userId: 'u57', userCode: 'NV57', userName: 'Kiểm thử vòng 57' };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 57 S1 — NODE_ENV biến thể hoa-thường/khoảng trắng vẫn là vận hành thật', () => {
  it.each(['Production', 'PRODUCTION', ' production ', '\tProduction\n'])(
    '%j thiếu secret mạnh: throw cấu hình, từ chối id trần, cookie Secure',
    (nodeEnv) => {
      // Tạo phiên trần lúc phát triển để có id thật trình kèm.
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('BFF_SESSION_SECRET', '');
      vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
      const { id, expiresAt } = createSession(operator);
      expect(getSession(id)?.userCode).toBe('NV57');

      vi.stubEnv('NODE_ENV', nodeEnv);
      expect(productionSessionSecretError()).toMatch(/BFF_SESSION_SECRET/);
      expect(() => createSession(operator)).toThrow(/BFF_SESSION_SECRET/);
      expect(resolvePresentedSessionId(id)).toBeNull();
      expect(getSession(id)).toBeNull();
      expect(sessionCookieSecureAttr()).toBe('; Secure');
      expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');
      expect(clearSessionCookieHeader()).toContain('; Secure');

      // Hủy bằng id trần UUID vẫn được (hướng an toàn, đăng xuất).
      destroySession(id);
      vi.stubEnv('NODE_ENV', 'development');
      expect(getSession(id)).toBeNull();
    },
  );

  it('biến thể vận hành thật + secret mạnh: cookie ký + Secure, chỉ nhận signed', () => {
    vi.stubEnv('NODE_ENV', ' Production ');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    expect(productionSessionSecretError()).toBeNull();
    const { id, expiresAt } = createSession(operator);
    const value = sessionCookieValue(id);
    expect(value.startsWith(`${id}.`)).toBe(true);
    expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');
    expect(getSession(value)?.userCode).toBe('NV57');
    expect(getSession(id)).toBeNull();
    destroySession(value);
    expect(getSession(value)).toBeNull();
  });

  it.each(['development', 'Development', ' test ', 'staging', 'prod', 'productionx', ''])(
    '%j không phải vận hành thật: giữ luồng trần cũ, không ép Secure',
    (nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('BFF_SESSION_SECRET', '');
      vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
      expect(productionSessionSecretError()).toBeNull();
      const { id, expiresAt } = createSession(operator);
      expect(sessionCookieValue(id)).toBe(id);
      expect(sessionCookieSecureAttr()).toBe('');
      expect(sessionCookieHeader(id, expiresAt)).not.toContain('; Secure');
      expect(getSession(id)?.userCode).toBe('NV57');
      destroySession(id);
      expect(getSession(id)).toBeNull();
    },
  );
});
