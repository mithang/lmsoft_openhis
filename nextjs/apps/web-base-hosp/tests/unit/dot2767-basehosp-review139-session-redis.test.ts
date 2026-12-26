import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { getOrAdoptSession } from '@/lib/session-adopt';
import {
  SESSION_ABSOLUTE_CAP_MS,
  createSessionPersisted,
  getSession,
  hydrateSession,
  sessionCookieHeader,
  sessionStoreMode,
  sessionTombstoned,
  setSessionStoreClientForTests,
  type SessionStoreClient,
} from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';

/**
 * dot-2767 (review139 slice4, X-06 SESSION Redis) — quyết định
 * docs/decisions-vn-group34.md mục 4: session store Redis bền qua
 * restart/share multi-instance, cookie HttpOnly + Secure (prod) +
 * SameSite=Lax, idle 30 phút trượt, absolute cap 12 giờ, rotate id
 * sau login/đổi danh tính, logout hủy phía server. Senior tự approve
 * theo quy trình 6 bước (Planning -> Review -> Development ->
 * Testing -> Review -> Publishing):
 * - Planning/Review: caller sync hiện có rất rộng (applySessionCookie
 *   ~299 điểm gọi ở 33 file route/lib) nên KHÔNG async hoá toàn bộ:
 *   cache in-memory giữ API sync (tombstone/lineage/grace dot-2639..
 *   2762 nguyên vẹn), Redis là store bền write-through qua hàng đợi
 *   tuần tự hoá; đường async tối thiểu là guard getOrAdoptSession +
 *   4 auth route await hydrate/persist trước khi tin/mint/hủy phiên.
 *   Restart: cache trống, guard hydrate record từ Redis (kể cả phiên
 *   login trực tiếp không cookie SSO) — hết residual X-06 cũ.
 * - Fail-closed khi Redis lỗi: mint không ghi được Redis -> không
 *   cấp cookie (login 502/adopt null), hydrate lỗi + cache miss ->
 *   null, production thiếu REDIS_URL -> không mint (không fail-open
 *   về in-memory). Cache hit khi Redis chớp tắt vẫn theo grace
 *   dot-2670 đã duyệt (không phải fail-open: idle/cap/grace vẫn chặn).
 * - Absolute cap 12h từ lúc mint; adopt lại cùng danh tính kế thừa
 *   mốc cap của predecessor (không lách cap qua re-adopt), login trực
 *   tiếp/đổi danh tính (xác thực mới) reset cap.
 * Test dùng fake Redis in-memory + resetModules mô phỏng restart
 * process (cache mất, Redis còn) — không chạm Redis/DB thật, không
 * in secret. Live-check restart thật là residual parent/web-checker.
 */
const mocks = vi.hoisted(() => ({
  validateSsoToken: vi.fn(),
  checkPwd: vi.fn(),
}));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

vi.mock('@/lib/baseapi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/baseapi')>();
  return { ...actual, checkPwd: mocks.checkPwd };
});

const T0 = new Date('2026-12-26T12:14:00+07:00').getTime();
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
  isRoot: false,
  roleIdList: ['r1'],
};
const USER_B = { ...USER_A, userId: 'u-b', userCode: '000001' };

/** Fake Redis đủ lệnh session store dùng, PX theo Date.now (fake timers). */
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
  mocks.validateSsoToken.mockReset();
  mocks.checkPwd.mockReset();
  redis = new FakeRedis();
  setSessionStoreClientForTests(redis);
});

