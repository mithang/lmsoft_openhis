import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  createSessionPersisted,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieValue,
  sessionTombstoned,
  setSessionStoreClientForTests,
  type SessionStoreClient,
} from '@/lib/session';

/**
 * dot-2817 (review147 slice5, X-04/X-09 residual sau dot-2813).
 * Quy trình 6 bước, senior tự approve:
 * - Planning/Review: dot-2813 ký cookie `id.sig` nhưng bare-id chỉ
 *   bị từ chối khi NODE_ENV=production + secret hợp lệ. Staging đã
 *   đặt BFF_SESSION_SECRET >=32 (parent xác nhận, không đọc giá
 *   trị) mà chạy NODE_ENV khác production (custom server) thì ai
 *   lấy được id trần vẫn trình thẳng qua guard — HMAC vô nghĩa.
 *   Production THIẾU secret hợp lệ còn tệ hơn: bare-id được nhận
 *   và createSessionPersisted vẫn mint cookie bare (launcher/
 *   callBase chỉ chặn một phần đường; BFF route không qua callBase
 *   vẫn tin phiên). Ngoài production secret ngắn <32 vẫn ký
 *   cookie: chữ ký HMAC lộ trong cookie là oracle brute-force
 *   offline secret yếu (identitySigningSecret chỉ ép độ dài ở
 *   production).
 * - Quyết định senior (chỉ session.ts, không đổi env/base-api):
 *   (1) chỉ ký cookie bằng secret mạnh >=32; secret ngắn coi như
 *   chưa cấu hình ký (bare dev như cũ, không lộ oracle);
 *   (2) bare-id bị từ chối khi production HOẶC đã cấu hình secret
 *   mạnh bất kể NODE_ENV (đặt secret mạnh = bật signed-only,
 *   cookie bare cũ tự lành qua adopt SSO/login mint signed);
 *   (3) createSessionPersisted fail-closed ở production thiếu
 *   secret hợp lệ (productionIdentitySecretError) như đã
 *   fail-closed thiếu Redis — không mint phiên bare production;
 *   (4) ngoại lệ hướng an toàn: destroy/tombstone-check vẫn nhận
 *   bare UUID (logout/login rotation trình cookie bare cũ phải
 *   hủy được record + tombstone chặn adopt đang bay; biết id chỉ
 *   hủy được phiên, không giả danh được).
 * - Regression: signed hợp lệ qua + refresh cấp signed, destroy
 *   qua signed như dot-2813, dev không secret bare như cũ.
 */

const STRONG = 'dot2817-secret-du-dai-32-ky-tu-tro-len';
const NOW = new Date('2026-12-26T10:00:00+07:00');
const USER = {
  userId: 'u-2817',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-1',
} as never;

function fakeRedis(): SessionStoreClient {
  const kv = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  return {
    get: async (key) => kv.get(key) ?? null,
    set: async (key, value) => {
      kv.set(key, value);
      return 'OK';
    },
    del: async (...keys) => {
      let n = 0;
      for (const key of keys) if (kv.delete(key)) n += 1;
      return n;
    },
    sadd: async (key, ...members) => {
      const set = sets.get(key) ?? new Set<string>();
      members.forEach((m) => set.add(m));
      sets.set(key, set);
      return members.length;
    },
    smembers: async (key) => [...(sets.get(key) ?? [])],
    pexpire: async () => 1,
    pttl: async () => -1,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('REDIS_URL', '');
});

afterEach(() => {
  setSessionStoreClientForTests(undefined);
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2817 signed-only khi đã cấu hình secret mạnh (X-04/X-09)', () => {
  it('secret mạnh + NODE_ENV khác production: bare bị chặn, signed qua + refresh signed', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const { id } = createSession(USER);
    const value = sessionCookieValue(id);
    expect(value).toMatch(new RegExp(`^${id}\\.[A-Za-z0-9_-]{43}$`));
    // Id trần lấy từ log/cache không trình thẳng được nữa.
    expect(getSession(id)).toBeNull();
    expect(getSession(value)?.userCode).toBe('000000');
    vi.setSystemTime(new Date(NOW.getTime() + 61_000));
    expect(refreshSessionCookieHeader(id)).toBeNull();
    expect(refreshSessionCookieHeader(value)).toContain(`=${value};`);
    destroySession(value, { tombstone: true });
    expect(getSession(value)).toBeNull();
  });

  it('destroy/tombstone-check vẫn nhận bare UUID: logout cookie bare cũ hủy được phiên signed', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const { id } = createSession(USER);
    const value = sessionCookieValue(id);
    destroySession(id, { tombstone: true });
    expect(sessionTombstoned(id)).toBe(true);
    expect(sessionTombstoned(value)).toBe(true);
    expect(getSession(value)).toBeNull();
  });

  it('secret ngắn <32 ngoài production: không ký cookie (không lộ oracle), bare dev như cũ', () => {
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    const { id } = createSession(USER);
    expect(sessionCookieValue(id)).toBe(id);
    expect(getSession(id)?.userCode).toBe('000000');
    destroySession(id);
  });

  it('không secret ngoài production: bare như cũ (dev/test không vỡ)', () => {
    const { id } = createSession(USER);
    expect(sessionCookieValue(id)).toBe(id);
    expect(getSession(id)?.userCode).toBe('000000');
    destroySession(id);
  });
});

describe('dot2817 production thiếu secret hợp lệ fail-closed (X-04)', () => {
  it('production không secret: bare bị chặn và không mint phiên mới dù Redis có', async () => {
    const { id } = createSession(USER);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(getSession(id)).toBeNull();
    // Redis sẵn sàng (fake) để cô lập cổng secret khỏi cổng Redis.
    setSessionStoreClientForTests(fakeRedis());
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6379');
    await expect(createSessionPersisted(USER, 'direct')).resolves.toBeNull();
    // Secret ngắn ở production cũng không mint.
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    await expect(createSessionPersisted(USER, 'direct')).resolves.toBeNull();
    destroySession(id);
  });

  it('production + secret mạnh + Redis: mint signed qua được guard', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    setSessionStoreClientForTests(fakeRedis());
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6379');
    const session = await createSessionPersisted(USER, 'direct');
    expect(session).not.toBeNull();
    const value = sessionCookieValue(session!.id);
    expect(value).not.toBe(session!.id);
    expect(getSession(session!.id)).toBeNull();
    expect(getSession(value)?.userCode).toBe('000000');
    destroySession(value, { tombstone: true });
  });
});
