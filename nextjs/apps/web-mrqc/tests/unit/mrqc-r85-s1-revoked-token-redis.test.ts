import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { destroySession } from '@/lib/session';
import {
  blockKnownSsoTokensByIdentity,
  resolveSsoAdoptSession,
  revokeSsoToken,
  validateSsoToken,
} from '@/lib/sso-adopt';

/**
 * Vòng 85 S1 (residual vòng 84): dấu thu hồi token SSO mới
 * nằm trong bộ nhớ tiến trình. Mốc đăng xuất bền vững vòng
 * 82/83 là lớp chính, nhưng token đã thu hồi mà DEL khóa
 * Redis lỗi vẫn hồi sinh được sau khi tiến trình khởi động
 * lại khi không có mốc chặn nó: đọc danh tính lúc đăng xuất
 * lỗi nên không ghi được mốc, hay LoginTime của token không
 * chứng minh được là cấp trước mốc (lệch đồng hồ/token đã
 * biết bị chặn theo danh tính). Nay vân tay SHA-256 của
 * token đã thu hồi còn ghi bền vững vào Redis (chỉ hash,
 * không token thô, TTL 30 ngày như mốc đăng xuất) và
 * validateSsoToken fail-closed khi dấu bền vững khớp, kiểm
 * trước khi gia hạn TTL khóa token và kiểm lại tại điểm
 * quyết định. Ghi dấu lỗi là best-effort không kẹt đăng
 * xuất: dấu nằm trong hàng chờ trong tiến trình, ghi lại ở
 * lần validate/đăng xuất kế tiếp khi Redis hồi phục như
 * mốc vòng 83. Token mới đăng nhập lại và người khác trùng
 * userCode không bị chạm. Redis giả dùng chung qua các lần
 * nạp lại module (mô phỏng khởi động lại), không đăng nhập
 * thật, token giả ghép mảnh tại chỗ.
 */

function fakeToken(suffix: string): string {
  return ['d5555555', '6666', '4777', '8888', `9999999999${suffix}`].join('-');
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
    OrganizeId: 'org-r85',
    TopOrganizeId: 'org-r85',
    LoginTime: loginTime,
  });
}

interface FakeStore {
  map: Map<string, string>;
  failGet: boolean;
  failDel: boolean;
  failSet: boolean;
  failMget: boolean;
  expireCalls: string[];
  setCalls: unknown[][];
}

function newStore(): FakeStore {
  return {
    map: new Map(),
    failGet: false,
    failDel: false,
    failSet: false,
    failMget: false,
    expireCalls: [],
    setCalls: [],
  };
}

/**
 * Redis giả có trạng thái dùng chung: `eval` mô phỏng hợp
 * đồng script ghi mốc đăng xuất vòng 82 (mốc mới nhất
 * thắng), `set` ghi khóa dấu thu hồi kèm PX như ioredis.
 */
