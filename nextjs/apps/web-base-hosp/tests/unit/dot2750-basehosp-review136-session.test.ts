import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2750 (review136 slice6) — session/BFF residual sau rotation
 * tombstone dot-2744. Senior tự approve (Planning -> Review ->
 * Development -> Testing -> Review -> Publishing; không UI/flow
 * mới, giữ kiến trúc SSO/Redis, không store bền X-06):
 * tombstone dot-2732/2738/2744 chặn request trình ĐÚNG id đã destroy
 * tường minh, nhưng phiên mint THAY id đó thì không gắn lineage:
 * guard adopt từ id chết O mint N (browser chưa nhận N, cookie vẫn
 * O), route await upstream, logout song song trình O (id thật trong
 * cookie jar) destroy + tombstone O — applySessionCookie dot-2738
 * chỉ kiểm tombstone của N nên vẫn gắn Set-Cookie N ghi đè cookie
 * xóa, phiên hồi sinh sau đăng xuất tường minh. Cùng lỗ ở rotation
 * guard A->B (logout trình O cũ), route sso-adopt replace và login
 * rotation (adopt N đang bay sống sót qua login, gắn đè cookie
 * direct). Fix: record mint thay id đã trình lưu ancestors (lineage
 * cap), destroy tường minh (tombstone) id tổ tiên hủy + tombstone
 * mọi phiên hậu duệ còn trong store — applySessionCookie tự chặn
 * qua cổng tombstone dot-2738. Destroy thường/grace không tombstone
 * không chạm hậu duệ (SSO hồi phục adopt lại như dot-2670/2744),
 * logout id không liên quan không đá phiên adopt, điều hướng tươi
 * không trình id vẫn adopt như dot-2416.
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

const T0 = new Date('2026-12-26T08:30:00+07:00').getTime();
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

function loginReq(sessionId: string) {
  return {
    cookies: {
      get: (name: string) =>
        name === SESSION_COOKIE ? { value: sessionId } : undefined,
    },
    json: async () => ({ username: '000000', password: 'x' }),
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
  mocks.checkPwd.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2750 destroy tường minh id tổ tiên hủy phiên hậu duệ', () => {
  it('adopt từ id chết O + logout trình O trước khi gắn cookie -> không hồi sinh N', async () => {
    const oldId = '11111111-1111-4111-8111-111111111111';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({
      [SESSION_COOKIE]: oldId,
      [SSO_COOKIE]: 'tok-a',
    });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    const newId = adoptedId(resolution.adoptedCookieHeader);
    // Browser chưa nhận N nên cookie jar vẫn O: logout trình O.
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(newId)).toBeNull();
  });

  it('rotation guard A->B + logout trình id cũ O -> không gắn cookie B', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const req = reqWithCookies({
      [SESSION_COOKIE]: oldId,
      [SSO_COOKIE]: 'tok-b',
    });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('rotation phải thành công');
    expect(resolution.operator.userId).toBe('u-b');
    const newId = adoptedId(resolution.adoptedCookieHeader);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(newId)).toBeNull();
  });

  it('lineage qua chuỗi adopt -> rotation: logout id gốc O vẫn hủy N2', async () => {
    const oldId = '22222222-2222-4222-8222-222222222222';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    if (!first) throw new Error('adopt phải thành công');
    const firstId = adoptedId(first.adoptedCookieHeader);
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const req = reqWithCookies({
      [SESSION_COOKIE]: firstId,
      [SSO_COOKIE]: 'tok-b',
    });
    const second = await getOrAdoptSession(req);
    if (!second) throw new Error('rotation phải thành công');
    const secondId = adoptedId(second.adoptedCookieHeader);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    const res = applySessionCookie(req, second, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(secondId)).toBeNull();
  });

  it('route sso-adopt replace A->B + logout trình O -> phiên B chết', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-b' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    const newId = adoptedId(res.headers.get('set-cookie'));
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    expect(getSession(newId)).toBeNull();
  });

  it('login rotation trình O hủy adopt N đang bay; logout O cũ hủy cả direct', async () => {
    const oldId = '33333333-3333-4333-8333-333333333333';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({
      [SESSION_COOKIE]: oldId,
      [SSO_COOKIE]: 'tok-a',
    });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    const adoptId = adoptedId(resolution.adoptedCookieHeader);
    mocks.checkPwd.mockResolvedValue({
      id: 'u-a',
      account: '000000',
      topOrganizeId: 'org-1',
    });
    const loginRes = await loginPOST(loginReq(oldId));
    expect(loginRes.status).toBe(200);
    const directId = adoptedId(loginRes.headers.get('set-cookie'));
    // Adopt đang bay không gắn đè cookie direct vừa cấp.
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(adoptId)).toBeNull();
    expect(getSession(directId)?.userId).toBe('u-a');
    // Logout chụp cookie O từ trước login tới sau: fail-closed.
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    expect(getSession(directId)).toBeNull();
  });

  it('guard: logout id không liên quan không đá phiên adopt', async () => {
    const oldId = '44444444-4444-4444-8444-444444444444';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({
      [SESSION_COOKIE]: oldId,
      [SSO_COOKIE]: 'tok-a',
    });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    await logoutPOST(
      reqWithCookies({
        [SESSION_COOKIE]: '55555555-5555-4555-8555-555555555555',
      }),
    );
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      resolution.adoptedCookieHeader,
    );
    expect(
      getSession(adoptedId(resolution.adoptedCookieHeader))?.userId,
    ).toBe('u-a');
  });

  it('guard: destroy thường/grace id tổ tiên không tombstone, không chạm hậu duệ', async () => {
    const oldId = '66666666-6666-4666-8666-666666666666';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({
      [SESSION_COOKIE]: oldId,
      [SSO_COOKIE]: 'tok-a',
    });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    destroySession(oldId);
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      resolution.adoptedCookieHeader,
    );
  });

  it('guard: điều hướng tươi không trình id vẫn adopt + gắn cookie', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const req = reqWithCookies({ [SSO_COOKIE]: 'tok-a' });
    const resolution = await getOrAdoptSession(req);
    if (!resolution) throw new Error('adopt phải thành công');
    const res = applySessionCookie(req, resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      resolution.adoptedCookieHeader,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
