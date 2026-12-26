import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  createSessionPersisted,
  flushSessionStore,
  getSession,
  hydrateSession,
  persistSessionRecord,
  refreshSessionCookieHeader,
  sessionAlive,
  setSessionStoreClientForTests,
  updateSessionOperator,
  type SessionStoreClient,
} from '@/lib/session';

/**
 * dot-2774 (review140 slice5, X-06 SESSION Redis — residual dot-2767).
 * Quy trình 6 bước, senior tự approve:
 * - Planning/Review: dot-2767 đã có Redis store bền + hydrate cache-miss
 *   (restart không logout) + fail-closed mint/hydrate-miss + tombstone/
 *   lineage/grace/cap. Audit vòng140 tìm 3 lỗ còn lại ở đường cache-hit
 *   multi-instance: (1) hydrate cache-hit không đối chiếu record Redis
 *   nên operator đã thu hồi vai trò ở instance khác vẫn bị cache cũ
 *   ghi đè khi slide persist; (2) record Redis mất (destroy họ ở
 *   instance khác sau khi tombstone 60s hết hạn, flush/evict) mà cache
 *   còn sống thì hydrate vẫn tin cache + slide hồi sinh record — logout
 *   không bền; (3) refresh cookie/sessionAlive không tôn trọng grace
 *   store-down như getSession. Không async hoá caller sync rộng: chỉ
 *   sửa hydrate (đường async tối thiểu đã có) + destroy họ ghi dead-key
 *   cho mọi thành viên + cổng grace ở refresh/alive. Giữ nguyên grace
 *   5m cache-hit khi Redis chết, tombstone/lineage, idle 30m, cap 12h.
 * - Fail-closed: Redis tới được mà record đã mất/hỏng = phiên chết
 *   (SSO còn sống thì guard adopt mint mới, direct thì login lại),
 *   không hồi sinh từ cache; Redis chết quá grace = refresh/alive
 *   cũng fail-closed như getSession.
 * Test fake Redis + resetModules mô phỏng restart/instance khác —
 * không chạm Redis/DB thật, không in secret. Live-check restart
 * staging thật là residual parent/web-checker.
 */
const T0 = new Date('2026-12-26T12:32:00+07:00').getTime();
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
  isRoot: true,
  roleIdList: ['r-admin'],
};

class FakeRedis implements SessionStoreClient {
  strings = new Map<string, { value: string; expiresAt: number }>();
  sets = new Map<string, { members: Set<string>; expiresAt: number }>();
  failAll = false;

  private guard() {
    if (this.failAll) throw new Error('redis down (fake)');
  }
  async get(key: string): Promise<string | null> {
    this.guard();
    const entry = this.strings.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.strings.delete(key);
      return null;
    }
    return entry.value;
  }
  async set(key: string, value: string, _px: 'PX', ttlMs: number) {
    this.guard();
    this.strings.set(key, { value, expiresAt: Date.now() + ttlMs });
    return 'OK';
  }
  async del(...keys: string[]): Promise<number> {
    this.guard();
    let n = 0;
    for (const key of keys) {
      if (this.strings.delete(key)) n += 1;
      if (this.sets.delete(key)) n += 1;
    }
    return n;
  }
  async sadd(key: string, ...members: string[]): Promise<number> {
    this.guard();
    const entry = this.sets.get(key) ?? {
      members: new Set<string>(),
      expiresAt: Number.POSITIVE_INFINITY,
    };
    let n = 0;
    for (const member of members) {
      if (!entry.members.has(member)) n += 1;
      entry.members.add(member);
    }
    this.sets.set(key, entry);
    return n;
  }
  async smembers(key: string): Promise<string[]> {
    this.guard();
    const entry = this.sets.get(key);
    if (!entry || entry.expiresAt <= Date.now()) return [];
    return [...entry.members];
  }
  async pttl(key: string): Promise<number> {
    this.guard();
    const entry = this.strings.get(key) ?? this.sets.get(key);
    if (!entry) return -2;
    if (!Number.isFinite(entry.expiresAt)) return -1;
    return Math.max(0, entry.expiresAt - Date.now());
  }
  async pexpire(key: string, ttlMs: number): Promise<number> {
    this.guard();
    const s = this.strings.get(key);
    if (s) s.expiresAt = Date.now() + ttlMs;
    const set = this.sets.get(key);
    if (set) set.expiresAt = Date.now() + ttlMs;
    return s || set ? 1 : 0;
  }
  sessKeys(): string[] {
    return [...this.strings.keys()].filter((k) => k.includes(':sess:'));
  }
  deadKeys(): string[] {
    return [...this.strings.keys()].filter((k) => k.includes(':dead:'));
  }
}

