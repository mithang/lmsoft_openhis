import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  applySessionCookie,
  getOrAdoptSession,
} from '@/lib/session-adopt';
import {
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  withSessionRefresh,
} from '@/lib/session';

/**
 * dot-2720 (review131 slice6) — session/BFF residual sau dot-2714
 * (return-url /api/auth/* đã đóng). Senior tự approve (quy trình
 * Planning -> Review -> Development -> Testing -> Review ->
 * Publishing; không UI/flow mới, giữ nguyên kiến trúc SSO/Redis,
 * không store bền X-06): còn 2 defect thật trong lib session/auth.
 *
 * 1. Race đổi danh tính (nhánh còn sót của dot-2676): session
 *    gốc-SSO đến hạn revalidate, trong lúc await validateSsoToken
 *    session bị destroy song song (logout/đổi người/grace request
 *    khác) và SSO validate ra NGƯỜI KHÁC hợp lệ. Nhánh cùng-người
 *    (updateSessionOperator=false) và SSO-chết
 *    (markSessionSsoChecked=false) đã fail-closed null ở dot-2676,
 *    nhưng nhánh khác-người gọi destroySession (no-op trên record
 *    đã mất) rồi mint session mới + Set-Cookie: request đã logout
 *    vẫn qua guard với danh tính mới, cookie mint ghi đè cookie
 *    xóa của logout. Fix: chỉ mint khi consume được record cũ còn
 *    sống (destroy-if-alive đồng bộ, không await chen giữa kiểm
 *    tra và mint); record đã mất -> null như 2 nhánh kia. Đổi
 *    người bình thường (record còn sống) vẫn hủy cũ mint mới.
 *    Route sso-adopt tường minh giữ nguyên hành vi dot-2676 (mint
 *    từ token đã trình) — ngoài phạm vi, không chạm route.
 *
 * 2. No-store khi gắn Set-Cookie phiên ngoài /api/auth/*: các vòng
 *    dot-2684/2691/2707 đã no-store mọi response auth/middleware
 *    mang Set-Cookie, nhưng applySessionCookie/withSessionRefresh
 *    gắn Set-Cookie adopt/refresh vào response BFF thường (base
 *    dispatch + route guard lớp 2) mà không đặt Cache-Control:
 *    response mang id phiên có thể bị cache trung gian giữ lại/
 *    phát lại kèm dữ liệu đã xác thực. Fix tối thiểu đúng tiền lệ
 *    trên: chỉ khi thật sự append Set-Cookie phiên mới ép
 *    Cache-Control: no-store (ghi đè public/max-age nếu route lỡ
 *    đặt); refresh bị throttle (không Set-Cookie) giữ nguyên
 *    response như cũ, không đổi chính sách cache toàn BFF.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-26T04:00:00+07:00').getTime();
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
  isRoot: false,
  roleIdList: ['r1'],
};
const USER_B = {
  ...USER_A,
  userId: 'u-b',
  userCode: '000001',
  userName: 'Nguoi B',
};

function reqWithCookies(cookies: Record<string, string>) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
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

describe('dot2720 race destroy trong lúc await revalidate — nhánh khác người', () => {
  it('logout song song + SSO là người khác hợp lệ -> null, không mint hồi sinh', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockImplementation(async () => {
      destroySession(id);
      return { ...USER_B };
    });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-b' }),
    );
    expect(res).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('đổi người bình thường (record còn sống) vẫn hủy cũ mint mới', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-b' }),
    );
    expect(res?.operator.userCode).toBe('000001');
    expect(res?.adoptedCookieHeader).toContain(`${SESSION_COOKIE}=`);
    expect(res?.adoptedCookieHeader).not.toContain(`${SESSION_COOKIE}=${id};`);
    expect(getSession(id)).toBeNull();
    const newId = res!.adoptedCookieHeader!.match(
      new RegExp(`${SESSION_COOKIE}=([^;]+);`),
    )![1];
    expect(getSession(newId)?.userCode).toBe('000001');
    destroySession(newId);
  });
});

describe('dot2720 Set-Cookie phiên qua apply/withSessionRefresh phải no-store', () => {
  it('applySessionCookie nhánh adopt: ép no-store, giữ Set-Cookie có sẵn', () => {
    const { id, expiresAt } = createSession(USER_A, 'sso');
    const res = new Response('{}', {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=3600',
        'Set-Cookie': 'flag=1; Path=/',
      },
    });
    applySessionCookie(
      reqWithCookies({}),
      {
        operator: USER_A,
        adoptedCookieHeader: sessionCookieHeader(id, expiresAt),
      },
      res,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('flag=1');
    expect(setCookie).toContain(`${SESSION_COOKIE}=${id};`);
    destroySession(id);
  });

  it('withSessionRefresh đến hạn: Set-Cookie refresh kèm no-store', () => {
    const { id } = createSession(USER_A, 'direct');
    vi.setSystemTime(T0 + 61 * 1000);
    const res = withSessionRefresh(
      reqWithCookies({ [SESSION_COOKIE]: id }),
      new Response('{}', {
        status: 200,
        headers: { 'Cache-Control': 'public, max-age=3600' },
      }),
    );
    expect(res.headers.get('set-cookie') ?? '').toContain(
      `${SESSION_COOKIE}=${id};`,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    destroySession(id);
  });

  it('refresh bị throttle (không Set-Cookie) giữ nguyên Cache-Control', () => {
    const { id } = createSession(USER_A, 'direct');
    const res = withSessionRefresh(
      reqWithCookies({ [SESSION_COOKIE]: id }),
      new Response('{}', {
        status: 200,
        headers: { 'Cache-Control': 'private, max-age=0' },
      }),
    );
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(res.headers.get('cache-control')).toBe('private, max-age=0');
    destroySession(id);
  });
});
