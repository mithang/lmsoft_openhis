import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSessionPersisted,
  destroySessionPersisted,
  flushSessionStore,
  getSession,
  hydrateSession,
  SESSION_ABSOLUTE_CAP_MS,
  SESSION_REDIS_KEY_PREFIX,
  sessionAncestors,
  sessionTombstoned,
  setSessionStoreClientForTests,
  type SessionStoreClient,
} from '@/lib/session';

/**
 * dot-2789 (review142 slice2 respawn dot-2783, X-04/X-06/X-09 session/BFF
 * trust). Quy trình 6 bước, senior tự approve theo kế hoạch
 * verify-r142-review142-slice2-report.md:
 * - Planning/Review: dot-2767/2774 đã có Redis store bền, hydrate
 *   cache-hit đối chiếu, tombstone/lineage/dead/family, grace 5m, idle
 *   30m, cap 12h. Audit residual tìm 4 lỗ đóng trọn trong session.ts:
 *   (a) parseSessionSnapshot chỉ chặn createdAt/expiresAt sửa tay;
 *   ssoCheckedAt/ssoLastOkAt/cookieIssuedAt tương lai xa lọt qua hydrate
 *   sau restart -> revalidate SSO không bao giờ due + grace dot-2670
 *   không bao giờ hết; ancestors dài tùy ý cũng lọt.
 *   (b) parseDeadEntry không chặn createdAt tương lai/cổ, ancestors dài
 *   tùy ý, identityKey dài tùy ý -> adopt trình id đã chết kế thừa mốc
 *   cap tương lai, lách absolute cap 12h sau restart.
 *   (c) hydrateSession tin pttl tomb/dead không trần: key sửa tay TTL dài
 *   (hoặc không hết hạn) làm tombstone/dead-lineage local sống quá TTL
 *   thiết kế (60s/30m).
 *   (d) Dead-lineage registry đầy (10000) thì hydrate rớt entry phía
 *   Redis thay vì evict hết hạn/cũ nhất như rememberDeadLineage ->
 *   restart adopt mất lineage + mốc cap. Kèm: dead-entry tối thiểu của
 *   scheduleDestroyFamilyRedis (snapshot thành viên họ mất/hỏng,
 *   identityKey='') làm adopt trình id đã destroy tường minh reset cap
 *   thay vì fail-closed trong TTL dead; login CheckPwd/đổi danh tính
 *   (resetAbsoluteCap) vẫn qua như xác thực mới.
 * - Quyết định senior: payload Redis là biên tin cậy BFF (X-09) nên
 *   strict như tiền lệ chặn payload sửa tay dot-2767 — timestamp ngoài
 *   [0, now+60s dung sai lệch đồng hồ], ancestors >16, dead createdAt
 *   ngoài [now-cap-TTL, now+60s], identityKey >256 đều fail-closed
 *   (snapshot hỏng -> xóa key + phiên chết; dead hỏng -> không nạp
 *   lineage, vẫn không hồi sinh record). Không đổi UI/flow/nhãn, không
 *   async hoá caller sync, giữ nguyên idle/cap/grace/tombstone semantics
 *   cho payload hợp lệ (test biên hợp lệ đi kèm).
 * Test fake Redis + resetModules mô phỏng restart/instance khác — 0
 * Redis/DB/login thật, không in secret. Live-check restart staging thật
 * là residual parent/web-checker; X-04/X-06/X-09 giữ PARTIAL.
 */
const T0 = new Date('2026-12-26T14:39:00+07:00').getTime();
const TTL_MS = 30 * 60 * 1000;
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
  isRoot: true,
  roleIdList: ['r-admin'],
};

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sessKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:sess:${id}`;
const tombKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:tomb:${id}`;
const deadKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:dead:${id}`;
const famKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:fam:${id}`;

class FakeRedis implements SessionStoreClient {
  strings = new Map<string, { value: string; expiresAt: number }>();
  sets = new Map<string, { members: Set<string>; expiresAt: number }>();

