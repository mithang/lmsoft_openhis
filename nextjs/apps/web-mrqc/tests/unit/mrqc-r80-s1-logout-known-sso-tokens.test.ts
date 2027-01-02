import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, getSession } from '@/lib/session';
import { resolveSsoAdoptSession, revokeSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 80 S1 (residual họ vòng 45/49/50/78): đăng xuất đã
 * quét mọi phiên BFF cùng người trong cổng này, nhưng chỉ
 * token SSO trình kèm mới bị thu hồi/ghi dấu. Cùng một người
 * còn một token SSO khác đã từng validate ở cổng này (trình
 * duyệt/hồ sơ khác adopt trước đó) thì phiên của token đó bị
 * quét, nhưng cookie token vẫn còn sống trong Redis: lần
 * điều hướng kế tiếp middleware/requireOperator thấy cookie
 * SSO và sso-adopt mint lại phiên cho đúng người vừa đăng
 * xuất, không cần mật khẩu — quét phiên anh em vòng 49/78 bị
 * vô hiệu qua đường adopt.
 *
 * Nay khi danh tính đã chứng minh (phiên trình kèm còn sống
 * ở route đăng xuất, hoặc operator đọc từ Redis/danh tính đã
 * chứng minh trong revokeSsoToken), mọi token SSO đã chứng
 * minh của đúng người đó trong tiến trình cổng này đều bị
 * ghi dấu thu hồi theo vân tay và hủy phiên liên kết, như
 * token trình kèm vòng 45. Không giữ token thô nên không DEL
 * được khóa Redis của token khác: dấu thu hồi chỉ chặn adopt
 * trong chính cổng này; token chưa từng validate ở cổng này
 * và phiên/token ở cổng khác vẫn là residual liên cổng.
 * Người khác (khác userId kể cả trùng userCode) không bị
 * chạm; request đăng xuất sai dạng không chặn token nào.
 * Redis giả, không đăng nhập thật.
 */

// Token giả ghép mảnh tại chỗ, không phải bí mật thật.
function fakeToken(suffix: string): string {
  return ['e1111111', '2222', '4333', '8444', `5555555555${suffix}`].join('-');
}

function redisOperator(userId: string, userCode: string): string {
  return JSON.stringify({
    UserId: userId,
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-r80',
    TopOrganizeId: 'org-r80',
  });
}

function fakeRedis(raw: string | null) {
  return {
    get: vi.fn().mockResolvedValue(raw),
    expire: vi.fn().mockResolvedValue(1),
    del: vi.fn().mockResolvedValue(1),
  };
}

function logoutReq(sessionId: string, query = ''): NextRequest {
  return new NextRequest(`http://127.0.0.1:3020/api/auth/logout${query}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: `${SESSION_COOKIE}=${sessionId}`,
    },
  });
}

describe('mrqc r80 s1 — đăng xuất chặn token SSO đã biết của cùng người', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('đăng xuất trực tiếp không cookie SSO: token khác của cùng người không adopt hồi sinh được', async () => {
    const otherToken = fakeToken('01');
    const raw = redisOperator('user-r80-a', '000801');
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: fakeRedis(raw),
    });
    if (adopted.kind !== 'adopted') throw new Error('unreachable');
    const presented = createSession({
      userId: 'user-r80-a',
      userCode: '000801',
    });
    try {
      const res = await logoutPOST(logoutReq(presented.id));
      expect(res.status).toBe(200);
      expect(getSession(presented.id)).toBeNull();
      expect(getSession(adopted.sessionId)).toBeNull();

      // Cookie token ở trình duyệt khác vẫn còn, Redis giả vẫn
      // trả operator như khóa chưa bị DEL (không giữ token thô
      // để DEL): adopt trong cổng này phải về đăng nhập.
      const resurrect = await resolveSsoAdoptSession({
        sessionId: null,
        ssoToken: otherToken,
        client: fakeRedis(raw),
      });
      expect(resurrect.kind).toBe('login');
    } finally {
      destroySession(presented.id);
      destroySession(adopted.sessionId);
    }
  });

  it('thu hồi một token: token đã biết khác của cùng người cũng bị chặn adopt', async () => {
    const knownToken = fakeToken('02');
    const presentedToken = fakeToken('03');
    const raw = redisOperator('user-r80-b', '000802');
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: knownToken,
      client: fakeRedis(raw),
    });
    if (adopted.kind !== 'adopted') throw new Error('unreachable');
    try {
      await expect(
        revokeSsoToken(presentedToken, fakeRedis(raw)),
      ).resolves.toBe(true);
      expect(getSession(adopted.sessionId)).toBeNull();

      const resurrect = await resolveSsoAdoptSession({
        sessionId: null,
        ssoToken: knownToken,
        client: fakeRedis(raw),
      });
      expect(resurrect.kind).toBe('login');
    } finally {
      destroySession(adopted.sessionId);
    }
  });

  it('trùng userCode nhưng khác userId là người khác: token của họ không bị chặn', async () => {
    const otherToken = fakeToken('04');
    const otherRaw = redisOperator('user-r80-d', '000803');
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: fakeRedis(otherRaw),
    });
    if (adopted.kind !== 'adopted') throw new Error('unreachable');
    const presented = createSession({
      userId: 'user-r80-c',
      userCode: '000803',
    });
    try {
      const res = await logoutPOST(logoutReq(presented.id));
      expect(res.status).toBe(200);
      expect(getSession(adopted.sessionId)?.userId).toBe('user-r80-d');

      const again = await resolveSsoAdoptSession({
        sessionId: null,
        ssoToken: otherToken,
        client: fakeRedis(otherRaw),
      });
      expect(again.kind).toBe('adopted');
      if (again.kind === 'adopted') destroySession(again.sessionId);
    } finally {
      destroySession(presented.id);
      destroySession(adopted.sessionId);
    }
  });

  it('request đăng xuất sai dạng 400: không chặn token đã biết, phiên giữ nguyên', async () => {
    const knownToken = fakeToken('05');
    const raw = redisOperator('user-r80-e', '000804');
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: knownToken,
      client: fakeRedis(raw),
    });
    if (adopted.kind !== 'adopted') throw new Error('unreachable');
    const presented = createSession({
      userId: 'user-r80-e',
      userCode: '000804',
    });
    try {
      const res = await logoutPOST(logoutReq(presented.id, '?dryRun=1'));
      expect(res.status).toBe(400);
      expect(getSession(presented.id)?.userId).toBe('user-r80-e');
      expect(getSession(adopted.sessionId)?.userId).toBe('user-r80-e');

      const again = await resolveSsoAdoptSession({
        sessionId: null,
        ssoToken: knownToken,
        client: fakeRedis(raw),
      });
      expect(again.kind).toBe('adopted');
      if (again.kind === 'adopted') destroySession(again.sessionId);
    } finally {
      destroySession(presented.id);
      destroySession(adopted.sessionId);
    }
  });
});