function makeFakeRedis(store: FakeStore) {
  return {
    get: vi.fn(async (key: string) => {
      if (store.failGet) throw new Error('Redis không đọc được');
      return store.map.get(key) ?? null;
    }),
    expire: vi.fn(async (key: string) => {
      store.expireCalls.push(key);
      return store.map.has(key) ? 1 : 0;
    }),
    del: vi.fn(async (...keys: unknown[]) => {
      if (store.failDel) throw new Error('Redis không xóa được');
      return keys.reduce<number>(
        (count, key) =>
          count + (typeof key === 'string' && store.map.delete(key) ? 1 : 0),
        0,
      );
    }),
    mget: vi.fn(async (...keys: string[]) => {
      if (store.failMget) throw new Error('Redis không đọc được');
      return keys.map((key) => store.map.get(key) ?? null);
    }),
    set: vi.fn(async (...args: unknown[]) => {
      store.setCalls.push(args);
      if (store.failSet) throw new Error('Redis không ghi được');
      const [key, value] = args as [string, string];
      store.map.set(key, value);
      return 'OK';
    }),
    eval: vi.fn(async (...args: unknown[]) => {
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

function revokedKeys(store: FakeStore): string[] {
  return [...store.map.keys()].filter((key) => key.includes('RevokedToken'));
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

describe('mrqc r85 s1 — dấu thu hồi token SSO bền vững qua Redis', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('REDIS_URL', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('DEL lỗi + không đọc được danh tính lúc đăng xuất: restart vẫn chặn token đã thu hồi, không gia hạn TTL', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('01');
    putOperator(store, token, 'user-r85-a', '000851', Date.now() - 60_000);
    // Đăng xuất: đọc danh tính lỗi (không ghi được mốc vòng
    // 81) và DEL lỗi (khóa token còn sống) — chỉ dấu thu hồi
    // bảo vệ được token này.
    store.failGet = true;
    store.failDel = true;
    await expect(revokeSsoToken(token, redis)).resolves.toBe(false);
    store.failGet = false;
    store.failDel = false;
    // Dấu bền vững đã ghi: chỉ vân tay hash, không token thô
    // trong khóa/giá trị, TTL đủ dài qua PX.
    const keys = revokedKeys(store);
    expect(keys.length).toBe(1);
    expect(keys[0]).not.toContain(token);
    expect(store.map.get(keys[0])).not.toContain(token);
    const setArgs = store.setCalls.find((args) => args[0] === keys[0]);
    expect(setArgs).toBeDefined();
    expect(setArgs?.[2]).toBe('PX');
    expect(Number(setArgs?.[3])).toBeGreaterThanOrEqual(
      7 * 24 * 60 * 60 * 1000,
    );
    // Cùng tiến trình chặn theo bộ nhớ như vòng 84.
    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
    expect(store.expireCalls).toEqual([]);

    // Khởi động lại: bộ nhớ trống, mốc đăng xuất không có,
    // dấu bền vững vẫn chặn trước khi gia hạn TTL — kể cả
    // bản viết hoa của cùng GUID.
    const fresh = await freshModules();
    await expect(
      fresh.adopt.validateSsoToken(token, redis),
    ).resolves.toBeNull();
    await expect(
      fresh.adopt.validateSsoToken(token.toUpperCase(), redis),
    ).resolves.toBeNull();
    const resurrect = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: redis,
    });
    expect(resurrect.kind).toBe('login');
    expect(store.expireCalls).toEqual([]);
  });

  it('token đã biết bị chặn theo danh tính, LoginTime sau mốc: restart vẫn chặn đúng token đó, token mới/người khác không bị chạm', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('02');
    // LoginTime sau mốc đăng xuất sắp ghi (lệch đồng hồ) nên
    // mốc vòng 82 không chặn được token này — chỉ dấu thu
    // hồi theo vân tay mới chặn đúng nó.
    putOperator(store, token, 'user-r85-b', '000852', Date.now() + 120_000);
    await expect(validateSsoToken(token, redis)).resolves.toMatchObject({
      userId: 'user-r85-b',
    });
    store.expireCalls.length = 0;
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r85-b', userCode: '000852' },
      redis,
    );
    expect(revokedKeys(store).length).toBe(1);

    const fresh = await freshModules();
    await expect(
      fresh.adopt.validateSsoToken(token, redis),
    ).resolves.toBeNull();
    expect(store.expireCalls).toEqual([]);

    // Đăng nhập lại bằng token mới cùng người: adopt bình thường.
    const newToken = fakeToken('03');
    putOperator(store, newToken, 'user-r85-b', '000852', Date.now() + 180_000);
    const relogin = await fresh.adopt.resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: newToken,
      client: redis,
    });
    expect(relogin.kind).toBe('adopted');
    if (relogin.kind === 'adopted') {
      fresh.session.destroySession(relogin.sessionId);
    }

    // Người khác trùng userCode, token riêng: không bị chạm.
    const otherToken = fakeToken('04');
    putOperator(store, otherToken, 'user-r85-c', '000852', Date.now() - 60_000);
    await expect(
      fresh.adopt.validateSsoToken(otherToken, redis),
    ).resolves.toMatchObject({ userId: 'user-r85-c', userCode: '000852' });
  });

  it('ghi dấu bền vững lỗi lúc đăng xuất: không kẹt đăng xuất, hàng chờ ghi lại khi Redis hồi phục, restart vẫn chặn', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('05');
    putOperator(store, token, 'user-r85-d', '000853', Date.now() - 60_000);
    store.failGet = true;
    store.failDel = true;
    store.failSet = true;
    await expect(revokeSsoToken(token, redis)).resolves.toBe(false);
    expect(revokedKeys(store)).toEqual([]);
    store.failGet = false;
    store.failDel = false;
    // Cùng tiến trình vẫn chặn theo bộ nhớ, lần trình này
    // thử ghi lại nhưng Redis chưa hồi phục hẳn (set vẫn lỗi).
    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
    expect(revokedKeys(store)).toEqual([]);

    // Redis hồi phục: lần validate kế tiếp (token hợp lệ của
    // người khác) ghi lại dấu đang chờ thành bền vững.
    store.failSet = false;
    const otherToken = fakeToken('06');
    putOperator(store, otherToken, 'user-r85-e', '000854', Date.now() - 60_000);
    await expect(validateSsoToken(otherToken, redis)).resolves.toMatchObject({
      userId: 'user-r85-e',
    });
    expect(revokedKeys(store).length).toBe(1);

    store.expireCalls.length = 0;
    const fresh = await freshModules();
    await expect(
      fresh.adopt.validateSsoToken(token, redis),
    ).resolves.toBeNull();
    expect(store.expireCalls).toEqual([]);
  });

  it('client đăng xuất thiếu set: dấu chờ được ghi lại khi trình token đã thu hồi bằng client đầy đủ', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('07');
    putOperator(store, token, 'user-r85-f', '000855', Date.now() - 60_000);
    // Client chỉ có del và DEL lỗi: không ghi được dấu bền
    // vững ngay, dấu nằm trong hàng chờ.
    await expect(
      revokeSsoToken(token, {
        del: vi.fn().mockRejectedValue(new Error('Redis không xóa được')),
      }),
    ).resolves.toBe(false);
    expect(revokedKeys(store)).toEqual([]);

    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
    expect(revokedKeys(store).length).toBe(1);

    const fresh = await freshModules();
    await expect(
      fresh.adopt.validateSsoToken(token, redis),
    ).resolves.toBeNull();
    expect(store.expireCalls).toEqual([]);
  });

  it('thu hồi ở tiến trình khác trong lúc validate: điểm quyết định vẫn fail-closed theo dấu bền vững', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('08');
    putOperator(store, token, 'user-r85-g', '000856', Date.now() - 60_000);
    redis.expire.mockImplementation(async (key: string) => {
      store.expireCalls.push(key);
      // Tiến trình khác đăng xuất thu hồi token ngay trong
      // lúc validate chờ EXPIRE: DEL lỗi nhưng dấu bền vững
      // ghi được; bộ nhớ tiến trình này không thấy dấu đó.
      const other = await freshModules();
      store.failGet = true;
      store.failDel = true;
      await other.adopt.revokeSsoToken(token, redis);
      store.failGet = false;
      store.failDel = false;
      return 1;
    });
    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
    expect(revokedKeys(store).length).toBe(1);
  });

  it('dấu bền vững hỏng/Redis không đọc được dấu: fail-closed không adopt, không gia hạn TTL', async () => {
    const store = newStore();
    const redis = makeFakeRedis(store);
    const token = fakeToken('09');
    putOperator(store, token, 'user-r85-h', '000857', Date.now() - 60_000);
    store.failGet = true;
    store.failDel = true;
    await revokeSsoToken(token, redis);
    store.failGet = false;
    store.failDel = false;
    const keys = revokedKeys(store);
    expect(keys.length).toBe(1);
    // Giá trị dấu hỏng vẫn là dấu thu hồi hiện diện: chặn.
    store.map.set(keys[0], 'khong-phai-json');

    const fresh = await freshModules();
    await expect(
      fresh.adopt.validateSsoToken(token, redis),
    ).resolves.toBeNull();
    expect(store.expireCalls).toEqual([]);

    // Không đọc được dấu (mget lỗi): không chứng minh được
    // token chưa bị thu hồi nên fail-closed như mốc vòng 82.
    const cleanToken = fakeToken('10');
    putOperator(store, cleanToken, 'user-r85-i', '000858', Date.now() - 60_000);
    store.failMget = true;
    await expect(
      fresh.adopt.validateSsoToken(cleanToken, redis),
    ).resolves.toBeNull();
    expect(store.expireCalls).toEqual([]);
    store.failMget = false;
    await expect(
      fresh.adopt.validateSsoToken(cleanToken, redis),
    ).resolves.toMatchObject({ userId: 'user-r85-i' });
  });
});