  async get(key: string): Promise<string | null> {
    const entry = this.strings.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.strings.delete(key);
      return null;
    }
    return entry.value;
  }
  async set(key: string, value: string, _px: 'PX', ttlMs: number) {
    this.strings.set(key, { value, expiresAt: Date.now() + ttlMs });
    return 'OK';
  }
  async del(...keys: string[]): Promise<number> {
    let n = 0;
    for (const key of keys) {
      if (this.strings.delete(key)) n += 1;
      if (this.sets.delete(key)) n += 1;
    }
    return n;
  }
  async sadd(key: string, ...members: string[]): Promise<number> {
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
    const entry = this.sets.get(key);
    if (!entry || entry.expiresAt <= Date.now()) return [];
    return [...entry.members];
  }
  async pttl(key: string): Promise<number> {
    const entry = this.strings.get(key) ?? this.sets.get(key);
    if (!entry) return -2;
    if (!Number.isFinite(entry.expiresAt)) return -1;
    return Math.max(0, entry.expiresAt - Date.now());
  }
  async pexpire(key: string, ttlMs: number): Promise<number> {
    const s = this.strings.get(key);
    if (s) s.expiresAt = Date.now() + ttlMs;
    const set = this.sets.get(key);
    if (set) set.expiresAt = Date.now() + ttlMs;
    return s || set ? 1 : 0;
  }
}

let redis: FakeRedis;

function seedSnapshot(
  id: string,
  patch: Record<string, unknown> = {},
  keyExpiresAt = T0 + TTL_MS,
) {
  const snapshot = {
    operator: { ...USER_A },
    expiresAt: T0 + 20 * 60 * 1000,
    createdAt: T0 - 60 * 60 * 1000,
    cookieIssuedAt: T0,
    origin: 'sso',
    ssoCheckedAt: T0,
    ssoLastOkAt: T0,
    ancestors: [] as string[],
    ...patch,
  };
  redis.strings.set(sessKey(id), {
    value: JSON.stringify(snapshot),
    expiresAt: keyExpiresAt,
  });
  return snapshot;
}

function seedDead(
  id: string,
  patch: Record<string, unknown> = {},
  keyExpiresAt = T0 + TTL_MS,
) {
  const entry = {
    ancestors: [] as string[],
    createdAt: T0 - 60 * 60 * 1000,
    origin: 'sso',
    identityKey: 'u-a',
    ...patch,
  };
  redis.strings.set(deadKey(id), {
    value: JSON.stringify(entry),
    expiresAt: keyExpiresAt,
  });
  return entry;
}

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

describe('dot2789 (a) parseSessionSnapshot chặn timestamp tương lai/âm + ancestors dài', () => {
  it('ssoCheckedAt/ssoLastOkAt/cookieIssuedAt tương lai xa hoặc âm: hydrate fail-closed + xóa key', async () => {
    const future = T0 + 24 * 60 * 60 * 1000;
    const variants: Array<[string, Record<string, unknown>]> = [
      ['snap-future-checked', { ssoCheckedAt: future }],
      ['snap-future-lastok', { ssoLastOkAt: future }],
      ['snap-future-cookie', { cookieIssuedAt: future }],
      ['snap-negative-lastok', { ssoLastOkAt: -1 }],
      ['snap-negative-created', { createdAt: -1, expiresAt: T0 + 20 * 60 * 1000 }],
    ];
    for (const [id, patch] of variants) {
      seedSnapshot(id, patch);
      await expect(hydrateSession(id)).resolves.toBe(false);
      expect(getSession(id)).toBeNull();
    }
    await flushSessionStore();
    for (const [id] of variants) {
      expect(redis.strings.has(sessKey(id))).toBe(false);
    }
  });

  it('ancestors >16 bị reject; biên hợp lệ ancestors=16 + timestamp lệch đồng hồ 60s vẫn hydrate', async () => {
    seedSnapshot('snap-ancestors-17', {
      ancestors: Array.from({ length: 17 }, (_, i) => uuid(100 + i)),
    });
    await expect(hydrateSession('snap-ancestors-17')).resolves.toBe(false);
    expect(getSession('snap-ancestors-17')).toBeNull();

    seedSnapshot('snap-boundary-ok', {
      ancestors: Array.from({ length: 16 }, (_, i) => uuid(200 + i)),
      cookieIssuedAt: T0 + 60 * 1000,
      ssoCheckedAt: T0 + 60 * 1000,
      ssoLastOkAt: T0 + 60 * 1000,
    });
    await expect(hydrateSession('snap-boundary-ok')).resolves.toBe(true);
    expect(getSession('snap-boundary-ok')?.userCode).toBe('000000');
  });

  it('cache-hit bị sửa tay ssoLastOkAt tương lai: hydrate fail-closed, không merge mốc độc vào cache', async () => {
    const session = await createSessionPersisted({ ...USER_A }, 'sso');
    const raw = JSON.parse(redis.strings.get(sessKey(session!.id))!.value);
    raw.ssoLastOkAt = T0 + 24 * 60 * 60 * 1000;
    raw.ssoCheckedAt = T0 + 24 * 60 * 60 * 1000;
    redis.strings.set(sessKey(session!.id), {
      value: JSON.stringify(raw),
      expiresAt: T0 + TTL_MS,
    });
    await expect(hydrateSession(session!.id)).resolves.toBe(false);
    expect(getSession(session!.id)).toBeNull();
  });
});