function reqWithCookies(cookies: Record<string, string>) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
  } as never;
}

let redis: FakeRedis;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  redis = new FakeRedis();
  setSessionStoreClientForTests(redis);
});

afterEach(() => {
  setSessionStoreClientForTests(undefined);
  vi.useRealTimers();
});

describe('dot2774 hydrate cache-hit đối chiếu Redis (multi-instance)', () => {
  it('destroy họ ở instance khác + tombstone hết hạn: cache hậu duệ không hồi sinh phiên', async () => {
    const ancestor = await createSessionPersisted({ ...USER_A }, 'sso');
    const descendant = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: ancestor!.id,
    });
    expect(redis.sessKeys()).toHaveLength(2);

    // Instance B cache hậu duệ (hydrate cache-miss).
    vi.resetModules();
    const instB = await import('@/lib/session');
    instB.setSessionStoreClientForTests(redis);
    await expect(instB.hydrateSession(descendant!.id)).resolves.toBe(true);

    // Instance C logout trình id tổ tiên: hủy cả họ phía Redis.
    vi.resetModules();
    const instC = await import('@/lib/session');
    instC.setSessionStoreClientForTests(redis);
    await expect(
      instC.destroySessionPersisted(ancestor!.id, { tombstone: true }),
    ).resolves.toBe(true);
    expect(redis.sessKeys()).toHaveLength(0);
    // Dead-key cho cả hậu duệ phía store (không chỉ id trình logout).
    expect(redis.deadKeys().length).toBeGreaterThanOrEqual(2);

    // Tombstone 60s hết hạn, B mới có request trình cookie hậu duệ:
    // vẫn fail-closed, slide không ghi lại record Redis.
    vi.setSystemTime(T0 + 61 * 1000);
    await expect(instB.hydrateSession(descendant!.id)).resolves.toBe(false);
    expect(instB.getSession(descendant!.id)).toBeNull();
    await instB.flushSessionStore();
    expect(redis.sessKeys()).toHaveLength(0);
    instB.setSessionStoreClientForTests(undefined);
    instC.setSessionStoreClientForTests(undefined);
  });

  it('operator thu hồi vai trò ở instance khác: hydrate cache-hit nạp bản mới, không ghi đè bản cũ', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'sso');

    vi.resetModules();
    const instB = await import('@/lib/session');
    instB.setSessionStoreClientForTests(redis);
    await expect(instB.hydrateSession(session!.id)).resolves.toBe(true);
    expect(instB.getSession(session!.id)?.isRoot).toBe(true);

    // Instance A revalidate SSO: vai trò bị thu hồi + persist Redis.
    vi.setSystemTime(T0 + 61 * 1000);
    expect(
      updateSessionOperator(session!.id, {
        ...USER_A,
        isRoot: false,
        roleIdList: [],
      }),
    ).toBe(true);
    await expect(persistSessionRecord(session!.id)).resolves.toBe(true);

    // B hydrate lại: phải thấy operator mới; slide persist của B
    // không được ghi đè Redis về isRoot=true.
    await expect(instB.hydrateSession(session!.id)).resolves.toBe(true);
    const operator = instB.getSession(session!.id);
    expect(operator?.isRoot).toBe(false);
    expect(operator?.roleIdList).toEqual([]);
    vi.setSystemTime(T0 + 122 * 1000);
    instB.getSession(session!.id);
    await instB.flushSessionStore();
    const raw = redis.strings.get(redis.sessKeys()[0])!.value;
    expect(JSON.parse(raw).operator.isRoot).toBe(false);
    instB.setSessionStoreClientForTests(undefined);
  });

  it('record Redis mất (flush/evict) mà cache còn: hydrate fail-closed, không hồi sinh', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    expect(redis.sessKeys()).toHaveLength(1);
    redis.strings.delete(redis.sessKeys()[0]);

    await expect(hydrateSession(session!.id)).resolves.toBe(false);
    expect(getSession(session!.id)).toBeNull();
    await flushSessionStore();
    expect(redis.sessKeys()).toHaveLength(0);
  });

  it('record Redis hỏng mà cache còn: hydrate fail-closed + xóa key hỏng', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    const key = redis.sessKeys()[0];
    redis.strings.set(key, {
      value: JSON.stringify({ operator: { isRoot: true } }),
      expiresAt: T0 + 10 * 60 * 1000,
    });
    await expect(hydrateSession(session!.id)).resolves.toBe(false);
    expect(getSession(session!.id)).toBeNull();
    await flushSessionStore();
    expect(redis.strings.has(key)).toBe(false);
  });
});

