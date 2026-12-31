import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  identitySigningSecret,
  identityVerificationSecrets,
  isKnownDevSessionSecret,
  productionIdentitySecretError,
  sessionSecret,
} from '@/lib/env';
import {
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 89 S1 web-base-web, nền 83cf8c774 — residual đồng
 * dạng/dấu/leet mở rộng của chốt secret vòng 86 S1: helper
 * dùng chung isKnownDevSessionSecret ở lib/env.ts mới gấp
 * NFKC, hạ hoa-thường, bỏ ký tự định dạng vô hình/biến thể
 * và dấu phân cách, gấp leet hẹp (0/1/3/4/5/7/@/$) rồi xét
 * mẫu mặc định dev cả chiều ngược, nhưng chưa gấp đồng dạng
 * Cyrillic/Hy Lạp/chữ nhỏ-caps/script như các fold khóa vòng
 * 74/76/77/78, chưa bỏ dấu tổ hợp (NFKC còn gộp e + dấu
 * sắc thành é nên mẫu lệch một dấu) và chưa gấp leet 6/9
 * thành g hay 1/! thành l. Mặc định dev lặp hai lần với
 * một chữ đồng dạng/có dấu/leet mở rộng vì thế đủ dài
 * >= 32 và qua cả ba chốt (sessionSecret/
 * identitySigningSecret ở lib/env.ts, strongSessionSecret ở
 * lib/session.ts) như secret mạnh: cookie phiên và
 * identitySig ký bằng giá trị ai đọc repo cũng suy ra được,
 * production không báo lỗi cấu hình (fail-open). Nay helper
 * gấp cùng họ đồng dạng như fold khóa, bỏ dấu tổ hợp sau
 * NFD và gấp leet mở rộng (6/9 -> g, xét 1/!/| như l bên
 * cạnh i) trước khi so mẫu: biến thể đồng dạng/dấu/leet
 * của mặc định dev bị từ chối như mặc định gốc ở mọi chốt,
 * PREVIOUS biến thể là lỗi cấu hình. Secret thật đủ dài
 * không chứa mẫu, secret ngắn/thiếu/mặc định gốc và
 * []/0/false/null thật ở trường passthrough giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/env.ts + test này, không merge/push, không
 * HO71, không Shell.tsx) → Review (đối chiếu vòng 86 S1 và
 * fold khóa vòng 74/76/77/78) → Development (test đỏ trước,
 * sửa tối thiểu fail-closed) → Testing (targeted vitest +
 * hồi quy secret vòng 86/59/57, tsc nếu RAM đủ) → Review
 * (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ
 * commit branch slice, parent tích hợp).
 */
const STRONG = 'r89-secret-that-du-dai-32-ky-tu-tro-len-x';
const VARIANTS = [
  // Đồng dạng Cyrillic: е (U+0435) và о (U+043E) thay e/o.
  'd\u0435v-\u043enly-change-me-d\u0435v-\u043enly-change-me',
  // Đồng dạng Hy Lạp: ε (U+03B5), ο (U+03BF), α (U+03B1).
  'd\u03b5v-\u03bfnly-ch\u03b1nge-me-d\u03b5v-\u03bfnly-ch\u03b1nge-me',
  // Có dấu sẵn và dấu tổ hợp (NFKC gộp thành é).
  'd\u00e9v-only-change-me-d\u00e9v-only-change-me',
  'de\u0301v-only-change-me-de\u0301v-only-change-me',
  // Chữ script/alpha/small-caps nhìn như g/a/dev.
  'dev-only-chan\u0261e-me-dev-only-chan\u0261e-me',
  'dev-only-ch\u0251nge-me-dev-only-ch\u0251nge-me',
  '\u1d05\u1d07\u1d65-only-change-me-\u1d05\u1d07\u1d65-only-change-me',
  // Leet mở rộng: 9/6 thay g, 1 thay l (không phải i).
  'dev-only-chan9e-me-dev-only-chan9e-me',
  'dev-only-chan6e-me-dev-only-chan6e-me',
  'dev-0n1y-chan9e-me-dev-0n1y-chan9e-me',
  'dev-on!y-change-me-dev-on!y-change-me',
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 89 S1 — biến thể đồng dạng/dấu/leet của mặc định dev fail-closed', () => {
  it('production: mọi biến thể vẫn throw và báo lỗi cấu hình', () => {
    for (const variant of VARIANTS) {
      expect(variant.length, variant).toBeGreaterThanOrEqual(32);
      expect(isKnownDevSessionSecret(variant), variant).toBe(true);
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('BFF_SESSION_SECRET', variant);
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
      expect(sessionSecret, variant).toThrow(/BFF_SESSION_SECRET/);
      expect(productionSessionSecretError(), variant).toMatch(
        /BFF_SESSION_SECRET/,
      );
      expect(productionIdentitySecretError(), variant).toMatch(
        /BFF_SESSION_SECRET/,
      );
      expect(
        () =>
          createSession({ userId: 'u-89', userCode: 'NV89' } as never),
        variant,
      ).toThrow(/BFF_SESSION_SECRET/);
    }
  });

  it('không ký identity/cookie bằng biến thể, PREVIOUS biến thể là lỗi cấu hình', () => {
    for (const variant of VARIANTS) {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('BFF_SESSION_SECRET', variant);
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
      expect(identitySigningSecret(), variant).toBeNull();
      expect(identityVerificationSecrets(), variant).toBeNull();
      const session = createSession({
        userId: 'u-89',
        userCode: 'NV89',
      } as never);
      expect(sessionCookieValue(session.id), variant).toBe(session.id);
      destroySession(session.id);
    }
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', VARIANTS[0]);
    expect(identityVerificationSecrets()).toBeNull();
  });

  it('secret thật đủ dài giữ nguyên, []/0/false/null thật không đổi', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(isKnownDevSessionSecret(STRONG)).toBe(false);
    expect(sessionSecret()).toBe(STRONG);
    expect(identitySigningSecret()).toBe(STRONG);
    expect(identityVerificationSecrets()).toEqual([STRONG]);
    expect(productionSessionSecretError()).toBeNull();
    expect(productionIdentitySecretError()).toBeNull();
    const session = createSession({
      userId: 'u-89',
      userCode: 'NV89',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    expect(sessionCookieValue(session.id)).not.toBe(session.id);
    expect(getSession(sessionCookieValue(session.id))).toMatchObject({
      userCode: 'NV89',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(sessionCookieValue(session.id));
  });
});