describe('dot2789 (b) parseDeadEntry chặn createdAt tương lai/cổ + ancestors/identityKey dài', () => {
  it('dead createdAt tương lai: không nạp, adopt không kế thừa mốc cap tương lai', async () => {
    seedDead('dead-future', { createdAt: T0 + 24 * 60 * 60 * 1000 });
    await expect(hydrateSession('dead-future')).resolves.toBe(false);
    const session = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: 'dead-future',
    });
    expect(session).not.toBeNull();
    await flushSessionStore();
    const persisted = JSON.parse(
      redis.strings.get(sessKey(session!.id))!.value,
    );
    expect(persisted.createdAt).toBe(T0);
  });

  it('dead createdAt cổ hơn cap+TTL: không nạp, adopt không bị mốc cổ chặn oan', async () => {
    seedDead('dead-ancient', {
      createdAt: T0 - SESSION_ABSOLUTE_CAP_MS - TTL_MS - 1000,
    });
    await expect(hydrateSession('dead-ancient')).resolves.toBe(false);
    const session = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: 'dead-ancient',
    });
    expect(session?.expiresAt).toBe(T0 + TTL_MS);
  });

  it('dead ancestors >16 / identityKey >256: không nạp lineage', async () => {
    seedDead('dead-ancestors-17', {
      ancestors: Array.from({ length: 17 }, (_, i) => uuid(300 + i)),
      createdAt: T0 - 11 * 60 * 60 * 1000 - 45 * 60 * 1000,
    });
    await expect(hydrateSession('dead-ancestors-17')).resolves.toBe(false);
    expect(sessionAncestors('dead-ancestors-17')).toEqual([]);
    const session = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: 'dead-ancestors-17',
    });
    expect(session?.expiresAt).toBe(T0 + TTL_MS);

    seedDead('dead-identity-257', {
      ancestors: [uuid(400)],
      identityKey: 'x'.repeat(257),
    });
    await expect(hydrateSession('dead-identity-257')).resolves.toBe(false);
    expect(sessionAncestors('dead-identity-257')).toEqual([]);
  });

  it('biên hợp lệ dead: createdAt đúng [now-cap-TTL, now+60s] + identityKey 256 vẫn nạp lineage', async () => {
    seedDead('dead-boundary-low', {
      ancestors: [uuid(401)],
      createdAt: T0 - SESSION_ABSOLUTE_CAP_MS - TTL_MS,
    });
    await expect(hydrateSession('dead-boundary-low')).resolves.toBe(false);
    expect(sessionAncestors('dead-boundary-low')).toEqual([uuid(401)]);

    seedDead('dead-boundary-high', {
      ancestors: [uuid(402)],
      createdAt: T0 + 60 * 1000,
      identityKey: 'x'.repeat(256),
    });
    await expect(hydrateSession('dead-boundary-high')).resolves.toBe(false);
    expect(sessionAncestors('dead-boundary-high')).toEqual([uuid(402)]);
  });
});

