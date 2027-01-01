import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
  sessionCookieHeader,
} from '@/lib/session';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 26 S1 (session/auth/token): chốt secret mạnh vòng 1 mới
 * kiểm độ dài >= 32 + không phải mặc định dev, nên secret đủ dài
 * nhưng entropy thấp vẫn được coi là mạnh: một ký tự lặp 32 lần,
 * mẫu ngắn lặp cho đủ dài ('0123456789abcdef' x2,
 * 'Password123!' x3) hay từ yếu lặp ('password' x4). Ở production
 * các giá trị này qua fail-closed và ký cookie như secret thật,
 * trong khi chữ ký HMAC là oracle brute-force offline đúng như lý
 * do vòng 1 không ký bằng mặc định dev: kẻ có một cookie ký của
 * chính mình đoán được secret yếu, rồi giả chữ ký cho id phiên
 * lộ từ log/cache — signed-only mất tác dụng.
 *
 * Nay secret chỉ mạnh khi đủ dài, không mặc định dev, có ít nhất
 * 8 ký tự khác nhau và không phải một mẫu ngắn (<= 16 ký tự) lặp
 * lại. Secret ngẫu nhiên hex/base64/cụm mật khẩu thật không chạm
 * hai chốt này; secret yếu ở ngoài production cũng không dùng để
 * ký (giữ cookie trần như secret yếu vòng 1).
 */
const OPERATOR = {
  userId: 'user-r26',
  userCode: 'acc-r26',
  userName: 'Người dùng vòng 26',
  topOrganizeId: 'org-r26',
  organizeId: 'org-r26',
  roleIdList: [],
  isRoot: false,
} as unknown as OperatorModel;

const STRONG_SECRET = 'Kx9-mQ2-vR7-tL4-pW8-zN3-hJ6-sD5-fG1';
const WEAK_SECRETS = [
  'a'.repeat(32),
  'ab'.repeat(16),
  '0123456789abcdef'.repeat(2),
  'Password123!'.repeat(3),
  'password'.repeat(4),
  `x${' '.repeat(30)}y`,
];

function cookieValue(header: string): string {
  return header.split(';')[0].split('=').slice(1).join('=');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('mrqc-r26-s1 secret phiên đủ dài nhưng entropy thấp không phải secret mạnh', () => {
  it('production: secret lặp/ít ký tự khác nhau fail-closed như thiếu secret', () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const weak of WEAK_SECRETS) {
      vi.stubEnv('BFF_SESSION_SECRET', weak);
      expect(productionSessionSecretError()).toMatch(/BFF_SESSION_SECRET/);
      expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
    }
  });

  it('ngoài production: secret yếu không dùng để ký, cookie trần như cũ', () => {
    vi.stubEnv('NODE_ENV', 'development');
    for (const weak of WEAK_SECRETS) {
      vi.stubEnv('BFF_SESSION_SECRET', weak);
      const s = createSession(OPERATOR);
      const value = cookieValue(sessionCookieHeader(s.id, s.expiresAt));
      expect(value).toBe(s.id);
      expect(getSession(value)?.userCode).toBe('acc-r26');
      destroySession(s.id);
    }
  });

  it('production: chữ ký giả bằng secret yếu bị từ chối, id trần cũng bị từ chối', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const s = createSession(OPERATOR);
    const weak = 'a'.repeat(32);
    const forgedSig = createHmac('sha256', weak)
      .update(`ohis-next-session-cookie:mrqc:v1|${s.id.length}:${s.id}`)
      .digest('base64url');

    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', weak);
    expect(getSession(`${s.id}.${forgedSig}`)).toBeNull();
    expect(getSession(s.id)).toBeNull();
    destroySession(s.id);
  });

  it('secret mạnh thật và hex ngẫu nhiên 32 ký tự vẫn ký + mint ở production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const strong of [STRONG_SECRET, '0123456789abcdef0011223344556677']) {
      vi.stubEnv('BFF_SESSION_SECRET', strong);
      expect(productionSessionSecretError()).toBeNull();
      const s = createSession(OPERATOR);
      const value = cookieValue(sessionCookieHeader(s.id, s.expiresAt));
      expect(value.startsWith(`${s.id}.`)).toBe(true);
      expect(getSession(value)?.userCode).toBe('acc-r26');
      expect(getSession(s.id)).toBeNull();
      destroySession(value);
    }
  });
});
