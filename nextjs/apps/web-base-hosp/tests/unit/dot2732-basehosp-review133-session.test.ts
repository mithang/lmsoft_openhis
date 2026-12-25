import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { getOrAdoptSession } from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { GET as returnSsoHomeGET } from '@/app/api/auth/return-sso-home/route';

/**
 * dot-2732 (review133 slice6) — session/BFF residual sau dot-2726.
 * Senior tự approve (Planning -> Review -> Development -> Testing ->
 * Review -> Publishing; không UI/flow mới, giữ kiến trúc SSO/Redis,
 * không store bền X-06): nhánh adopt của getOrAdoptSession (record
 * BFF đã chết/thiếu + cookie SSO hợp lệ -> await validate rồi mint)
 * là đường mint-sau-await duy nhất chưa có cổng consume/tombstone
 * như dot-2676/2720 (nhánh revalidate cùng/khác người/SSO chết đã
 * fail-closed khi record bị destroy trong lúc await).
 *
 * Defect: API request đang bay (cookie BFF cũ đã hết hạn record,
 * đang await validate SSO) mà người dùng logout / return-sso-home /
 * login rotation ở request song song thì adopt vẫn mint session mới
 * và Set-Cookie ghi đè cookie xóa của logout — phiên hồi sinh sau
 * khi đã đăng xuất tường minh, không cần điều hướng/login lại.
 * Fix: destroy tường minh (logout, return-sso-home, login rotation
 * sau CheckPwd thành công) ghi tombstone ngắn hạn cho id đã trình;
 * nhánh adopt trình đúng id đó thì fail-closed null (kiểm cả trước
 * validate lẫn sau await). Điều hướng tươi sau logout (cookie đã
 * xóa, không trình id) vẫn adopt từ SSO như thiết kế; record hết
 * hạn idle/restart (không tombstone) vẫn adopt như dot-2416; hủy
 * vì grace dot-2670 không tombstone để SSO hồi phục còn adopt lại.
 */
const mocks = vi.hoisted(() => ({
  validateSsoToken: vi.fn(),
  checkPwd: vi.fn(),
}));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

vi.mock('@/lib/baseapi', () => ({ checkPwd: mocks.checkPwd }));

const T0 = new Date('2026-12-26T05:35:00+07:00').getTime();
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

describe('dot2732 adopt không hồi sinh phiên đã destroy tường minh', () => {
  it('logout song song trong lúc await validate -> adopt null, không mint', async () => {
    // Record cũ đã chết (idle hết hạn) nhưng cookie vẫn được trình;
    // logout song song destroy đúng id đó trong lúc validate.
    const oldId = '11111111-1111-4111-8111-111111111111';
    mocks.validateSsoToken.mockImplementation(async () => {
      await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
      return { ...USER_A };
    });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res).toBeNull();
  });

  it('id đã logout trước đó -> adopt null ngay, không chạm Redis', async () => {
    const oldId = '22222222-2222-4222-8222-222222222222';
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res).toBeNull();
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
  });

  it('login rotation hủy id cũ -> adopt trình id cũ bị chặn', async () => {
    const { id: oldId } = createSession(USER_A, 'sso');
    mocks.checkPwd.mockResolvedValue({
      id: 'u-a',
      account: '000000',
      topOrganizeId: 'org-1',
    });
    const loginReq = {
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE ? { value: oldId } : undefined,
      },
      json: async () => ({ username: '000000', password: 'x' }),
    } as never;
    const loginRes = await loginPOST(loginReq);
    expect(loginRes.status).toBe(200);
    expect(getSession(oldId)).toBeNull();
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res).toBeNull();
  });

  it('return-sso-home tombstone trước await validate: adopt song song bị chặn', async () => {
    const oldId = '33333333-3333-4333-8333-333333333333';
    let launched = false;
    let adoptPromise: Promise<unknown> | undefined;
    mocks.validateSsoToken.mockImplementation(async () => {
      if (!launched) {
        launched = true;
        // Adopt song song khởi động đúng lúc return-sso-home đang
        // await validate lấy userCode — id đã trình phải bị chặn.
        adoptPromise = getOrAdoptSession(
          reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
        );
      }
      return { ...USER_A };
    });
    const res = await returnSsoHomeGET(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res.status).toBe(302);
    await expect(adoptPromise).resolves.toBeNull();
  });

  it('guard: không trình cookie BFF (điều hướng tươi) vẫn adopt từ SSO', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res?.operator.userCode).toBe('000000');
    expect(res?.adoptedCookieHeader).toContain(`${SESSION_COOKIE}=`);
  });

  it('guard: record hết hạn idle không tombstone vẫn adopt như dot-2416', async () => {
    const deadId = '44444444-4444-4444-8444-444444444444';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: deadId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res?.operator.userCode).toBe('000000');
    expect(res?.adoptedCookieHeader).toContain(`${SESSION_COOKIE}=`);
  });

  it('guard: tombstone hết hạn ngắn thì adopt lại được, không kẹt vĩnh viễn', async () => {
    const oldId = '55555555-5555-4555-8555-555555555555';
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: oldId }));
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: oldId, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res?.operator.userCode).toBe('000000');
  });

  it('guard: destroy thường (grace/replace) không tombstone, adopt lại được', async () => {
    const { id } = createSession(USER_A, 'sso');
    destroySession(id);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(res?.operator.userCode).toBe('000000');
  });
});
