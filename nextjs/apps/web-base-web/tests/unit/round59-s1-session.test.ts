import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  productionIdentitySecretError,
  sessionSecret,
} from '@/lib/env';
import { productionSessionSecretError } from '@/lib/session';

/**
 * Vòng 59 S1 web-base-web, nền V2.2 6babe02c2 — rà soát
 * session/auth/CSRF/middleware (không merge/push, parent
 * tích hợp).
 *
 * Quy trình: (1) Planning — đọc lib/session, lib/csrf,
 * middleware, lib/env, lib/sso-adopt, lib/identity-sig và
 * các route auth, đối chiếu test khóa vòng 54–58 để không
 * lặp việc; (2) Review — senior tự duyệt: vòng 57 đã đóng
 * biến thể hoa-thường/khoảng trắng của NODE_ENV ở ba chốt
 * trong lib/session.ts nhưng hai chốt secret còn lại trong
 * lib/env.ts vẫn so đúng từng ký tự; (3) Development —
 * test đỏ trước, sửa tối thiểu fail-closed dùng chung một
 * hàm nhận diện môi trường vận hành thật; (4) Testing —
 * targeted + hồi quy session/identity-sig, không build,
 * không đăng nhập thật; (5) Review — đọc lại diff, tiếng
 * Việt có dấu, mẫu 3 toàn màn hình không đổi (slice không
 * chạm giao diện); (6) Publishing — chỉ commit branch
 * slice, không merge/push.
 *
 * Khuyết thật (residual vòng 57): NODE_ENV='Production'
 * hoặc ' production ' mà thiếu secret mạnh thì
 * lib/session.ts đã fail-closed (createSession throw, từ
 * chối id trần, cookie Secure), nhưng lib/env.ts vẫn coi
 * là ngoài vận hành thật: sessionSecret() lặng lẽ trả mặc
 * định phát triển ai cũng biết trong repo thay vì throw,
 * và productionIdentitySecretError() trả null nên
 * callBase/getBaseToken (lib/base-api.ts) không chặn cấu
 * hình secret hỏng trước upstream như hợp đồng dot-3382 —
 * envelope/GetToken đi tiếp không ký hoặc ký bằng secret
 * yếu, lỗi chỉ lộ ở backend thay vì lỗi cấu hình rõ ràng
 * tại cổng. Nay cả hai chốt dùng chung nhận diện đã cắt
 * khoảng trắng, không phân biệt hoa-thường như vòng 57;
 * giá trị khác ('development', 'test', 'staging', 'prod',
 * 'productionx', rỗng) giữ nguyên hành vi cũ.
 */
const STRONG = 'round59-secret-du-dai-32-ky-tu-tro-len';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 59 S1 — chốt secret ở lib/env nhận diện NODE_ENV như lib/session', () => {
  it.each(['Production', 'PRODUCTION', ' production ', '\tProduction\n'])(
    '%j thiếu secret mạnh: sessionSecret throw, lỗi cấu hình identity tường minh, khớp session',
    (nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('BFF_SESSION_SECRET', '');
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
      expect(productionSessionSecretError()).toMatch(/BFF_SESSION_SECRET/);
      expect(() => sessionSecret()).toThrow(/BFF_SESSION_SECRET/);
      expect(productionIdentitySecretError()).toMatch(/BFF_SESSION_SECRET/);

      // Secret yếu/mặc định phát triển cũng không qua được.
      vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
      expect(() => sessionSecret()).toThrow(/BFF_SESSION_SECRET/);
      expect(productionIdentitySecretError()).toMatch(/BFF_SESSION_SECRET/);
      vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
      expect(() => sessionSecret()).toThrow(/BFF_SESSION_SECRET/);
      expect(productionIdentitySecretError()).toMatch(/BFF_SESSION_SECRET/);
    },
  );

  it('biến thể vận hành thật + secret mạnh: hai chốt đều qua, PREVIOUS hỏng vẫn bị chặn', () => {
    vi.stubEnv('NODE_ENV', ' Production ');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(sessionSecret()).toBe(STRONG);
    expect(productionIdentitySecretError()).toBeNull();

    // PREVIOUS đặt mà hỏng là lỗi cấu hình (dot-3382) — biến
    // thể NODE_ENV không được làm chốt này fail-open.
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', 'ngan');
    expect(productionIdentitySecretError()).toMatch(/BFF_SESSION_SECRET/);
  });

  it.each(['development', 'Development', ' test ', 'staging', 'prod', 'productionx', ''])(
    '%j không phải vận hành thật: giữ mặc định phát triển và staged như cũ',
    (nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('BFF_SESSION_SECRET', '');
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
      expect(sessionSecret()).toBe('dev-only-change-me');
      expect(productionIdentitySecretError()).toBeNull();
    },
  );
});
