import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { destroySession } from '@/lib/session';
import {
  blockKnownSsoTokensByIdentity,
  resolveSsoAdoptSession,
  revokeSsoToken,
} from '@/lib/sso-adopt';

/**
 * Vòng 82 S1 (residual vòng 81): mốc đăng xuất theo danh tính
 * chặn adopt token SSO cấp trước đăng xuất mới nằm trong bộ
 * nhớ tiến trình — cổng khởi động lại là mất mốc, token cũ của
 * người vừa đăng xuất (chưa từng validate ở cổng này) adopt
 * hồi sinh phiên không cần mật khẩu. Nay mốc bền vững qua
 * Redis dùng chung với phiên SSO: ghi khi danh tính đã chứng
 * minh đăng xuất, đọc trước khi gia hạn TTL token lúc adopt.
 * Redis lỗi/không đọc được mốc thì fail-closed không adopt
 * (token SSO cũng nằm trong Redis nên Redis hỏng vốn đã không
 * adopt được; Redis hồi phục thì token đăng nhập lại có
 * LoginTime sau mốc adopt bình thường, không khóa vĩnh viễn).
 * Người khác trùng userCode không bị chạm, token chết không
 * chứng minh được danh tính thì không ghi mốc nào.
 * Redis giả dùng chung qua các lần nạp lại module (mô phỏng
 * khởi động lại tiến trình), không đăng nhập thật.
 */

// Token giả ghép mảnh tại chỗ, không phải bí mật thật.
function fakeToken(suffix: string): string {
  return ['a2222222', '3333', '4444', '8555', `6666666666${suffix}`].join('-');
}

function redisOperator(
  userId: string | null,
  userCode: string,
  loginTime: string,
): string {
  return JSON.stringify({
    ...(userId === null ? {} : { UserId: userId }),
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-r82',
    TopOrganizeId: 'org-r82',
    LoginTime: loginTime,
  });
}

interface FakeStore {
  map: Map<string, string>;
  failMget: boolean;
  failEval: boolean;
  evalCalls: unknown[][];
  expireCalls: string[];
}

/**
 * Redis giả có trạng thái dùng chung: `eval` mô phỏng hợp đồng
 * script ghi mốc phía production (chỉ ghi khi mốc mới không cũ
 * hơn mốc đã lưu ở từng khóa — mốc mới nhất thắng, không lùi).
 */
function makeFakeRedis(store: FakeStore) {
  return {
    get: vi.fn(async (key: string) => store.map.get(key) ?? null),
    expire: vi.fn(async (key: string) => {
      store.expireCalls.push(key);
      return store.map.has(key) ? 1 : 0;
    }),
    del: vi.fn(async (...keys: unknown[]) =>
      keys.reduce<number>(
        (count, key) =>
          count + (typeof key === 'string' && store.map.delete(key) ? 1 : 0),
        0,
      ),
    ),
    mget: vi.fn(async (...keys: string[]) => {
      if (store.failMget) throw new Error('Redis không đọc được');
      return keys.map((key) => store.map.get(key) ?? null);
    }),
    eval: vi.fn(async (...args: unknown[]) => {
      store.evalCalls.push(args);
      if (store.failEval) throw new Error('Redis không ghi được');
      const numKeys = args[1] as number;
      const keys = args.slice(2, 2 + numKeys) as string[];
      const value = args[2 + numKeys] as string;
      const cutoffMs = Number(args[3 + numKeys]);
      for (const key of keys) {
        const existing = store.map.get(key);
        let existingCutoff = Number.NEGATIVE_INFINITY;
        if (existing) {
          try {
            existingCutoff = Number(
              (JSON.parse(existing) as { cutoffMs?: unknown }).cutoffMs,
            );
          } catch {
            existingCutoff = Number.NEGATIVE_INFINITY;
          }
        }
        if (!(existingCutoff > cutoffMs)) store.map.set(key, value);
      }
      return keys.length;
    }),
  };
}

function newStore(): FakeStore {
  return {
    map: new Map(),
    failMget: false,
    failEval: false,
    evalCalls: [],
    expireCalls: [],
  };
}

function watermarkKeys(store: FakeStore): string[] {
  return [...store.map.keys()].filter((key) => key.includes('LogoutCutoff'));
}

/** Nạp lại module như tiến trình vừa khởi động lại (bộ nhớ trống). */
async function freshSsoAdopt() {
  vi.resetModules();
  return import('@/lib/sso-adopt');
}

