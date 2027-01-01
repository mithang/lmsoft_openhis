import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, getSession } from '@/lib/session';
import { revokeSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 41 S1 (residual vòng 39–40): đăng xuất mới xóa cookie SSO
 * trong trình duyệt này, token SSO phía Redis (`OHIS:<token>`)
 * vẫn sống tới hết hạn trượt — bản sao token ở máy/tab khác, hay
 * phiên BFF cổng khác chưa mint, vẫn adopt lại được đúng người
 * vừa đăng xuất mà không cần mật khẩu. Gốc .NET
 * OperatorProvider.RemoveCurrent() xóa cả cookie lẫn
 * RedisHelper.Remove(token); nay logout thành công hủy luôn khóa
 * Redis phía máy chủ (best-effort: Redis lỗi vẫn đăng xuất cục
 * bộ + xóa cookie như cũ, không kẹt người dùng trong phiên).
 * Token sai dạng GUID không chạm Redis (cổng dạng vòng 27: cookie
 * tự chế không xóa được khóa OHIS ngoài họ phiên). Request sai
 * dạng 400/415 giữ nguyên cả phiên BFF lẫn token SSO.
 * Không login thật, Redis giả qua mock ioredis.
 */

const redisState = vi.hoisted(() => ({
  delCalls: [] as string[],
  delError: null as Error | null,
  delResult: 1,
}));

vi.mock('ioredis', () => ({
  default: class FakeRedis {
    on(): this {
      return this;
    }
    async get(): Promise<string | null> {
      return null;
    }
    async expire(): Promise<number> {
      return 1;
    }
    async del(key: string): Promise<number> {
      redisState.delCalls.push(key);
      if (redisState.delError) throw redisState.delError;
      return redisState.delResult;
    }
  },
}));

const SSO_TOKEN = '11111111-2222-4333-8444-555555555555';

function logoutReq(
  sessionId: string,
  init: { query?: string; contentType?: string; ssoToken?: string } = {},
): NextRequest {
  return new NextRequest(
    `http://127.0.0.1:3020/api/auth/logout${init.query ?? ''}`,
    {
      method: 'POST',
      headers: {
        'content-type': init.contentType ?? 'application/json',
        cookie: `${SESSION_COOKIE}=${sessionId}; ${SSO_COOKIE}=${init.ssoToken ?? SSO_TOKEN}`,
      },
    },
  );
}

function makeSession(): string {
  return createSession({
    userId: 'user-r41',
    userCode: '000041',
    userName: 'Người dùng vòng 41',
    topOrganizeId: 'org-r41',
  }).id;
}

describe('mrqc-r41-s1 đăng xuất hủy token SSO phía máy chủ', () => {
  beforeEach(() => {
    redisState.delCalls = [];
    redisState.delError = null;
    redisState.delResult = 1;
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6379');
    vi.stubEnv('BFF_SESSION_SECRET', '');
  });

  it('logout thành công: DEL đúng khóa OHIS:<token>, hủy phiên BFF, xóa cả hai cookie', async () => {
    const sessionId = makeSession();

    const res = await logoutPOST(logoutReq(sessionId));

    expect(res.status).toBe(200);
    expect(getSession(sessionId)).toBeNull();
    expect(redisState.delCalls).toEqual([`OHIS:${SSO_TOKEN}`]);
    const setCookies = res.headers.getSetCookie();
    expect(setCookies.some((c) => c.startsWith(`${SESSION_COOKIE}=;`))).toBe(true);
    expect(setCookies.some((c) => c.startsWith(`${SSO_COOKIE}=;`))).toBe(true);
  });

  it('Redis lỗi khi DEL: vẫn đăng xuất cục bộ 200 + xóa cookie, không kẹt phiên', async () => {
    const sessionId = makeSession();
    redisState.delError = new Error('Redis không kết nối được');

    const res = await logoutPOST(logoutReq(sessionId));

    expect(res.status).toBe(200);
    expect(getSession(sessionId)).toBeNull();
    expect(redisState.delCalls).toEqual([`OHIS:${SSO_TOKEN}`]);
    expect(
      res.headers.getSetCookie().some((c) => c.startsWith(`${SSO_COOKIE}=;`)),
    ).toBe(true);
  });

  it('token SSO sai dạng GUID: không chạm Redis, vẫn đăng xuất cục bộ', async () => {
    const sessionId = makeSession();

    const res = await logoutPOST(
      logoutReq(sessionId, { ssoToken: 'Clinic:Token' }),
    );

    expect(res.status).toBe(200);
    expect(getSession(sessionId)).toBeNull();
    expect(redisState.delCalls).toEqual([]);
  });

  it('request sai dạng 400/415: giữ phiên BFF, không DEL token SSO', async () => {
    const sessionId = makeSession();

    const badQuery = await logoutPOST(logoutReq(sessionId, { query: '?dryRun=1' }));
    expect(badQuery.status).toBe(400);
    const badType = await logoutPOST(
      logoutReq(sessionId, { contentType: 'text/plain' }),
    );
    expect(badType.status).toBe(415);

    expect(getSession(sessionId)?.userCode).toBe('000041');
    expect(redisState.delCalls).toEqual([]);
  });

  it('revokeSsoToken: khóa đã mất (DEL=0) vẫn coi là đã hủy; lỗi/trống/sai dạng trả false', async () => {
    const del = vi.fn().mockResolvedValue(0);
    await expect(revokeSsoToken(SSO_TOKEN, { del })).resolves.toBe(true);
    expect(del).toHaveBeenCalledWith(`OHIS:${SSO_TOKEN}`);

    await expect(
      revokeSsoToken(SSO_TOKEN, {
        del: vi.fn().mockRejectedValue(new Error('lỗi Redis')),
      }),
    ).resolves.toBe(false);
    await expect(revokeSsoToken(null, { del })).resolves.toBe(false);
    await expect(revokeSsoToken('  ', { del })).resolves.toBe(false);
    await expect(revokeSsoToken('Clinic:Token', { del })).resolves.toBe(false);
    expect(del).toHaveBeenCalledTimes(1);
  });
});
