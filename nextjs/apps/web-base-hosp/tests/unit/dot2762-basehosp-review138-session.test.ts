import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { destroySession, getSession } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2762 (review138 slice6) — session family/tombstone residual
 * sau dot-2756. Senior tự approve (Planning -> Review ->
 * Development -> Testing -> Review -> Publishing; không UI/flow
 * mới, giữ kiến trúc SSO/Redis, không store bền X-06):
 * 1. dot-2756 destroy tường minh một anh-em N1 hủy + tombstone
 *    N1/N2 nhưng KHÔNG tombstone tổ tiên UUID O của họ: request
 *    adopt đang bay trình O (validate chưa xong) qua cổng
 *    tombstone dot-2732/2738 vì O chưa tombstoned, mint N3 sau
 *    logout/login trình N1 — Set-Cookie N3 ghi đè cookie xóa/
 *    cookie direct, phiên hồi sinh. Route sso-adopt trình O
 *    sau logout N1 cũng mint lại như vậy.
 * 2. Residual ghi ở report dot-2756: record N1 đã mất trước
 *    (destroy grace/hết hạn idle) thì ancestors mất theo record:
 *    logout/login trình N1 không truy được anh-em N2 chia sẻ
 *    tổ tiên O, và adopt trình N1 đã chết mint phiên mới chỉ
 *    mang lineage [N1] (mất O) nên logout trình O không hủy
 *    được hậu duệ thật.
 * Fix ở session.ts: destroyFamily tombstone cả tổ tiên UUID;
 * lineage registry ngắn hạn (TTL = TTL session 30 phút, trần
 * cứng như tombstone) nhớ ancestors UUID của record khi record
 * bị xóa mọi đường (grace/idle/prune/destroy) để destroy tường
 * minh trình id đã chết vẫn hủy cả họ và phiên mint thay id đã
 * chết kế thừa đủ chuỗi. Id rác không phải UUID không vào
 * registry/tombstone tổ tiên (tránh đá phiên lạ cùng id rác,
 * như dot-2756); destroy thường/grace vẫn không chạm họ;
 * điều hướng tươi không trình id vẫn adopt như dot-2416.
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

const T0 = new Date('2026-12-26T11:05:00+07:00').getTime();
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
  isRoot: false,
  roleIdList: ['r1'],
};

function reqWithCookies(cookies: Record<string, string>) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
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

async function adoptFrom(presentedId: string, token = 'tok-a') {
  const req = reqWithCookies({
    [SESSION_COOKIE]: presentedId,
    [SSO_COOKIE]: token,
  });
  const resolution = await getOrAdoptSession(req);
  if (!resolution) throw new Error('adopt phải thành công');
  return { req, resolution, id: adoptedId(resolution.adoptedCookieHeader) };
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

describe('dot2762 tombstone tổ tiên UUID + lineage registry id đã chết', () => {
  it('adopt đang bay trình O + logout trình anh-em N1 -> không mint hồi sinh', async () => {
    const oldId = '11111111-1111-4111-8111-111111111112';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    let resolveValidate: (v: typeof USER_A) => void = () => {};
    mocks.validateSsoToken.mockImplementationOnce(
      () =>
        new Promise<typeof USER_A>((resolve) => {
          resolveValidate = resolve;
        }),
    );
    const inFlight = getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    resolveValidate({ ...USER_A });
    expect(await inFlight).toBeNull();
  });

  it('sso-adopt trình O sau logout anh-em N1 -> login, không validate/mint', async () => {
    const oldId = '22222222-2222-4222-8222-222222222223';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    mocks.validateSsoToken.mockClear();
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('/login?next=');
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('record N1 mất vì grace + logout trình N1 -> anh-em N2 bị hủy, không gắn cookie', async () => {
    const oldId = '33333333-3333-4333-8333-333333333334';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    destroySession(first.id);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    const res = applySessionCookie(sibling.req, sibling.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(sibling.id)).toBeNull();
  });

  it('record N1 hết hạn idle + logout trình N1 -> anh-em N2 còn sống bị hủy', async () => {
    const oldId = '44444444-4444-4444-8444-444444444445';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    vi.setSystemTime(T0 + 29 * 60 * 1000);
    expect(getSession(sibling.id)?.userId).toBe('u-a');
    vi.setSystemTime(T0 + 31 * 60 * 1000);
    expect(getSession(first.id)).toBeNull();
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    expect(getSession(sibling.id)).toBeNull();
  });

  it('adopt trình N1 đã chết kế thừa O: logout trình O hủy phiên mới', async () => {
    const oldId = '55555555-5555-4555-8555-555555555556';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    destroySession(first.id);
    const reborn = await adoptFrom(first.id);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    const res = applySessionCookie(reborn.req, reborn.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(reborn.id)).toBeNull();
  });

  it('login trình N1 đã chết vì grace -> anh-em N2 bị hủy, direct sống', async () => {
    const oldId = '66666666-6666-4666-8666-666666666667';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    destroySession(first.id);
    mocks.checkPwd.mockResolvedValue({
      id: 'u-a',
      account: '000000',
      topOrganizeId: 'org-1',
    });
    const loginRes = await loginPOST(loginReq(first.id));
    expect(loginRes.status).toBe(200);
    expect(getSession(sibling.id)).toBeNull();
    expect(
      getSession(adoptedId(loginRes.headers.get('set-cookie')))?.userId,
    ).toBe('u-a');
  });

  it('guard: tổ tiên id rác không UUID không tombstone, adopt đang bay vẫn mint', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom('x');
    let resolveValidate: (v: typeof USER_A) => void = () => {};
    mocks.validateSsoToken.mockImplementationOnce(
      () =>
        new Promise<typeof USER_A>((resolve) => {
          resolveValidate = resolve;
        }),
    );
    const inFlight = getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: 'x', [SSO_COOKIE]: 'tok-a' }),
    );
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    resolveValidate({ ...USER_A });
    const resolution = await inFlight;
    expect(resolution?.operator.userId).toBe('u-a');
    expect(resolution?.adoptedCookieHeader).toContain(`${SESSION_COOKIE}=`);
  });

  it('guard: điều hướng tươi không trình id sau logout N1 vẫn adopt từ SSO', async () => {
    const oldId = '77777777-7777-4777-8777-777777777778';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    const resolution = await getOrAdoptSession(
      reqWithCookies({ [SSO_COOKIE]: 'tok-a' }),
    );
    expect(resolution?.operator.userId).toBe('u-a');
    expect(resolution?.adoptedCookieHeader).toContain(`${SESSION_COOKIE}=`);
  });

  it('guard: destroy thường/grace N1 không tombstone O, adopt trình O vẫn mint', async () => {
    const oldId = '88888888-8888-4888-8888-888888888889';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    destroySession(first.id);
    const again = await adoptFrom(oldId);
    expect(getSession(again.id)?.userId).toBe('u-a');
    expect(getSession(sibling.id)?.userId).toBe('u-a');
  });

  it('guard: registry hết hạn sau TTL session thì logout id chết không đá họ cũ', async () => {
    const oldId = '99999999-9999-4999-8999-999999999990';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    destroySession(first.id);
    vi.setSystemTime(T0 + 29 * 60 * 1000);
    expect(getSession(sibling.id)?.userId).toBe('u-a');
    vi.setSystemTime(T0 + 31 * 60 * 1000);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    expect(getSession(sibling.id)?.userId).toBe('u-a');
  });
});
