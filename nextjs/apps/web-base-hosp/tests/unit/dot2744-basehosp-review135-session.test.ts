import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { getOrAdoptSession } from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2744 (review135 slice6) — session/BFF residual chưa phủ sau
 * dot-2732/2738. Senior tự approve (Planning -> Review ->
 * Development -> Testing -> Review -> Publishing; không UI/flow
 * mới, giữ kiến trúc SSO/Redis, không store bền X-06):
 * rotation danh tính qua login trực tiếp đã tombstone id cũ
 * (dot-2732) nhưng rotation qua SSO thì chưa — cả hai đường thay
 * danh tính khi SSO đổi người (guard getOrAdoptSession
 * destroySessionIfAlive, route sso-adopt destroySession) đều hủy
 * id cũ KHÔNG tombstone. Request đang bay chụp id cũ + token SSO
 * người cũ (phiên Redis người cũ còn sống) chạy sau rotation sẽ
 * rơi vào nhánh adopt: record chết + không tombstone -> validate
 * người cũ OK -> mint phiên người cũ, Set-Cookie ghi đè cookie
 * người mới, browser lật ngược danh tính (throttle revalidate
 * 60s giữ danh tính cũ thêm tới ~60s mới lật lại). Fix:
 * tombstone id bị thay ở cả hai đường rotation SSO như login
 * rotation; hủy vì grace dot-2670 vẫn KHÔNG tombstone (SSO hồi
 * phục còn adopt lại), cùng danh tính giữ nguyên id, điều hướng
 * tươi không trình id cũ vẫn adopt như dot-2416.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-26T07:30:00+07:00').getTime();
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
  isRoot: false,
  roleIdList: ['r1'],
};
const USER_B = { ...USER_A, userId: 'u-b', userCode: '111111' };

function reqWithCookies(cookies: Record<string, string>) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
  } as never;
}

function adoptReq(cookies: Record<string, string>) {
  const url = 'http://127.0.0.1:3533/api/auth/sso-adopt?next=%2Fto-chuc';
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
    headers: { get: () => null },
    nextUrl: new URL(url),
    url,
  } as never;
}

function adoptedId(header: string | null | undefined): string {
  const match = header?.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`));
  if (!match) throw new Error(`no session id in header: ${header}`);
  return match[1];
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  mocks.validateSsoToken.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2744 rotation SSO đổi người tombstone id cũ', () => {
  it('guard thay A->B: request đang bay id cũ + token A không mint lại A', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    // Quá throttle revalidate 60s, SSO nay là người B.
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const rotated = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-b' }),
    );
    if (!rotated) throw new Error('rotation phải thành công');
    expect(rotated.operator.userId).toBe('u-b');
    expect(adoptedId(rotated.adoptedCookieHeader)).not.toBe(oldId);
    // Request đang bay chụp trước rotation: id cũ + token SSO của A
    // (Redis A còn sống) — không được mint phiên A ghi đè cookie B,
    // và không chạm Redis cho id đã bị thay.
    mocks.validateSsoToken.mockClear();
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const stale = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(stale).toBeNull();
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('route sso-adopt thay A->B: id cũ trình lại bị chặn cả route lẫn guard', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-b' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(adoptedId(res.headers.get('set-cookie'))).not.toBe(oldId);
    mocks.validateSsoToken.mockClear();
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const staleRoute = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(staleRoute.headers.get('location')).toContain('/login?next=');
    expect(staleRoute.headers.get('set-cookie')).toContain('Max-Age=0');
    const staleGuard = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(staleGuard).toBeNull();
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('guard: tombstone rotation hết hạn ngắn thì id cũ adopt lại được', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-b' }),
    );
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const again = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    if (!again) throw new Error('hết tombstone phải adopt lại được');
    expect(again.operator.userId).toBe('u-a');
    expect(adoptedId(again.adoptedCookieHeader)).not.toBe(oldId);
  });

  it('guard: hủy vì grace (destroy thường) không tombstone, adopt lại như cũ', async () => {
    const { id } = createSession(USER_A, 'sso');
    destroySession(id);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const again = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    if (!again) throw new Error('grace destroy phải adopt lại được');
    expect(adoptedId(again.adoptedCookieHeader)).not.toBe(id);
  });

  it('guard: cùng danh tính qua route giữ nguyên id, không tombstone', async () => {
    const { id } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(getSession(id)?.userId).toBe('u-a');
  });

  it('guard: điều hướng tươi không trình id cũ vẫn adopt người mới', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-b' }),
    );
    const fresh = await getOrAdoptSession(
      reqWithCookies({ [SSO_COOKIE]: 'tok-b' }),
    );
    if (!fresh) throw new Error('điều hướng tươi phải adopt được');
    expect(fresh.operator.userId).toBe('u-b');
  });
});
