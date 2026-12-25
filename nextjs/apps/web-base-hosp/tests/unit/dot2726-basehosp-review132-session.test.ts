import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  SSO_REVALIDATE_GRACE_MS,
  getOrAdoptSession,
} from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2726 (review132 slice6) — session residual sau dot-2720.
 * Senior tự approve (quy trình Planning -> Review -> Development ->
 * Testing -> Review -> Publishing; không UI/flow mới, giữ nguyên
 * kiến trúc SSO/Redis, không store bền X-06): còn 1 họ cửa sổ
 * fail-closed grace/destroy chưa đóng.
 *
 * 1. Grace bị throttle kéo dài: session gốc-SSO, validate thất bại
 *    ở mốc sát cuối grace (ssoCheckedAt mới) thì các request sau đó
 *    có cookie SSO nhưng chưa đến hạn revalidate 60s không kiểm
 *    grace nữa — operator vẫn được trả + sliding tới ~60s SAU khi
 *    grace 5 phút đã hết, lệch hợp đồng dot-2670 "quá grace kể từ
 *    lần validate OK gần nhất thì hủy". Fix: grace đã hết thì ép
 *    revalidate ngay bất kể throttle — SSO đã hồi phục thì cứu
 *    phiên (gia hạn mốc OK), vẫn chết thì hủy + null như cũ. Chỉ
 *    thêm tối đa 1 lần gọi Redis ở mốc hết grace.
 * 2. Route sso-adopt nhánh giữ phiên (keepCurrentOrLogin): current
 *    chụp trước await validate; record bị destroy song song trong
 *    lúc await (logout/đổi người) và validate ra null/throw thì
 *    grace-check trên record đã mất trả false nên route vẫn 302 về
 *    đích như phiên còn sống, không xóa cookie chết. Fix: giữ
 *    phiên chỉ khi record còn sống tại thời điểm trả response;
 *    đã mất -> về login + xóa cookie như nhánh quá grace. Nhánh
 *    validate OK (cùng/khác người, mint từ token đã trình
 *    dot-2676) giữ nguyên.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-26T05:00:00+07:00').getTime();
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
  vi.restoreAllMocks();
});

describe('dot2726 grace hết hạn không bị throttle revalidate kéo dài', () => {
  it('validate chết sát cuối grace -> request quá grace ép revalidate, vẫn chết thì hủy + null', async () => {
    const { id } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue(null);
    // +299s: đến hạn revalidate, SSO chết nhưng grace (300s) chưa
    // hết -> giữ, ssoCheckedAt = +299s.
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS - 1000);
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).toHaveBeenCalledTimes(1);
    // +301s: grace đã hết nhưng throttle 60s chưa due (mới 2s từ
    // lần check) — không được trả operator tiếp mà không validate.
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 1000);
    const dropped = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(mocks.validateSsoToken).toHaveBeenCalledTimes(2);
    expect(dropped).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('grace hết nhưng SSO đã hồi phục -> ép revalidate cứu phiên, gia hạn mốc OK', async () => {
    const { id } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue(null);
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS - 1000);
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const rescued = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(mocks.validateSsoToken).toHaveBeenCalledTimes(2);
    expect(rescued?.operator.userCode).toBe('000000');
    expect(getSession(id)?.userCode).toBe('000000');
    destroySession(id);
  });

  it('trong grace + chưa due vẫn throttle như cũ, không gọi Redis thừa', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 30 * 1000);
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    destroySession(id);
  });
});

describe('dot2726 sso-adopt giữ phiên chỉ khi record còn sống sau await', () => {
  it('logout song song + validate null -> về login + xóa cookie, không về đích', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockImplementation(async () => {
      destroySession(id);
      return null;
    });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('/login');
    expect(res.headers.get('set-cookie') ?? '').toContain(
      `${SESSION_COOKIE}=;`,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(getSession(id)).toBeNull();
  });

  it('logout song song + validate throw -> về login + xóa cookie', async () => {
    const { id } = createSession(USER_A, 'direct');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.validateSsoToken.mockImplementation(async () => {
      destroySession(id);
      throw new Error('Redis loi');
    });
    const res = await ssoAdoptGET(
      adoptReq({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.headers.get('location')).toContain('/login');
    expect(res.headers.get('set-cookie') ?? '').toContain(
      `${SESSION_COOKIE}=;`,
    );
    expect(getSession(id)).toBeNull();
  });

  it('SSO chết trong grace + record còn sống -> giữ, về đích như cũ', async () => {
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
});
