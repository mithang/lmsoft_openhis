import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { destroySession } from '@/lib/session';
import {
  blockKnownSsoTokensByIdentity,
  resolveSsoAdoptSession,
} from '@/lib/sso-adopt';

/**
 * Vòng 83 S1 (residual vòng 82): ghi mốc đăng xuất lên Redis
 * lỗi đúng lúc đăng xuất thì mốc chỉ còn trong bộ nhớ tiến
 * trình — Redis hồi phục rồi mà không ai ghi lại mốc, tiến
 * trình khởi động lại là token SSO cấp trước đăng xuất adopt
 * hồi sinh được. Nay mốc chưa ghi được nằm trong hàng chờ
 * trong tiến trình (fallback bộ nhớ vẫn ghi đồng bộ ngay lúc
 * đăng xuất kể cả khi Redis lỗi) và được ghi lại ở cơ hội kế
 * tiếp đã chứng minh danh tính: lần validate/adopt sau đó
 * hoặc lần đăng xuất kế tiếp, trước chốt chặn mốc. Ghi lại
 * vẫn lỗi thì fail-closed theo mốc bộ nhớ/mốc bền vững như
 * vòng 81/82; đăng nhập lại sau đăng xuất và người khác
 * trùng userCode không bị chạm. Redis giả dùng chung qua các
 * lần nạp lại module (mô phỏng khởi động lại), không đăng
 * nhập thật, token giả ghép mảnh tại chỗ.
 */

function fakeToken(suffix: string): string {
  return ['b3333333', '4444', '4555', '8666', `7777777777${suffix}`].join('-');
}

function redisOperator(
  userId: string,
  userCode: string,
  loginTime: string,
): string {
  return JSON.stringify({
    UserId: userId,
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-r83',
    TopOrganizeId: 'org-r83',
    LoginTime: loginTime,
  });
}

type EvalMode = 'ok' | 'fail' | 'zero' | 'sync-throw';

interface FakeStore {
  map: Map<string, string>;
  failMget: boolean;
  evalMode: EvalMode;
  evalCalls: unknown[][];
  expireCalls: string[];
}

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
    eval: vi.fn((...args: unknown[]) => {
      store.evalCalls.push(args);
      if (store.evalMode === 'sync-throw') {
        throw new Error('Redis ném đồng bộ khi ghi mốc');
      }
      return (async () => {
        if (store.evalMode === 'fail') {
          throw new Error('Redis không ghi được');
        }
        if (store.evalMode === 'zero') return 0;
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
      })();
    }),
  };
}

function newStore(): FakeStore {
  return {
    map: new Map(),
    failMget: false,
    evalMode: 'ok',
    evalCalls: [],
    expireCalls: [],
  };
}

function watermarkKeys(store: FakeStore): string[] {
  return [...store.map.keys()].filter((key) => key.includes('LogoutCutoff'));
}

function putOperator(
  store: FakeStore,
  token: string,
  userId: string,
  userCode: string,
  loginMs: number,
): void {
  store.map.set(
    `OHIS:${token}`,
    redisOperator(userId, userCode, new Date(loginMs).toISOString()),
  );
}

/** Nạp lại module như tiến trình vừa khởi động lại (bộ nhớ trống). */
async function freshModules() {
  vi.resetModules();
  const adopt = await import('@/lib/sso-adopt');
  const session = await import('@/lib/session');
  return { adopt, session };
}

