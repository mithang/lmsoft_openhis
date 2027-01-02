import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession, destroySession } from '@/lib/session';
import { resolveSsoAdoptSession } from '@/lib/sso-adopt';

/**
 * Vòng 81 S1b (residual vòng 80): đăng xuất đã chặn mọi token
 * SSO đã từng validate ở cổng này của cùng người, nhưng token
 * SSO của cùng người CHƯA từng validate ở cổng này (trình
 * duyệt/hồ sơ khác chỉ dùng cổng khác, hay tiến trình cổng này
 * vừa khởi động lại) thì không có vân tay trong bộ nhớ để ghi
 * dấu thu hồi — khóa Redis của token đó vẫn sống nên điều
 * hướng kế tiếp sso-adopt mint lại phiên cho đúng người vừa
 * đăng xuất, không cần mật khẩu.
 *
 * OperatorModel gốc luôn mang LoginTime (BuildLoginStatusOpr
 * đặt DateTime.Now lúc đăng nhập SSO) nên mốc đăng xuất đã
 * chứng minh phân biệt được token cấp trước đăng xuất với
 * token đăng nhập lại sau đăng xuất: token của cùng người có
 * LoginTime không sau mốc đăng xuất (hoặc thiếu/không đọc
 * được LoginTime, không chứng minh được cấp sau) bị từ chối
 * adopt fail-closed và không được gia hạn TTL Redis; token
 * đăng nhập lại sau đăng xuất, token của người khác và token
 * khi chưa từng đăng xuất ở cổng này giữ nguyên hành vi cũ.
 * Redis giả, không đăng nhập thật.
 */

// Token giả ghép mảnh tại chỗ, không phải bí mật thật.
function fakeToken(suffix: string): string {
  return ['f1111111', '2222', '4333', '8444', `5555555555${suffix}`].join('-');
}

function redisOperator(
  userId: string,
  userCode: string,
  loginTime?: string,
): string {
  return JSON.stringify({
    UserId: userId,
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-r81',
    TopOrganizeId: 'org-r81',
    ...(loginTime === undefined ? {} : { LoginTime: loginTime }),
  });
}

function fakeRedis(raw: string | null) {
  return {
    get: vi.fn().mockResolvedValue(raw),
    expire: vi.fn().mockResolvedValue(1),
    del: vi.fn().mockResolvedValue(1),
  };
}

function logoutReq(sessionId: string): NextRequest {
  return new NextRequest('http://127.0.0.1:3020/api/auth/logout', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: `${SESSION_COOKIE}=${sessionId}`,
    },
  });
}

async function directLogout(userId: string, userCode: string): Promise<void> {
  const presented = createSession({ userId, userCode });
  try {
    const res = await logoutPOST(logoutReq(presented.id));
    expect(res.status).toBe(200);
  } finally {
    destroySession(presented.id);
  }
}

describe('mrqc r81 s1 — đăng xuất chặn token SSO chưa từng validate ở cổng này', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('token chưa từng validate, cấp trước đăng xuất: không adopt hồi sinh, không gia hạn TTL', async () => {
    await directLogout('user-r81-a', '000811');
    const unknownToken = fakeToken('01');
    const raw = redisOperator(
      'user-r81-a',
      '000811',
      new Date(Date.now() - 60_000).toISOString(),
    );
    const redis = fakeRedis(raw);
    const resurrect = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: unknownToken,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
    expect(redis.expire).not.toHaveBeenCalled();
  });

  it('token chưa từng validate, thiếu LoginTime sau đăng xuất: fail-closed về đăng nhập', async () => {
    await directLogout('user-r81-b', '000812');
    const resurrect = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: fakeToken('02'),
      client: fakeRedis(redisOperator('user-r81-b', '000812')),
    });
    expect(resurrect.kind).toBe('login');
  });

  it('đăng nhập lại sau đăng xuất (LoginTime sau mốc đăng xuất): adopt bình thường', async () => {
    await directLogout('user-r81-c', '000813');
    // LoginTime sau mốc đăng xuất mô phỏng lần đăng nhập SSO
    // mới diễn ra sau khi đăng xuất xong.
    const raw = redisOperator(
      'user-r81-c',
      '000813',
      new Date(Date.now() + 5_000).toISOString(),
    );
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: fakeToken('03'),
      client: fakeRedis(raw),
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') destroySession(adopted.sessionId);
  });

  it('trùng userCode nhưng khác userId là người khác: token cũ của họ vẫn adopt được', async () => {
    await directLogout('user-r81-d', '000814');
    const raw = redisOperator(
      'user-r81-e',
      '000814',
      new Date(Date.now() - 60_000).toISOString(),
    );
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: fakeToken('04'),
      client: fakeRedis(raw),
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') destroySession(adopted.sessionId);
  });

  it('chưa từng đăng xuất ở cổng này: token LoginTime cũ vẫn adopt như cũ', async () => {
    const raw = redisOperator(
      'user-r81-f',
      '000815',
      new Date(Date.now() - 60_000).toISOString(),
    );
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: fakeToken('05'),
      client: fakeRedis(raw),
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') destroySession(adopted.sessionId);
  });
});