describe('dot2789 (c) hydrate kẹp pttl tomb/dead theo TTL thiết kế', () => {
  it('tomb pttl dài/không hết hạn: tombstone local vẫn hết sau 60s', async () => {
    redis.strings.set(tombKey('tomb-long'), {
      value: '1',
      expiresAt: T0 + 24 * 60 * 60 * 1000,
    });
    redis.strings.set(tombKey('tomb-noexpiry'), {
      value: '1',
      expiresAt: Number.POSITIVE_INFINITY,
    });
    await expect(hydrateSession('tomb-long')).resolves.toBe(false);
    await expect(hydrateSession('tomb-noexpiry')).resolves.toBe(false);
    expect(sessionTombstoned('tomb-long')).toBe(true);
    expect(sessionTombstoned('tomb-noexpiry')).toBe(true);

    vi.setSystemTime(T0 + 61 * 1000);
    expect(sessionTombstoned('tomb-long')).toBe(false);
    expect(sessionTombstoned('tomb-noexpiry')).toBe(false);
  });

  it('dead pttl dài/không hết hạn: dead-lineage local vẫn hết sau 30m, adopt sau đó reset cap', async () => {
    const nearCap = T0 - 11 * 60 * 60 * 1000 - 45 * 60 * 1000;
    seedDead('dead-long', { createdAt: nearCap }, T0 + 24 * 60 * 60 * 1000);
    seedDead(
      'dead-noexpiry',
      { createdAt: nearCap },
      Number.POSITIVE_INFINITY,
    );
    await expect(hydrateSession('dead-long')).resolves.toBe(false);
    await expect(hydrateSession('dead-noexpiry')).resolves.toBe(false);

    vi.setSystemTime(T0 + TTL_MS + 60 * 1000);
    for (const id of ['dead-long', 'dead-noexpiry']) {
      const session = await createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: id,
      });
      expect(session?.expiresAt).toBe(T0 + TTL_MS + 60 * 1000 + TTL_MS);
    }
  });
});