describe('dot2774 restart staging không logout + Redis chết fail-closed', () => {
  it('restart sau slide đã persist: phiên direct sống tiếp qua mốc idle gốc', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    vi.setSystemTime(T0 + 10 * 60 * 1000);
    expect(getSession(session!.id)?.userCode).toBe('000000');
    await flushSessionStore();

    // Restart ở T0+35m (quá idle gốc 30m, trong idle đã slide 40m).
    vi.setSystemTime(T0 + 35 * 60 * 1000);
    vi.resetModules();
    const freshSession = await import('@/lib/session');
    const freshAdopt = await import('@/lib/session-adopt');
    freshSession.setSessionStoreClientForTests(redis);
    const resolution = await freshAdopt.getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: session!.id }),
    );
    expect(resolution?.operator.userCode).toBe('000000');
    freshSession.setSessionStoreClientForTests(undefined);
  });

  it('restart lúc Redis chết: guard fail-closed; Redis hồi phục phiên chưa hết idle dùng tiếp', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    vi.resetModules();
    const freshSession = await import('@/lib/session');
    const freshAdopt = await import('@/lib/session-adopt');
    freshSession.setSessionStoreClientForTests(redis);

    redis.failAll = true;
    await expect(
      freshAdopt.getOrAdoptSession(
        reqWithCookies({ [SESSION_COOKIE]: session!.id }),
      ),
    ).resolves.toBeNull();

    redis.failAll = false;
    const resolution = await freshAdopt.getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: session!.id }),
    );
    expect(resolution?.operator.userCode).toBe('000000');
    freshSession.setSessionStoreClientForTests(undefined);
  });

  it('Redis chết quá grace 5m: getSession/refresh/alive đều fail-closed; trong grace cache còn sống', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    redis.failAll = true;
    // Chạm store lỗi lần đầu: mốc grace bắt đầu, cache hit còn sống.
    await expect(hydrateSession(session!.id)).resolves.toBe(true);
    expect(getSession(session!.id)?.userCode).toBe('000000');

    vi.setSystemTime(T0 + 6 * 60 * 1000);
    await expect(hydrateSession(session!.id)).resolves.toBe(false);
    expect(getSession(session!.id)).toBeNull();
    expect(refreshSessionCookieHeader(session!.id)).toBeNull();
    expect(sessionAlive(session!.id)).toBe(false);
  });
});
