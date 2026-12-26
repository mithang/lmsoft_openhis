import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';

/**
 * dot-2756 (review137 slice6) — session/BFF residual sau lineage
 * tombstone dot-2750. Senior tự approve (Planning -> Review ->
 * Development -> Testing -> Review -> Publishing; không UI/flow
 * mới, giữ kiến trúc SSO/Redis, không store bền X-06):
 * dot-2750 destroy tường minh id TỔ TIÊN hủy mọi hậu duệ, nhưng
 * adopt song song trình cùng id chết O mint hai phiên ANH-EM
 * N1/N2 (cùng ancestors [O], không phiên nào là tổ tiên của
 * phiên kia — nhánh adopt-from-dead không có cổng consume như
 * rotation destroySessionIfAlive). Browser nhận N1 trước, logout
 * trình N1 chỉ destroy + tombstone N1; response N2 đang bay tới
 * sau, applySessionCookie kiểm tombstone N2 không thấy nên gắn
 * Set-Cookie N2 ghi đè cookie xóa — phiên hồi sinh sau đăng
 * xuất tường minh. Cùng lỗ khi rotation/login trình một anh-em
 * trong lúc anh-em adopt còn đang bay gắn đè cookie người mới.
 * Fix ở session.ts: destroy tường minh (tombstone) một phiên
 * còn record hủy + tombstone cả họ — hậu duệ của nó và mọi
 * phiên chia sẻ tổ tiên UUID với nó (anh-em/họ hàng); phiên
 * mint thay thế tạo SAU destroy ở mọi caller rotation/login/
 * sso-adopt nên không tự hủy. Mở rộng họ chỉ qua tổ tiên dạng
 * UUID (id thật createSession mint): id rác ngắn trình kèm
 * (vd "x") có thể trùng giữa các cookie jar không liên quan,
 * logout một phiên không đá phiên lạ cùng id rác. Destroy
 * thường/grace không tombstone không chạm họ (SSO hồi phục
 * adopt lại như dot-2670/2744/2750).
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

const T0 = new Date('2026-12-26T09:17:00+07:00').getTime();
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

describe('dot2756 destroy tường minh một anh-em hủy phiên anh-em đang bay', () => {
  it('adopt song song O->N1/N2 + logout trình N1 -> không gắn cookie N2', async () => {
    const oldId = '11111111-1111-4111-8111-111111111111';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const second = await adoptFrom(oldId);
    expect(second.id).not.toBe(first.id);
    // Browser đã nhận N1 nên logout trình N1, không còn trình O.
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    const res = applySessionCookie(second.req, second.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(second.id)).toBeNull();
  });

  it('rotation guard A->B + anh-em adopt Ns đang bay -> không gắn đè cookie B', async () => {
    const oldId = '22222222-2222-4222-8222-222222222222';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const current = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_B });
    const rotated = await getOrAdoptSession(
      reqWithCookies({
        [SESSION_COOKIE]: current.id,
        [SSO_COOKIE]: 'tok-b',
      }),
    );
    if (!rotated) throw new Error('rotation phải thành công');
    expect(rotated.operator.userId).toBe('u-b');
    const res = applySessionCookie(sibling.req, sibling.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(sibling.id)).toBeNull();
    // Phiên B mint sau destroy không tự hủy theo họ.
    expect(getSession(adoptedId(rotated.adoptedCookieHeader))?.userId).toBe(
      'u-b',
    );
  });

  it('login trình N1 + anh-em adopt N2 đang bay -> không gắn đè cookie direct', async () => {
    const oldId = '33333333-3333-4333-8333-333333333333';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    mocks.checkPwd.mockResolvedValue({
      id: 'u-a',
      account: '000000',
      topOrganizeId: 'org-1',
    });
    const loginRes = await loginPOST(loginReq(first.id));
    expect(loginRes.status).toBe(200);
    const directId = adoptedId(loginRes.headers.get('set-cookie'));
    const res = applySessionCookie(sibling.req, sibling.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(getSession(sibling.id)).toBeNull();
    expect(getSession(directId)?.userId).toBe('u-a');
  });

  it('guard: logout phiên họ khác (tổ tiên UUID khác) không đá phiên adopt', async () => {
    const oldId = '44444444-4444-4444-8444-444444444444';
    const otherOldId = '55555555-5555-4555-8555-555555555555';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const mine = await adoptFrom(oldId);
    const other = await adoptFrom(otherOldId);
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: other.id }));
    const res = applySessionCookie(mine.req, mine.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      mine.resolution.adoptedCookieHeader,
    );
    expect(getSession(mine.id)?.userId).toBe('u-a');
  });

  it('guard: cùng id rác ngắn không phải UUID thì logout không đá phiên lạ', async () => {
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom('x');
    const second = await adoptFrom('x');
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: first.id }));
    const res = applySessionCookie(second.req, second.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      second.resolution.adoptedCookieHeader,
    );
    expect(getSession(second.id)?.userId).toBe('u-a');
  });

  it('guard: destroy thường/grace một anh-em không tombstone, không chạm họ', async () => {
    const oldId = '66666666-6666-4666-8666-666666666666';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const first = await adoptFrom(oldId);
    const sibling = await adoptFrom(oldId);
    destroySession(first.id);
    const res = applySessionCookie(sibling.req, sibling.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      sibling.resolution.adoptedCookieHeader,
    );
    expect(getSession(sibling.id)?.userId).toBe('u-a');
  });

  it('guard: phiên không lineage logout không đá phiên adopt', async () => {
    const oldId = '77777777-7777-4777-8777-777777777777';
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const mine = await adoptFrom(oldId);
    const { id: standaloneId } = createSession(USER_B, 'direct');
    await logoutPOST(reqWithCookies({ [SESSION_COOKIE]: standaloneId }));
    const res = applySessionCookie(mine.req, mine.resolution, {
      headers: new Headers(),
    });
    expect(res.headers.get('set-cookie')).toBe(
      mine.resolution.adoptedCookieHeader,
    );
    expect(getSession(mine.id)?.userId).toBe('u-a');
  });
});