afterEach(() => {
  setSessionStoreClientForTests(undefined);
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('dot2767 X-06 Redis session store — bền qua restart', () => {
  it('create persisted ghi Redis PX<=30m; restart (module mới) hydrate lại phiên direct không cần SSO', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    expect(session).not.toBeNull();
    expect(redis.sessKeys()).toHaveLength(1);
    const entry = redis.strings.get(redis.sessKeys()[0])!;
    expect(entry.expiresAt - T0).toBeLessThanOrEqual(30 * 60 * 1000);
    expect(sessionStoreMode()).toBe('redis');

    // Restart: cache in-memory mất, Redis còn.
    vi.resetModules();
    const freshSession = await import('@/lib/session');
    const freshAdopt = await import('@/lib/session-adopt');
    freshSession.setSessionStoreClientForTests(redis);
    expect(freshSession.getSession(session!.id)).toBeNull();
    const resolution = await freshAdopt.getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: session!.id }),
    );
    expect(resolution?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    freshSession.setSessionStoreClientForTests(undefined);
  });

  it('idle quá 30m không hoạt động: record Redis hết PX, hydrate fail-closed', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    vi.setSystemTime(T0 + 31 * 60 * 1000);
    vi.resetModules();
    const fresh = await import('@/lib/session');
    fresh.setSessionStoreClientForTests(redis);
    await expect(fresh.hydrateSession(session!.id)).resolves.toBe(false);
    expect(fresh.getSession(session!.id)).toBeNull();
    fresh.setSessionStoreClientForTests(undefined);
  });

  it('record Redis hỏng/thiếu danh tính: hydrate false + xóa key hỏng', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    const key = redis.sessKeys()[0];
    redis.strings.set(key, {
      value: JSON.stringify({ operator: { isRoot: true } }),
      expiresAt: T0 + 10 * 60 * 1000,
    });
    vi.resetModules();
    const fresh = await import('@/lib/session');
    fresh.setSessionStoreClientForTests(redis);
    await expect(fresh.hydrateSession(session!.id)).resolves.toBe(false);
    expect(fresh.getSession(session!.id)).toBeNull();
    expect(redis.strings.has(key)).toBe(false);
    fresh.setSessionStoreClientForTests(undefined);
  });
});

describe('dot2767 fail-closed khi Redis lỗi (không fail-open in-memory)', () => {
  it('mint không ghi được Redis -> null, không để lại record/key', async () => {
    redis.failAll = true;
    await expect(
      createSessionPersisted({ ...USER_A }, 'direct'),
    ).resolves.toBeNull();
    redis.failAll = false;
    expect(redis.sessKeys()).toHaveLength(0);
  });

  it('login CheckPwd OK nhưng Redis ghi session lỗi -> 502, không Set-Cookie phiên', async () => {
    mocks.checkPwd.mockResolvedValue({
      id: 'u-a',
      account: '000000',
      topOrganizeId: 'org-1',
    });
    redis.failAll = true;
    const req = {
      json: async () => ({ username: '000000', password: 'x' }),
      cookies: { get: () => undefined },
    } as never;
    const res = await loginPOST(req);
    expect(res.status).toBe(502);
    expect(res.headers.get('set-cookie') ?? '').not.toContain(
      `${SESSION_COOKIE}=`,
    );
  });

  it('hydrate lỗi + cache miss -> guard null dù cookie trình id lạ', async () => {
    redis.failAll = true;
    await expect(
      hydrateSession('123e4567-e89b-42d3-a456-426614174000'),
    ).resolves.toBe(false);
    await expect(
      getOrAdoptSession(
        reqWithCookies({
          [SESSION_COOKIE]: '123e4567-e89b-42d3-a456-426614174000',
        }),
      ),
    ).resolves.toBeNull();
  });

  it('production thiếu REDIS_URL -> mode unavailable, mint fail-closed', async () => {
    setSessionStoreClientForTests(null);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('REDIS_URL', '');
    expect(sessionStoreMode()).toBe('unavailable');
    await expect(
      createSessionPersisted({ ...USER_A }, 'direct'),
    ).resolves.toBeNull();
  });
});