describe('dot2789 (d) dead-lineage registry đầy + identityKey rỗng', () => {
  async function fillDeadRegistry(shortLivedId?: string) {
    for (let i = 0; i < 10000; i += 1) {
      const id = `dead-${String(i).padStart(5, '0')}`;
      seedDead(
        id,
        i === 0
          ? {
              createdAt: T0 - 11 * 60 * 60 * 1000 - 45 * 60 * 1000,
              identityKey: 'u-a',
            }
          : { createdAt: T0, identityKey: 'other' },
        id === shortLivedId ? T0 + 1000 : T0 + TTL_MS,
      );
    }
    for (let i = 0; i < 10000; i += 1) {
      await hydrateSession(`dead-${String(i).padStart(5, '0')}`);
    }
    await flushSessionStore();
  }

  it(
    'registry đầy 10000: hydrate entry mới evict cũ nhất thay vì rớt entry Redis',
    async () => {
      await fillDeadRegistry();
      seedDead('dead-target', {
        createdAt: T0 - 11 * 60 * 60 * 1000 - 45 * 60 * 1000,
      });
      await expect(hydrateSession('dead-target')).resolves.toBe(false);

      // Entry mới được nạp: adopt kế thừa mốc cap (còn 15m).
      const inherited = await createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: 'dead-target',
      });
      expect(inherited?.expiresAt).toBe(T0 + 15 * 60 * 1000);
      // Entry cũ nhất bị evict: adopt trình id đó reset cap.
      const evicted = await createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: 'dead-00000',
      });
      expect(evicted?.expiresAt).toBe(T0 + TTL_MS);
    },
    60000,
  );

  it(
    'registry đầy nhưng có entry hết hạn: quét hết hạn trước, giữ entry cũ nhất còn sống',
    async () => {
      await fillDeadRegistry('dead-05000');
      vi.setSystemTime(T0 + 2000);
      seedDead(
        'dead-target-2',
        { createdAt: T0 - 11 * 60 * 60 * 1000 - 45 * 60 * 1000 },
        T0 + 2000 + TTL_MS,
      );
      await expect(hydrateSession('dead-target-2')).resolves.toBe(false);

      const inherited = await createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: 'dead-target-2',
      });
      expect(inherited?.expiresAt).toBe(T0 + 15 * 60 * 1000);
      const oldestKept = await createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: 'dead-00000',
      });
      expect(oldestKept?.expiresAt).toBe(T0 + 15 * 60 * 1000);
    },
    60000,
  );

  it('dead identityKey rỗng: adopt non-reset fail-closed trong TTL dead, resetAbsoluteCap vẫn qua, hết TTL qua lại', async () => {
    seedDead('dead-unknown-identity', {
      ancestors: [uuid(500)],
      createdAt: T0,
      origin: 'direct',
      identityKey: '',
    });
    await expect(hydrateSession('dead-unknown-identity')).resolves.toBe(false);

    await expect(
      createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: 'dead-unknown-identity',
      }),
    ).resolves.toBeNull();
    await expect(
      createSessionPersisted({ ...USER_A }, 'direct', {
        predecessorId: 'dead-unknown-identity',
      }),
    ).resolves.toBeNull();
    // Login CheckPwd/đổi danh tính = xác thực mới, reset cap tường minh.
    const fresh = await createSessionPersisted({ ...USER_A }, 'direct', {
      predecessorId: 'dead-unknown-identity',
      resetAbsoluteCap: true,
    });
    expect(fresh?.expiresAt).toBe(T0 + TTL_MS);

    vi.setSystemTime(T0 + TTL_MS + 60 * 1000);
    const afterTtl = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: 'dead-unknown-identity',
    });
    expect(afterTtl?.expiresAt).toBe(T0 + TTL_MS + 60 * 1000 + TTL_MS);
  });

  it('destroy họ khi snapshot hậu duệ mất: dead tối thiểu identityKey rỗng chặn adopt trình id hậu duệ', async () => {
    const ancestor = await createSessionPersisted({ ...USER_A }, 'sso');
    const descendant = await createSessionPersisted({ ...USER_A }, 'sso', {
      predecessorId: ancestor!.id,
    });
    // Snapshot hậu duệ mất phía Redis (flush/evict/sửa tay) trước logout.
    redis.strings.delete(sessKey(descendant!.id));

    vi.resetModules();
    const instC = await import('@/lib/session');
    instC.setSessionStoreClientForTests(redis);
    await expect(
      instC.destroySessionPersisted(ancestor!.id, { tombstone: true }),
    ).resolves.toBe(true);
    const deadDescendant = JSON.parse(
      redis.strings.get(deadKey(descendant!.id))!.value,
    );
    expect(deadDescendant.identityKey).toBe('');

    vi.resetModules();
    const instD = await import('@/lib/session');
    instD.setSessionStoreClientForTests(redis);
    await expect(instD.hydrateSession(descendant!.id)).resolves.toBe(false);
    // Tombstone 60s hết, dead tối thiểu còn trong TTL 30m: adopt
    // trình id đã destroy tường minh vẫn fail-closed, không reset cap.
    vi.setSystemTime(T0 + 61 * 1000);
    await expect(
      instD.createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: descendant!.id,
      }),
    ).resolves.toBeNull();
    const fresh = await instD.createSessionPersisted({ ...USER_A }, 'direct', {
      predecessorId: descendant!.id,
      resetAbsoluteCap: true,
    });
    expect(fresh?.expiresAt).toBe(T0 + 61 * 1000 + TTL_MS);
    instC.setSessionStoreClientForTests(undefined);
    instD.setSessionStoreClientForTests(undefined);
  });

  it('dead tối thiểu của họ lineage dài: ancestors ghi Redis không vượt trần 16 của parseDeadEntry', async () => {
    const id = uuid(99);
    const descendantId = uuid(999);
    seedSnapshot(id, {
      ancestors: Array.from({ length: 16 }, (_, i) => uuid(600 + i)),
    });
    redis.sets.set(famKey(id), {
      members: new Set([descendantId]),
      expiresAt: T0 + TTL_MS,
    });
    await expect(hydrateSession(id)).resolves.toBe(true);
    await expect(
      destroySessionPersisted(id, { tombstone: true }),
    ).resolves.toBe(true);
    const deadDescendant = JSON.parse(
      redis.strings.get(deadKey(descendantId))!.value,
    );
    expect(deadDescendant.identityKey).toBe('');
    expect(deadDescendant.ancestors.length).toBeLessThanOrEqual(16);

    vi.resetModules();
    const instD = await import('@/lib/session');
    instD.setSessionStoreClientForTests(redis);
    await expect(instD.hydrateSession(descendantId)).resolves.toBe(false);
    vi.setSystemTime(T0 + 61 * 1000);
    await expect(
      instD.createSessionPersisted({ ...USER_A }, 'sso', {
        predecessorId: descendantId,
      }),
    ).resolves.toBeNull();
    instD.setSessionStoreClientForTests(undefined);
  });
});
