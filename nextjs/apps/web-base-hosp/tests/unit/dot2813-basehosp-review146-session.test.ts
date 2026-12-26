import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBaseEnvelope, callBase } from '@/lib/base-api';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  createSession,
  createSessionPersisted,
  destroySession,
  getSession,
  hydrateSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
  sessionCookieValue,
  sessionTombstoned,
} from '@/lib/session';

/**
 * dot-2813 (review146 slice6, X-04/X-09 residual sau dot-2807).
 * Quy trình 6 bước, senior tự approve:
 * - Planning/Review: Redis store fail-closed + idle 30m/cap 12h đã
 *   có (dot-2767, regression dưới đây); backend C# verify
 *   identitySig là slice backend riêng. Lỗ còn đo được phía BFF:
 *   (1) cookie session là bare UUID — ai lấy được id (log/cache/
 *   XSS phụ) trình thẳng là vào, secret staging đã đặt mà chưa
 *   dùng ký cookie (residual dot-2792 ghi sweep migration riêng);
 *   (2) đường callBase trực tiếp (doi-mat-khau/visit-num) qua mặt
 *   guard production dot-2807 (chỉ dispatch /api/base chặn) và
 *   buildBaseEnvelope chỉ gỡ identitySig đúng hoa-thường ở cấp
 *   ngoài — biến thể lồng/hoa-thường sống sót xuống backend.
 * - Quyết định senior: ký HMAC cookie `id.sig` bằng
 *   BFF_SESSION_SECRET (domain riêng) khi secret hợp lệ; mọi entry
 *   session.ts normalize giá trị trình kèm (signed hợp lệ -> id
 *   trần nội bộ, store/Redis/tombstone giữ id trần). Production +
 *   secret hợp lệ thì bare-id bị từ chối (migration: cookie cũ
 *   bare -> adopt lại qua SSO/login mint signed, không khóa cứng);
 *   ngoài production hoặc chưa có secret giữ bare cho dev/test như
 *   cũ (124 helper test không vỡ). Sig sai/thiếu secret mà trình
 *   signed -> fail-closed mọi môi trường. callBase tự chặn
 *   IDENTITY_CONFIG ở production thiếu secret trước token/fetch
 *   (mọi caller, không chỉ dispatch) và buildBaseEnvelope cắt
 *   identitySig client mọi hoa-thường/cấp lồng tại nguồn.
 */

const STRONG = 'dot2813-secret-du-dai-32-ky-tu-tro-len';
const NOW = new Date('2026-12-26T10:00:00+07:00');
const USER = {
  userId: 'u-2813',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-1',
} as never;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('REDIS_URL', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2813 cookie session ký HMAC (X-04/X-09)', () => {
  it('có secret: header id.sig, signed qua, sig giả/bare production bị chặn', async () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const { id, expiresAt } = createSession(USER);
    const value = sessionCookieValue(id);
    expect(value).toMatch(new RegExp(`^${id}\\.[A-Za-z0-9_-]{43}$`));
    expect(sessionCookieHeader(id, expiresAt)).toContain(
      `${SESSION_COOKIE}=${value};`,
    );
    expect(getSession(value)?.userCode).toBe('000000');
    await expect(hydrateSession(value)).resolves.toBe(true);
    // Sig giả / đổi id giữ sig cũ / secret khác -> fail-closed.
    expect(getSession(`${id}.${'A'.repeat(43)}`)).toBeNull();
    const other = createSession(USER);
    expect(getSession(`${other.id}.${value.split('.')[1]}`)).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', 'dot2813-secret-khac-du-dai-32-ky-tu-x');
    expect(getSession(value)).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    // Bare-id: dot-2817 secret mạnh bật signed-only mọi NODE_ENV.
    expect(getSession(id)).toBeNull();
    vi.stubEnv('NODE_ENV', 'production');
    expect(getSession(id)).toBeNull();
    expect(getSession(value)).toBeNull(); // dot-2827 tombstone gate: secret sai da huy phien fail-closed
    // Refresh qua signed cấp lại signed; destroy qua signed tombstone id trần.
    vi.setSystemTime(new Date(NOW.getTime() + 61_000));
    expect(refreshSessionCookieHeader(value)).toContain(
      `${SESSION_COOKIE}=${value};`,
    );
    destroySession(value, { tombstone: true });
    expect(sessionTombstoned(value)).toBe(true);
    expect(getSession(value)).toBeNull();
    destroySession(other.id);
  });

  it('chưa có secret: header bare như cũ; trình signed không verify được -> chặn', () => {
    const { id, expiresAt } = createSession(USER);
    expect(sessionCookieValue(id)).toBe(id);
    expect(sessionCookieHeader(id, expiresAt)).toContain(
      `${SESSION_COOKIE}=${id};`,
    );
    expect(getSession(id)?.userCode).toBe('000000');
    expect(getSession(`${id}.${'A'.repeat(43)}`)).toBeNull();
    destroySession(id);
  });
});

describe('dot2813 callBase trực tiếp fail-closed + strip tại nguồn (X-09)', () => {
  it('production thiếu secret: callBase chặn IDENTITY_CONFIG trước fetch', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('upstream không được gọi');
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    await expect(
      callBase(
        'User_SubmitPersonalPassword',
        { newpwd: 'x' },
        { identity: { userCode: '000000', userName: 'Quản trị' }, organizeId: 'org-1' },
        'ack',
      ),
    ).rejects.toMatchObject({ code: 'IDENTITY_CONFIG' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('buildBaseEnvelope cắt identitySig client mọi hoa-thường/cấp lồng, giữ sig thật', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const env = buildBaseEnvelope(
      {
        keyword: 'a',
        IdentitySig: 'gia-1',
        entity: { IDENTITYSIG: 'gia-2', Name: 'Khoa' },
        rows: [{ identitysig: 'gia-3', Code: 'K1' }],
      },
      'tok',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      NOW,
    );
    expect(env.keyword).toBe('a');
    expect(env.entity).toEqual({ Name: 'Khoa' });
    expect(env.rows).toEqual([{ Code: 'K1' }]);
    expect(env.identitySig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(env.identitySig).not.toBe('gia-1');
    expect(Object.keys(env).filter((k) => k.toLowerCase() === 'identitysig')).toEqual([
      'identitySig',
    ]);
  });
});

describe('dot2813 regression Redis fail-closed + idle/cap (X-04/X-06)', () => {
  it('production thiếu REDIS_URL không mint; idle 30m hết hạn', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(createSessionPersisted(USER, 'direct')).resolves.toBeNull();
    vi.stubEnv('NODE_ENV', 'test');
    const { id } = createSession(USER);
    vi.setSystemTime(new Date(NOW.getTime() + 31 * 60_000));
    expect(getSession(id)).toBeNull();
  });
});