describe('dot2767 tombstone/lineage qua Redis + restart', () => {
  it('logout hủy record Redis + tombstone; restart xong adopt trình id cũ vẫn bị chặn, không validate SSO', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'sso');
    const req = {
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE ? { value: session!.id } : undefined,
      },
    } as never;
    const res = await logoutPOST(req);
    expect(res.status).toBe(200);
    expect(redis.sessKeys()).toHaveLength(0);
    expect(
      [...redis.strings.keys()].some((k) => k.includes(':tomb:')),
    ).toBe(true);

    vi.resetModules();
    const freshSession = await import('@/lib/session');
    const freshAdopt = await import('@/lib/session-adopt');
    freshSession.setSessionStoreClientForTests(redis);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const resolution = await freshAdopt.getOrAdoptSession(
      reqWithCookies({
        [SESSION_COOKIE]: session!.id,
        [SSO_COOKIE]: 'sso-token',
      }),
    );
    expect(resolution).toBeNull();
    expect(freshSession.sessionTombstoned(session!.id)).toBe(true);
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    freshSession.setSessionStoreClientForTests(undefined);
  });

  it('destroy tường minh id tổ tiên ở instance khác hủy hậu duệ trong Redis (family index)', async () => {
    const ancestor = await createSessionPersisted({ ...USER_A }, 'sso');
    const descendant = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: ancestor!.id,
    });
    expect(redis.sessKeys()).toHaveLength(2);

    vi.resetModules();
    const fresh = await import('@/lib/session');
    fresh.setSessionStoreClientForTests(redis);
    await expect(
      fresh.destroySessionPersisted(ancestor!.id, { tombstone: true }),
    ).resolves.toBe(true);
    expect(redis.sessKeys()).toHaveLength(0);
    await expect(fresh.hydrateSession(descendant!.id)).resolves.toBe(false);
    expect(fresh.sessionTombstoned(descendant!.id)).toBe(true);
    fresh.setSessionStoreClientForTests(undefined);
  });
});

describe('dot2767 idle 30m trượt + absolute cap 12h + cookie', () => {
  it('hoạt động đều giữ phiên tới cap 12h rồi hết hạn tuyệt đối dù vẫn hoạt động', async () => {
    expect(SESSION_ABSOLUTE_CAP_MS).toBe(12 * 60 * 60 * 1000);
    const session = await createSessionPersisted({ ...USER_A }, 'direct');
    // Slide mỗi 29 phút tới sát cap.
    for (let t = 29 * 60 * 1000; t < SESSION_ABSOLUTE_CAP_MS; t += 29 * 60 * 1000) {
      vi.setSystemTime(T0 + t);
      expect(getSession(session!.id)?.userCode).toBe('000000');
    }
    vi.setSystemTime(T0 + SESSION_ABSOLUTE_CAP_MS - 60 * 1000);
    expect(getSession(session!.id)).not.toBeNull();
    const header = sessionCookieHeader(
      session!.id,
      T0 + SESSION_ABSOLUTE_CAP_MS,
    );
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Max-Age=60');
    vi.setSystemTime(T0 + SESSION_ABSOLUTE_CAP_MS + 1000);
    expect(getSession(session!.id)).toBeNull();
  });

  it('adopt lại cùng danh tính kế thừa cap predecessor (không lách cap); login direct/đổi người reset cap', async () => {
    const first = await createSessionPersisted({ ...USER_A }, 'sso');
    vi.setSystemTime(T0 + SESSION_ABSOLUTE_CAP_MS + 1000);
    expect(getSession(first!.id)).toBeNull();
    // Cùng danh tính, gốc SSO, predecessor đã chết vì cap -> mint bị chặn.
    await expect(
      createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: first!.id,
      }),
    ).resolves.toBeNull();
    // Đổi danh tính (xác thực mới) reset cap tường minh.
    const other = await createSessionPersisted({ ...USER_B }, 'sso', {
      predecessorId: first!.id,
      resetAbsoluteCap: true,
    });
    expect(other).not.toBeNull();
    // Login trực tiếp (CheckPwd mới) không kế thừa cap phiên SSO cũ.
    const direct = await createSessionPersisted({ ...USER_A }, 'direct', {
      predecessorId: first!.id,
    });
    expect(direct).not.toBeNull();
    expect(getSession(direct!.id)?.userCode).toBe('000000');
  });

  it('cookie production có Secure + HttpOnly + SameSite=Lax', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const header = sessionCookieHeader(
      '123e4567-e89b-42d3-a456-426614174000',
      T0 + 30 * 60 * 1000,
    );
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('; Secure');
    expect(sessionTombstoned(null)).toBe(false);
  });
});
