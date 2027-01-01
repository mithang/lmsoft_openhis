import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resolveSsoAdoptSession,
  revokeSsoToken,
} from '@/lib/sso-adopt';
import {
  createSession,
  destroySession,
  getSession,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 46 S1 (residual vòng 45): liên kết token SSO -> phiên BFF
 * mint qua adopt được ghi bằng resolvePresentedSessionId(session.id),
 * nhưng session.id là id trần UUID nội bộ còn signed-only (secret
 * mạnh/production, vòng 1) từ chối id trần — nên ở đúng cấu hình
 * production, liên kết không bao giờ được ghi và đăng xuất thu hồi
 * token không hủy được phiên anh em mint qua adopt, dù test vòng 45
 * (cookie trần, không secret) xanh. Phiên adopt-keep trình cookie
 * đã ký nên vẫn gắn được. Nay đường gắn liên kết nội bộ nhận id
 * trần dạng UUID như destroySession/sessionCookieHeader (chỉ hủy/
 * gắn phiên đã validate, không giả danh được bằng id trần).
 */

// Fixture ghép mảnh, không phải secret thật.
const STRONG_FIXTURE = [
  'mrqc',
  'r46',
  'fixture',
  'only',
  '9f8e',
  '7d6c',
  '5b4a',
  '3210',
].join('-');

function redisOperator(userId: string, userCode: string): string {
  return JSON.stringify({
    UserId: userId,
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-1',
    TopOrganizeId: 'org-1',
  });
}

function fakeRedis(raw: string | null) {
  return {
    get: vi.fn().mockResolvedValue(raw),
    expire: vi.fn().mockResolvedValue(1),
    del: vi.fn().mockResolvedValue(1),
  };
}

describe('mrqc-r46-s1 thu hồi token SSO hủy phiên adopt khi cookie đã ký', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_FIXTURE);
    vi.stubEnv('NODE_ENV', 'production');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('hai phiên adopt cùng token ở signed-only: revoke hủy cả hai, token khác sống', async () => {
    const token = 'b1111111-2222-4333-8444-555555554601';
    const otherToken = 'b1111111-2222-4333-8444-555555554602';
    const raw = redisOperator('user-r46-a', '000461');
    const first = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    const second = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    const other = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: fakeRedis(redisOperator('user-r46-b', '000462')),
    });
    if (
      first.kind !== 'adopted' ||
      second.kind !== 'adopted' ||
      other.kind !== 'adopted'
    ) {
      throw new Error('unreachable');
    }
    const firstValue = sessionCookieValue(first.sessionId);
    const secondValue = sessionCookieValue(second.sessionId);
    const otherValue = sessionCookieValue(other.sessionId);
    try {
      // Signed-only thật sự bật: id trần không trình thẳng được.
      expect(firstValue).not.toBe(first.sessionId);
      expect(getSession(first.sessionId)).toBeNull();
      expect(getSession(firstValue)?.userId).toBe('user-r46-a');
      expect(getSession(secondValue)?.userId).toBe('user-r46-a');

      await expect(revokeSsoToken(token, fakeRedis(raw))).resolves.toBe(true);

      expect(getSession(firstValue)).toBeNull();
      expect(getSession(secondValue)).toBeNull();
      expect(getSession(otherValue)?.userId).toBe('user-r46-b');
    } finally {
      destroySession(firstValue);
      destroySession(secondValue);
      destroySession(otherValue);
    }
  });

  it('phiên trực tiếp adopt-keep bằng cookie đã ký: revoke vẫn hủy phiên đó', async () => {
    const token = 'b1111111-2222-4333-8444-555555554603';
    const direct = createSession({ userId: 'user-r46-c', userCode: '000463' });
    const directValue = sessionCookieValue(direct.id);
    try {
      const kept = await resolveSsoAdoptSession({
        sessionId: directValue,
        ssoToken: token,
        client: fakeRedis(redisOperator('user-r46-c', '000463')),
      });
      expect(kept.kind).toBe('keep');
      await revokeSsoToken(token, fakeRedis(null));
      expect(getSession(directValue)).toBeNull();
    } finally {
      destroySession(directValue);
    }
  });
});
