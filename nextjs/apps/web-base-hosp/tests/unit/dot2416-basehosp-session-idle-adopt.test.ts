import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, createSession, destroySession, getSession } from '@/lib/session';
import { SSO_COOKIE } from '@/lib/cookies';
import { baseBffGet } from '@/lib/base-bff';
import { GET as sessionGET } from '@/app/api/auth/session/route';

/**
 * dot-2416: idle >30 phút ở web-base-hosp nhưng phiên SSO .NET còn sống
 * (người dùng vẫn hoạt động ở cổng SSO/cổng khác nên Redis OHIS:<token>
 * được sliding, hoặc BFF restart mất store in-memory) thì BFF phải tự
 * adopt lại từ cookie SSO còn sống — đúng UALogin gốc (đọc Redis, từ chối
 * SIDELINED/hết hạn) — thay vì văng 401/login. SSO chết/không hợp lệ vẫn
 * 401/login như cũ, không nới bảo mật, không tạo auth mới.
 *
 * validateSsoToken được mock (phần đọc Redis/SIDELINED/TTL đã có test
 * riêng ở sso-adopt.test.ts); test này chứng minh wiring adopt ở
 * GET /api/auth/session, base-bff dispatch và requireOperator.
 */
const mocks = vi.hoisted(() => ({
  validateSsoToken: vi.fn(),
  cookieJar: new Map<string, string>(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = mocks.cookieJar.get(name);
      return value ? { value } : undefined;
    },
  }),
}));

vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));

const T0 = new Date('2026-12-23T08:00:00+07:00').getTime();
const SSO_OPERATOR = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
};

function reqWithCookies(
  cookies: Record<string, string>,
  url = 'http://127.0.0.1:3533/api/auth/session',
) {
  return {
    cookies: {
      get: (name: string) => (cookies[name] ? { value: cookies[name] } : undefined),
    },
    nextUrl: new URL(url),
  } as never;
}

/** Tạo session BFF ở T0 rồi nhảy qua mốc idle 31 phút (BFF hết hạn). */
function expiredBffSessionId(): string {
  vi.setSystemTime(T0);
  const { id } = createSession({ userCode: '000000', topOrganizeId: 'org-1' });
  vi.setSystemTime(T0 + 31 * 60 * 1000);
  return id;
}

function adoptedIdFrom(setCookie: string | null): string {
  const match = setCookie?.match(new RegExp(`${SESSION_COOKIE}=([^;]+);`));
  expect(match, 'Set-Cookie session BFF mới').not.toBeNull();
  return match![1];
}

beforeEach(() => {
  vi.useFakeTimers();
  mocks.validateSsoToken.mockReset();
  mocks.redirect.mockClear();
  mocks.cookieJar.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dot2416 GET /api/auth/session — idle >30m, SSO còn sống', () => {
  it('BFF hết hạn + SSO sống -> 200 + mint session BFF mới (Set-Cookie Max-Age=1800)', async () => {
    const oldId = expiredBffSessionId();
    mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);

    const res = await sessionGET(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-song' }),
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; user: { userCode: string } };
    expect(body.ok).toBe(true);
    expect(body.user.userCode).toBe('000000');
    expect(mocks.validateSsoToken).toHaveBeenCalledWith('sso-token-song');
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toContain('Max-Age=1800');
    const newId = adoptedIdFrom(setCookie);
    expect(newId).not.toBe(oldId);
    expect(getSession(newId)?.userCode).toBe('000000');
    destroySession(newId);
  });

  it('không còn cookie BFF + SSO sống -> vẫn adopt 200 (middleware exempt /api/auth/*)', async () => {
    vi.setSystemTime(T0 + 31 * 60 * 1000);
    mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);

    const res = await sessionGET(reqWithCookies({ [SSO_COOKIE]: 'sso-token-song' }));

    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=1800');
    destroySession(adoptedIdFrom(res.headers.get('set-cookie')));
  });

  it('BFF hết hạn + SSO chết/không hợp lệ -> 401 trần, không mint', async () => {
    const oldId = expiredBffSessionId();
    mocks.validateSsoToken.mockResolvedValue(null);

    const res = await sessionGET(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-chet' }),
    );

    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('không cookie SSO -> 401, không gọi validate Redis', async () => {
    const oldId = expiredBffSessionId();

    const res = await sessionGET(reqWithCookies({ [SESSION_COOKIE]: oldId }));

    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('BFF còn sống -> 200 như cũ, không phụ thuộc validate SSO', async () => {
    vi.setSystemTime(T0);
    const { id } = createSession({ userCode: '000000', userName: 'Quan tri' });
    vi.setSystemTime(T0 + 10 * 60 * 1000);
    mocks.validateSsoToken.mockResolvedValue(null);

    const res = await sessionGET(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'sso-token-chet' }),
    );

    expect(res.status).toBe(200);
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    destroySession(id);
  });
});

describe('dot2416 base-bff dispatch — idle >30m, SSO còn sống', () => {
  it('BFF hết hạn + SSO sống -> qua guard (403 allowlist, không 401) + Set-Cookie adopt', async () => {
    const oldId = expiredBffSessionId();
    mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);

    const res = await baseBffGet(
      reqWithCookies(
        { [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-song' },
        'http://127.0.0.1:3533/api/base?action=__khong_co__',
      ),
    );

    expect(res.status).toBe(403);
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toContain('Max-Age=1800');
    const newId = adoptedIdFrom(setCookie);
    expect(newId).not.toBe(oldId);
    expect(getSession(newId)?.userCode).toBe('000000');
    destroySession(newId);
  });

  it('BFF hết hạn + SSO chết -> 401 trần như cũ', async () => {
    const oldId = expiredBffSessionId();
    mocks.validateSsoToken.mockResolvedValue(null);

    const res = await baseBffGet(
      reqWithCookies(
        { [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'sso-token-chet' },
        'http://127.0.0.1:3533/api/base?action=__khong_co__',
      ),
    );

    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('dot2416 requireOperator — idle >30m, SSO còn sống', () => {
  it('BFF hết hạn + SSO sống -> trả operator, không đá về /login', async () => {
    const oldId = expiredBffSessionId();
    mocks.cookieJar.set(SESSION_COOKIE, oldId);
    mocks.cookieJar.set(SSO_COOKIE, 'sso-token-song');
    mocks.validateSsoToken.mockResolvedValue(SSO_OPERATOR);
    const { requireOperator } = await import('@/lib/require-operator');

    const operator = await requireOperator();

    expect(operator.userCode).toBe('000000');
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('BFF hết hạn + SSO chết -> redirect /login như cũ', async () => {
    const oldId = expiredBffSessionId();
    mocks.cookieJar.set(SESSION_COOKIE, oldId);
    mocks.cookieJar.set(SSO_COOKIE, 'sso-token-chet');
    mocks.validateSsoToken.mockResolvedValue(null);
    const { requireOperator } = await import('@/lib/require-operator');

    await expect(requireOperator()).rejects.toThrow('REDIRECT:/login');
  });
});
