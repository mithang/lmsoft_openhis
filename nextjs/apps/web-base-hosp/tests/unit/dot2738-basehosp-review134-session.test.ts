import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2738 (review134 slice6) — session/BFF residual sau tombstone
 * dot-2732. Senior tự approve (Planning -> Review -> Development ->
 * Testing -> Review -> Publishing; không UI/flow mới, giữ kiến trúc
 * SSO/Redis, không store bền X-06): dot-2732 chặn nhánh adopt của
 * getOrAdoptSession trình id đã destroy tường minh, nhưng còn hai
 * đường cấp Set-Cookie lách tombstone đó:
 * 1. Route /api/auth/sso-adopt validate OK thì mint vô điều kiện —
 *    request đang bay trình id cũ mà logout/return-sso-home/login
 *    rotation destroy + tombstone song song (trước hoặc trong lúc
 *    await validate) vẫn mint phiên mới, Set-Cookie ghi đè cookie
 *    xóa, phiên hồi sinh sau đăng xuất tường minh. Nhánh cùng-người
 *    update thất bại vì record đã mất cũng rơi xuống mint này
 *    (dot-2676 chủ đích khi chưa có tombstone; nay destroy tường
 *    minh phải fail-closed, destroy thường/grace vẫn mint như cũ).
 * 2. applySessionCookie gắn adoptedCookieHeader chụp lúc guard mà
 *    không kiểm lại: route guard adopt xong await upstream, logout
 *    song song destroy + tombstone phiên vừa adopt, response vẫn
 *    Set-Cookie id đã chết ghi đè cookie xóa — browser kẹt cookie
 *    tombstoned nên request sau bị chặn adopt 60s dù SSO còn sống.
 * Fix: sso-adopt kiểm tombstone trước validate (không chạm Redis
 * cho request đã đăng xuất) và sau await trước mint, tombstoned
 * thì về login + xóa cookie chết (điều hướng tươi không trình id
 * vẫn adopt như thiết kế); applySessionCookie không gắn adopted
 * header nếu id adopt đã tombstoned tại thời điểm gắn (destroy
 * thường không tombstone giữ hành vi cũ, tự lành qua re-adopt).
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-26T06:30:00+07:00').getTime();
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

describe('dot2738 sso-adopt không lách tombstone dot-2732', () => {
  it('cùng người + logout song song trong await validate -> login + xóa cookie, không mint', async () => {
    const { id } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockImplementation(async () => {
      await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: id }));
      return { ...USER_A };
    });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('/login?next=');
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(getSession(id)).toBeNull();
  });

  it('khác người + logout song song trong await validate -> login, không mint danh tính mới', async () => {
    const { id } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockImplementation(async () => {
      await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: id }));
      return { ...USER_B };
    });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-b' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('/login?next=');
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('id đã logout trước đó -> login ngay, không chạm Redis, không mint', async () => {
    const oldId = '66666666-6666-4666-8666-666666666666';
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('/login?next=');
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('guard: không trình cookie BFF (điều hướng tươi) vẫn mint từ SSO', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await ssoAdoptGET(adoptReq({ [SSO_COOKIE]: 'tok-a' }));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(adoptedId(res.headers.get('set-cookie'))).toBeTruthy();
  });

  it('guard: record chết idle không tombstone vẫn mint như dot-2416', async () => {
    const deadId = '77777777-7777-4777-8777-777777777777';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: deadId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(adoptedId(res.headers.get('set-cookie'))).not.toBe(deadId);
  });

  it('guard: destroy thường (grace/replace) không tombstone vẫn mint lại', async () => {
    const { id } = createSession(USER_A, 'sso');
    destroySession(id);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(adoptedId(res.headers.get('set-cookie'))).not.toBe(id);
  });

  it('guard: tombstone hết hạn ngắn thì mint lại được, không kẹt vĩnh viễn', async () => {
    const oldId = '88888888-8888-4888-8888-888888888888';
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(adoptedId(res.headers.get('set-cookie'))).toBeTruthy();
  });
});

describe('dot2738 applySessionCookie không gắn adopted header đã chết', () => {
  it('phiên vừa adopt bị logout destroy+tombstone trước khi gắn -> không Set-Cookie id chết', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({ [SSO_COOKIE]: 'tok-a' });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    const id = adoptedId(resolution.adoptedCookieHeader);
    // Route đang await upstream thì logout song song destroy phiên.
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: id }));
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('guard: destroy thường không tombstone vẫn gắn như cũ (tự lành qua re-adopt)', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({ [SSO_COOKIE]: 'tok-a' });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    destroySession(adoptedId(resolution.adoptedCookieHeader));
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(resolution.adoptedCookieHeader);
  });

  it('guard: phiên adopt còn sống vẫn gắn Set-Cookie + no-store như cũ', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({ [SSO_COOKIE]: 'tok-a' });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(resolution.adoptedCookieHeader);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
