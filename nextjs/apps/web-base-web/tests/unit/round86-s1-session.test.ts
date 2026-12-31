import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  identitySigningSecret,
  identityVerificationSecrets,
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
 * Vòng 86 S1 web-base-web, nền 85dcb78b8 — residual bí mật
 * biến thể của chốt secret vòng 7/57/59: cả ba chốt
 * (sessionSecret/identitySigningSecret ở lib/env.ts,
 * strongSessionSecret ở lib/session.ts) chỉ so đúng từng ký
 * tự với mặc định dev trong repo rồi đếm độ dài >= 32, nên
 * mặc định dev lặp lại hai lần (36 ký tự), viết hoa, đổi dấu
 * phân cách, chèn ký tự vô hình/toàn chiều/leet hay viết
 * ngược đều qua cả ba chốt như secret mạnh: cookie phiên và
 * identitySig được ký bằng giá trị ai đọc repo cũng suy ra
 * được, production không báo lỗi cấu hình (fail-open). Nay
 * một chuẩn hóa dùng chung ở lib/env.ts nhận diện mọi biến
 * thể chứa mẫu mặc định dev (NFKC, hạ hoa-thường, bỏ ký tự
 * vô hình/biến thể và dấu phân cách, gấp leet, xét cả chiều
 * ngược) và cả ba chốt cùng từ chối như mặc định dev gốc:
 * production throw/báo lỗi, không ký identity, PREVIOUS
 * biến thể là lỗi cấu hình. Secret thật đủ dài không chứa
 * mẫu, secret ngắn/thiếu/mặc định gốc và []/0/false/null
 * thật ở trường passthrough giữ nguyên hành vi cũ.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/env.ts + src/lib/session.ts + test này,
 * không merge/push, không HO71, không Shell.tsx) → Review
 * (đối chiếu ba chốt secret vòng 7/57/59 và chuẩn hóa khóa
 * vòng 76/77) → Development (test đỏ trước, sửa tối thiểu)
 * → Testing (targeted vitest + hồi quy secret, tsc nếu RAM
 * đủ) → Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 */
const DEV = 'dev-only-change-me';
const STRONG = 'r86-secret-that-du-dai-32-ky-tu-tro-len-x';
const VARIANTS = [
  DEV + DEV,
  `${DEV}-${DEV}`,
  'DEV-ONLY-CHANGE-ME-DEV-ONLY-CHANGE-ME',
  'dev_only_change_me.dev_only_change_me',
  'dev\u200bonly-change-me-dev-only-change-me',
  '\uff44\uff45\uff56-only-change-me-dev-only-change-me',
  'dev0nlych4ngeme-dev0nlych4ngeme',
  'em-egnahc-ylno-ved-em-egnahc-ylno-ved',
  `x${DEV}x${DEV}`,
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 86 S1 — biến thể mặc định dev fail-closed ở mọi chốt secret', () => {
  it('production: biến thể lặp/đổi dạng vẫn throw và báo lỗi cấu hình', () => {
    for (const variant of VARIANTS) {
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
          createSession({ userId: 'u-86', userCode: 'NV86' } as never),
        variant,
      ).toThrow(/BFF_SESSION_SECRET/);
    }
  });

  it('không ký identity bằng biến thể, PREVIOUS biến thể là lỗi cấu hình', () => {
    for (const variant of VARIANTS) {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('BFF_SESSION_SECRET', variant);
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
      expect(identitySigningSecret(), variant).toBeNull();
      expect(identityVerificationSecrets(), variant).toBeNull();
      // Ngoài production cookie không ký bằng biến thể đã biết.
      const session = createSession({
        userId: 'u-86',
        userCode: 'NV86',
      } as never);
      expect(sessionCookieValue(session.id), variant).toBe(session.id);
      destroySession(session.id);
    }
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', DEV + DEV);
    expect(identityVerificationSecrets()).toBeNull();
  });

  it('secret thật đủ dài giữ nguyên, []/0/false/null thật không đổi', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(sessionSecret()).toBe(STRONG);
    expect(identitySigningSecret()).toBe(STRONG);
    expect(identityVerificationSecrets()).toEqual([STRONG]);
    expect(productionSessionSecretError()).toBeNull();
    expect(productionIdentitySecretError()).toBeNull();
    const session = createSession({
      userId: 'u-86',
      userCode: 'NV86',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    expect(sessionCookieValue(session.id)).not.toBe(session.id);
    expect(getSession(sessionCookieValue(session.id))).toMatchObject({
      userCode: 'NV86',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(sessionCookieValue(session.id));
  });
});