describe('mrqc r82 s1 — mốc đăng xuất bền vững qua Redis', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('REDIS_URL', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('khởi động lại tiến trình: token cấp trước đăng xuất vẫn bị chặn bởi mốc trong Redis', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const before = Date.now();
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r82-a', userCode: '000821' },
      redis,
    );
    // Mốc đã ghi bền vững: khóa theo cả userId lẫn userCode,
    // không lộ danh tính thô trong tên khóa, TTL đủ dài.
    const keys = watermarkKeys(store);
    expect(keys.length).toBe(2);
    expect(keys.join(' ')).not.toContain('user-r82-a');
    expect(keys.join(' ')).not.toContain('000821');
    const stored = JSON.parse(store.map.get(keys[0]) as string) as {
      cutoffMs: number;
    };
    expect(stored.cutoffMs).toBeGreaterThanOrEqual(before);
    const evalArgs = store.evalCalls[0];
    const ttlMs = Number(evalArgs[evalArgs.length - 1]);
    expect(ttlMs).toBeGreaterThanOrEqual(7 * 24 * 60 * 60 * 1000);

    const token = fakeToken('01');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-a',
        '000821',
        new Date(Date.now() - 60_000).toISOString(),
      ),
    );
    const fresh = await freshSsoAdopt();
    const resurrect = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);
  });

  it('khởi động lại: đăng nhập lại sau đăng xuất adopt được, người khác trùng userCode không bị chạm', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r82-b', userCode: '000822' },
      redis,
    );
    const fresh = await freshSsoAdopt();

    const reloginToken = fakeToken('02');
    store.map.set(
      `OHIS:${reloginToken}`,
      redisOperator(
        'user-r82-b',
        '000822',
        new Date(Date.now() + 5_000).toISOString(),
      ),
    );
    const relogin = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: reloginToken,
      client: redis,
    });
    expect(relogin.kind).toBe('adopted');
    if (relogin.kind === 'adopted') destroySession(relogin.sessionId);

    const otherToken = fakeToken('03');
    store.map.set(
      `OHIS:${otherToken}`,
      redisOperator(
        'user-r82-c',
        '000822',
        new Date(Date.now() - 60_000).toISOString(),
      ),
    );
    const other = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: redis,
    });
    expect(other.kind).toBe('adopted');
    if (other.kind === 'adopted') destroySession(other.sessionId);
  });

  it('mốc chỉ có userCode: sau khởi động lại vẫn chặn token cùng mã cấp trước đăng xuất', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: null, userCode: '000823' },
      redis,
    );
    const token = fakeToken('04');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-d',
        '000823',
        new Date(Date.now() - 60_000).toISOString(),
      ),
    );
    const fresh = await freshSsoAdopt();
    const resurrect = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);
  });

  it('Redis không đọc được mốc: fail-closed không adopt, Redis hồi phục thì đăng nhập lại adopt được', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r82-e', userCode: '000824' },
      redis,
    );
    const token = fakeToken('05');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-e',
        '000824',
        new Date(Date.now() + 5_000).toISOString(),
      ),
    );
    const fresh = await freshSsoAdopt();
    store.failMget = true;
    const blocked = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(blocked.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);

    store.failMget = false;
    const recovered = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(recovered.kind).toBe('adopted');
    if (recovered.kind === 'adopted') destroySession(recovered.sessionId);
  });

  it('mốc trong Redis hỏng không đọc được: fail-closed, gỡ mốc hỏng thì adopt lại được', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r82-f', userCode: '000825' },
      redis,
    );
    for (const key of watermarkKeys(store)) {
      store.map.set(key, 'khong-phai-json');
    }
    const token = fakeToken('06');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-f',
        '000825',
        new Date(Date.now() + 5_000).toISOString(),
      ),
    );
    const fresh = await freshSsoAdopt();
    const blocked = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(blocked.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);

    for (const key of watermarkKeys(store)) store.map.delete(key);
    const recovered = await fresh.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(recovered.kind).toBe('adopted');
    if (recovered.kind === 'adopted') destroySession(recovered.sessionId);
  });

  it('ghi mốc vào Redis lỗi: không ném, mốc trong bộ nhớ vẫn chặn adopt cùng tiến trình', async () => {
    const store = newStore();
    store.failEval = true;
    const redis = makeFakeRedis(store);
    await expect(
      blockKnownSsoTokensByIdentity(
        { userId: 'user-r82-g', userCode: '000826' },
        redis,
      ),
    ).resolves.toBeTypeOf('number');
    expect(watermarkKeys(store)).toEqual([]);

    const token = fakeToken('07');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-g',
        '000826',
        new Date(Date.now() - 60_000).toISOString(),
      ),
    );
    const resurrect = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
  });

  it('mốc không lùi: ghi lại với mốc cũ hơn không ghi đè mốc mới hơn đã lưu', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r82-h', userCode: '000827' },
      redis,
    );
    const newerCutoff = Date.now() + 120_000;
    for (const key of watermarkKeys(store)) {
      const entry = JSON.parse(store.map.get(key) as string) as Record<
        string,
        unknown
      >;
      store.map.set(key, JSON.stringify({ ...entry, cutoffMs: newerCutoff }));
    }
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r82-h', userCode: '000827' },
      redis,
    );
    for (const key of watermarkKeys(store)) {
      const entry = JSON.parse(store.map.get(key) as string) as {
        cutoffMs: number;
      };
      expect(entry.cutoffMs).toBeGreaterThanOrEqual(newerCutoff);
    }
  });

  it('token chết không chứng minh được danh tính: không ghi mốc, adopt sau đó không bị chặn oan', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const deadToken = fakeToken('08');
    await revokeSsoToken(deadToken, redis);
    expect(store.evalCalls).toEqual([]);
    expect(watermarkKeys(store)).toEqual([]);

    const token = fakeToken('09');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-i',
        '000828',
        new Date(Date.now() - 60_000).toISOString(),
      ),
    );
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') destroySession(adopted.sessionId);
  });

  it('đăng xuất khi phiên đã chết: chỉ xóa cookie, không ghi mốc chặn ai', async () => {
    const res = await logoutPOST(
      new NextRequest('http://127.0.0.1:3020/api/auth/logout', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE}=phien-da-chet`,
        },
      }),
    );
    expect(res.status).toBe(200);
    const setCookies = res.headers.getSetCookie();
    expect(setCookies.some((c) => c.startsWith(`${SESSION_COOKIE}=;`))).toBe(
      true,
    );
    expect(setCookies.some((c) => c.startsWith(`${SSO_COOKIE}=;`))).toBe(true);

    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('10');
    store.map.set(
      `OHIS:${token}`,
      redisOperator(
        'user-r82-j',
        '000829',
        new Date(Date.now() - 60_000).toISOString(),
      ),
    );
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') destroySession(adopted.sessionId);
  });
});
