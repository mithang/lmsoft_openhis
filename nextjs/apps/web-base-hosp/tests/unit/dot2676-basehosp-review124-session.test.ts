import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  SSO_REVALIDATE_GRACE_MS,
  getOrAdoptSession,
} from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2676 (review124 slice4): residual adopt/revalidate/grace sau
 * dot-2670. Senior tự approve (quy trình 6 bước, Planning/Review):
 * gốc OperatorProvider.GetCurrent không có token cookie -> null ngay,
 * SIDELINED/hết hạn -> null; Next giữ grace 5 phút cho Redis chớp tắt
 * (dot-2670) nhưng còn 3 đường lách grace/hồi sinh phiên:
 * 1. Session gốc-SSO mà cookie SSO bị xóa/hết hạn phía browser:
 *    getOrAdoptSession không revalidate, sliding vô hạn — xóa cookie
 *    SSO là thoát grace/SIDELINED. Fix: thiếu/trắng cookie SSO cũng
 *    tính grace từ lần validate OK gần nhất như SSO chết; quá grace
 *    hủy + null. Trong grace giữ (không chạm Redis), direct không đổi.
 *    (Thay kỳ vọng dot-2639 "+10 phút không cookie SSO vẫn giữ": mốc
 *    đó nay quá grace nên phải fail-closed.)
 * 2. Race khi đang await validateSsoToken (tới ~5s timeout Redis):
 *    session bị destroy song song (logout/đổi người/grace của request
 *    khác) thì nhánh cùng-người (updateSessionOperator=false bị bỏ
 *    qua) và nhánh SSO-chết (graceExpired trên record đã mất = false)
 *    vẫn trả operator cũ — request đã logout vẫn qua guard, ghi được.
 *    Fix: record mất trong lúc await -> null, không hồi sinh.
 * 3. Route /api/auth/sso-adopt đi vòng grace: SSO chết/thiếu cookie
 *    mà session gốc-SSO quá grace vẫn redirect đích + refresh cookie
 *    (gọi thẳng route lặp lại là sliding vô hạn); cùng danh tính thì
 *    không update operator/mốc validate OK nên vai trò cũ + grace
 *    tính từ mốc cũ đá oan dù vừa validate OK ở route này. Fix: route
 *    dùng cùng grace như guard; cùng người thì refresh operator +
 *    mốc OK tại chỗ (giữ id), record mất trong lúc await thì mint mới
 *    từ token SSO hợp lệ đã trình. Session direct + SSO chết giữ như
 *    dot-2515.
 * Không đổi kiến trúc SSO, không store bền (X-06 residual như cũ).
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-26T02:00:00+07:00').getTime();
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

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  mocks.validateSsoToken.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dot2676 thiếu cookie SSO không lách grace', () => {
  it('session gốc-SSO không cookie SSO: trong grace giữ, quá grace hủy + null', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 4 * 60 * 1000);
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();

    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 61 * 1000);
    const dropped = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id }),
    );
    expect(dropped).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('cookie SSO toàn khoảng trắng tính như thiếu cookie', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 61 * 1000);
    const dropped = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: '   ' }),
    );
    expect(dropped).toBeNull();
    expect(getSession(id)).toBeNull();
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('session direct không cookie SSO vẫn giữ (danh tính tường minh)', async () => {
    const { id } = createSession(USER_A, 'direct');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 10 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('000000');
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id }),
    );
    expect(res?.operator.userCode).toBe('000000');
    destroySession(id);
  });
});

describe('dot2676 race destroy trong lúc await revalidate', () => {
  it('logout song song + validate cùng người -> null, không hồi sinh', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockImplementation(async () => {
      destroySession(id);
      return { ...USER_A, userName: 'Ten moi' };
    });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('logout song song + SSO chết trong grace -> null, không trả operator cũ', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockImplementation(async () => {
      destroySession(id);
      return null;
    });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res).toBeNull();
    expect(getSession(id)).toBeNull();
  });
});

describe('dot2676 route sso-adopt cùng grace/revalidate với guard', () => {
  it('SSO chết + session gốc-SSO quá grace -> hủy, về login, xóa cookie', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-chet' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('/login');
    expect(res.headers.get('set-cookie') ?? '').toContain(
      `${SESSION_COOKIE}=;`,
    );
    expect(getSession(id)).toBeNull();
  });

  it('thiếu cookie SSO + session gốc-SSO quá grace -> hủy, về login', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 61 * 1000);
    const res = await ssoAdoptGET(adoptReq({ [SESSION_COOKIE]: id }));
    expect(res.headers.get('location')).toContain('/login');
    expect(getSession(id)).toBeNull();
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('SSO chết trong grace + session gốc-SSO -> giữ, về đích (dot-2639)', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-chet' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(getSession(id)?.userCode).toBe('000000');
    destroySession(id);
  });

  it('SSO chết + session direct quá mốc grace -> giữ như dot-2515', async () => {
    const { id } = createSession(USER_A, 'direct');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 10 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('000000');
    mocks.validateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-chet' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(getSession(id)?.userCode).toBe('000000');
    destroySession(id);
  });

  it('cùng danh tính -> refresh operator + gia hạn mốc grace, giữ id', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({
      ...USER_A,
      userName: 'Ten moi',
      roleIdList: ['r2'],
    });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(getSession(id)?.userName).toBe('Ten moi');
    expect(getSession(id)?.roleIdList).toEqual(['r2']);
    // Grace tính từ lần validate OK ở route này, không phải mốc mint:
    // SSO chết ở mốc quá grace-từ-mint nhưng trong grace-từ-validate
    // vẫn qua guard.
    vi.setSystemTime(T0 + 61 * 1000 + SSO_REVALIDATE_GRACE_MS - 30 * 1000);
    mocks.validateSsoToken.mockResolvedValue(null);
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    destroySession(id);
  });

  it('cùng danh tính nhưng record mất trong lúc await -> mint mới từ token hợp lệ', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockImplementation(async () => {
      destroySession(id);
      return { ...USER_A };
    });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toBe('/to-chuc');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=`);
    expect(setCookie).not.toContain(`${SESSION_COOKIE}=${id};`);
    const newId = setCookie.match(
      new RegExp(`${SESSION_COOKIE}=([^;]+);`),
    )![1];
    expect(getSession(newId)?.userCode).toBe('000000');
    destroySession(newId);
  });
});