describe('mrqc r83 s1 — mốc đăng xuất ghi Redis lỗi được ghi lại khi Redis hồi phục', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('REDIS_URL', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('ghi mốc lỗi lúc đăng xuất: bộ nhớ chặn ngay, Redis hồi phục trình token cũ thì mốc thành bền vững, restart vẫn chặn', async () => {
    const store = newStore();
    store.evalMode = 'fail';
    const redis = makeFakeRedis(store);
    await expect(
      blockKnownSsoTokensByIdentity(
        { userId: 'user-r83-a', userCode: '000831' },
        redis,
      ),
    ).resolves.toBeTypeOf('number');
    expect(watermarkKeys(store)).toEqual([]);

    const token = fakeToken('01');
    putOperator(store, token, 'user-r83-a', '000831', Date.now() - 60_000);
    // Fallback bộ nhớ đã ghi dù Redis lỗi: cùng tiến trình chặn.
    const sameProcess = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(sameProcess.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);
    expect(watermarkKeys(store)).toEqual([]);

    // Redis hồi phục: lần trình token cũ kế tiếp ghi lại mốc
    // bền vững trước chốt chặn, token cũ vẫn bị chặn.
    store.evalMode = 'ok';
    const afterRecovery = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRecovery.kind).toBe('login');
    expect(watermarkKeys(store).length).toBe(2);
    expect(store.expireCalls).toEqual([]);

    // Khởi động lại sau khi đã ghi lại: mốc bền vững chặn tiếp.
    const fresh = await freshModules();
    const afterRestart = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRestart.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);
  });

  it('đăng nhập lại sau đăng xuất không bị chạm và lần trình đó cũng ghi lại mốc chờ', async () => {
    const store = newStore();
    store.evalMode = 'fail';
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-b', userCode: '000832' },
      redis,
    );
    expect(watermarkKeys(store)).toEqual([]);

    store.evalMode = 'ok';
    const reloginToken = fakeToken('02');
    putOperator(store, reloginToken, 'user-r83-b', '000832', Date.now() + 5_000);
    const relogin = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: reloginToken,
      client: redis,
    });
    expect(relogin.kind).toBe('adopted');
    if (relogin.kind === 'adopted') destroySession(relogin.sessionId);
    // Mốc chờ đã thành bền vững nhờ lần trình đăng nhập lại.
    expect(watermarkKeys(store).length).toBe(2);

    // Sau restart token cũ vẫn bị chặn, token đăng nhập lại
    // (LoginTime sau mốc) vẫn adopt được.
    const oldToken = fakeToken('03');
    putOperator(store, oldToken, 'user-r83-b', '000832', Date.now() - 60_000);
    const fresh = await freshModules();
    const resurrect = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: oldToken,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
    const reloginAfterRestart =
      await fresh.adopt.resolveSsoAdoptSession({
        sessionId: null,
        ssoToken: reloginToken,
        client: redis,
      });
    expect(reloginAfterRestart.kind).toBe('adopted');
    if (reloginAfterRestart.kind === 'adopted') {
      fresh.session.destroySession(reloginAfterRestart.sessionId);
    }
  });

  it('người khác trùng userCode không bị chạm bởi mốc chờ ghi lại', async () => {
    const store = newStore();
    store.evalMode = 'fail';
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-c', userCode: '000833' },
      redis,
    );

    store.evalMode = 'ok';
    const otherToken = fakeToken('04');
    putOperator(store, otherToken, 'user-r83-d', '000833', Date.now() - 60_000);
    const other = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: redis,
    });
    expect(other.kind).toBe('adopted');
    if (other.kind === 'adopted') destroySession(other.sessionId);

    const fresh = await freshModules();
    const otherAfterRestart = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: redis,
    });
    expect(otherAfterRestart.kind).toBe('adopted');
    if (otherAfterRestart.kind === 'adopted') {
      fresh.session.destroySession(otherAfterRestart.sessionId);
    }
    // Mốc của người đăng xuất vẫn bền vững sau restart.
    const oldToken = fakeToken('05');
    putOperator(store, oldToken, 'user-r83-c', '000833', Date.now() - 60_000);
    const resurrect = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: oldToken,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
  });

  it('ghi lại vẫn lỗi và đọc mốc lỗi: fail-closed, hồi phục hẳn thì ghi lại được', async () => {
    const store = newStore();
    store.evalMode = 'fail';
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-e', userCode: '000834' },
      redis,
    );
    const token = fakeToken('06');
    putOperator(store, token, 'user-r83-e', '000834', Date.now() - 60_000);

    store.failMget = true;
    const blocked = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(blocked.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);
    expect(watermarkKeys(store)).toEqual([]);

    store.failMget = false;
    store.evalMode = 'ok';
    const afterRecovery = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRecovery.kind).toBe('login');
    expect(watermarkKeys(store).length).toBe(2);

    const fresh = await freshModules();
    const afterRestart = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRestart.kind).toBe('login');
  });

  it('eval trả kết quả sai dạng (0 khóa) coi như chưa ghi: mốc chờ được ghi lại ở lần trình sau', async () => {
    const store = newStore();
    store.evalMode = 'zero';
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-f', userCode: '000835' },
      redis,
    );
    expect(watermarkKeys(store)).toEqual([]);

    const token = fakeToken('07');
    putOperator(store, token, 'user-r83-f', '000835', Date.now() - 60_000);
    const sameProcess = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(sameProcess.kind).toBe('login');

    store.evalMode = 'ok';
    const afterRecovery = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRecovery.kind).toBe('login');
    expect(watermarkKeys(store).length).toBe(2);

    const fresh = await freshModules();
    const afterRestart = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRestart.kind).toBe('login');
  });

  it('đăng xuất của người khác sau khi Redis hồi phục cũng ghi lại mốc chờ trước đó', async () => {
    const store = newStore();
    store.evalMode = 'fail';
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-g', userCode: '000836' },
      redis,
    );
    expect(watermarkKeys(store)).toEqual([]);

    store.evalMode = 'ok';
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-h', userCode: '000837' },
      redis,
    );
    // Cả mốc của người đăng xuất sau lẫn mốc chờ của người
    // trước đều bền vững (2 khóa mỗi người).
    expect(watermarkKeys(store).length).toBe(4);

    const token = fakeToken('08');
    putOperator(store, token, 'user-r83-g', '000836', Date.now() - 60_000);
    const fresh = await freshModules();
    const afterRestart = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRestart.kind).toBe('login');
  });

  it('eval ném đồng bộ lúc đăng xuất: không ném ra caller, bộ nhớ vẫn chặn và mốc chờ ghi lại được', async () => {
    const store = newStore();
    store.evalMode = 'sync-throw';
    const redis = makeFakeRedis(store);
    await expect(
      blockKnownSsoTokensByIdentity(
        { userId: 'user-r83-i', userCode: '000838' },
        redis,
      ),
    ).resolves.toBeTypeOf('number');

    const token = fakeToken('09');
    putOperator(store, token, 'user-r83-i', '000838', Date.now() - 60_000);
    const sameProcess = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(sameProcess.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);

    store.evalMode = 'ok';
    const afterRecovery = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRecovery.kind).toBe('login');
    expect(watermarkKeys(store).length).toBe(2);
  });

  it('client đăng xuất thiếu eval: mốc chờ vẫn được ghi lại khi validate bằng client đầy đủ', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r83-j', userCode: '000839' },
      {},
    );
    expect(watermarkKeys(store)).toEqual([]);

    const token = fakeToken('10');
    putOperator(store, token, 'user-r83-j', '000839', Date.now() - 60_000);
    const sameProcess = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(sameProcess.kind).toBe('login');
    expect(watermarkKeys(store).length).toBe(2);

    const fresh = await freshModules();
    const afterRestart = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(afterRestart.kind).toBe('login');
  });
});
