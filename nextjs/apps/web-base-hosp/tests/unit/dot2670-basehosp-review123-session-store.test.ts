import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SSO_COOKIE } from '@/lib/cookies';
import {
  SSO_REVALIDATE_GRACE_MS,
  applySessionCookie,
  getOrAdoptSession,
} from '@/lib/session-adopt';
import {
  SESSION_COOKIE,
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  updateSessionOperator,
  withSessionRefresh,
} from '@/lib/session';

/**
 * dot-2670 (review123 slice5, X-04/X-06/X-09 phần code): audit session
 * store. Redis-backed đầy đủ cần async hoá getSession + mọi caller
 * (gồm base-bff) = đổi kiến trúc, ngoài slice disjoint này — residual
 * ghi report. Hardening trong lib:
 * 1. Operator lưu/trả là bản clone: caller mutate object nhận được
 *    (isRoot/roleIdList) không leo thang danh tính trong store, mutate
 *    object đã truyền vào create/update cũng không đổi record.
 * 2. sessionCookieHeader fail-closed với id không phải token
 *    cookie-safe (chống cookie/header injection qua id chứa
 *    ';'/CRLF) -> header xóa cookie, không echo id lạ.
 * 3. withSessionRefresh/applySessionCookie append Set-Cookie, không
 *    ghi đè Set-Cookie route đã đặt trước đó.
 * 4. Session gốc-SSO: validate SSO chết/SIDELINED/lỗi (null hoặc throw)
 *    chỉ được giữ trong grace hữu hạn kể từ lần validate OK gần nhất;
 *    quá grace -> hủy session BFF + null (fail-closed như GetCurrent
 *    gốc đọc Redis mỗi request), không sliding vô hạn khi SSO đã bị đá.
 *    Trong grace vẫn giữ + throttle như dot-2639 (Redis chớp tắt).
 * 5. validateSsoToken throw (vd thiếu REDIS_URL) không nổ 500 qua
 *    guard: adopt branch -> null, revalidate branch -> đường grace.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-26T01:30:00+07:00').getTime();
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
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dot2670 session store — clone chống mutate danh tính', () => {
  it('mutate operator trả từ getSession không đổi record trong store', () => {
    const { id } = createSession({ ...USER_A, roleIdList: ['r1'] });
    const leaked = getSession(id)!;
    leaked.isRoot = true;
    leaked.roleIdList!.push('r-admin');
    leaked.userCode = 'hacked';
    const again = getSession(id)!;
    expect(again.isRoot).toBe(false);
    expect(again.roleIdList).toEqual(['r1']);
    expect(again.userCode).toBe('000000');
    destroySession(id);
  });

  it('mutate object truyền vào create/update không đổi record', () => {
    const input = { ...USER_A, roleIdList: ['r1'] };
    const { id } = createSession(input);
    input.isRoot = true;
    input.roleIdList.push('r-admin');
    expect(getSession(id)?.isRoot).toBe(false);
    expect(getSession(id)?.roleIdList).toEqual(['r1']);
    const next = { ...USER_A, userName: 'Ten moi', roleIdList: ['r2'] };
    expect(updateSessionOperator(id, next)).toBe(true);
    next.roleIdList.push('r-admin');
    expect(getSession(id)?.roleIdList).toEqual(['r2']);
    destroySession(id);
  });
});

describe('dot2670 sessionCookieHeader — fail-closed id lạ', () => {
  it('id chứa ;/CRLF/khoảng trắng/= -> header xóa, không echo id', () => {
    for (const bad of ['x; Domain=evil', 'x\r\nSet-Cookie: y=1', 'a b', 'a=b', '']) {
      const header = sessionCookieHeader(bad, T0 + 30 * 60 * 1000);
      expect(header).toBe(clearSessionCookieHeader());
      expect(header).not.toContain('evil');
      expect(header).not.toContain('\r');
    }
  });

  it('id UUID thật từ createSession vẫn ra header bình thường', () => {
    const { id, expiresAt } = createSession(USER_A);
    const header = sessionCookieHeader(id, expiresAt);
    expect(header).toContain(`${SESSION_COOKIE}=${id};`);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Max-Age=1800');
    destroySession(id);
  });
});

describe('dot2670 Set-Cookie append, không ghi đè cookie khác', () => {
  it('withSessionRefresh giữ Set-Cookie có sẵn của route', () => {
    const { id } = createSession(USER_A);
    vi.setSystemTime(T0 + 61 * 1000);
    const res = { headers: new Headers({ 'Set-Cookie': 'other=1; Path=/' }) };
    withSessionRefresh(reqWithCookies({ [SESSION_COOKIE]: id }), res);
    const cookies = res.headers.getSetCookie();
    expect(cookies.some((c) => c.startsWith('other=1'))).toBe(true);
    expect(cookies.some((c) => c.startsWith(`${SESSION_COOKIE}=${id}`))).toBe(true);
    destroySession(id);
  });

  it('applySessionCookie nhánh adopt giữ Set-Cookie có sẵn', () => {
    const res = { headers: new Headers({ 'Set-Cookie': 'other=1; Path=/' }) };
    applySessionCookie(reqWithCookies({}), {
      operator: USER_A,
      adoptedCookieHeader: `${SESSION_COOKIE}=abc; HttpOnly; Path=/; Max-Age=1800`,
    }, res);
    const cookies = res.headers.getSetCookie();
    expect(cookies.some((c) => c.startsWith('other=1'))).toBe(true);
    expect(cookies.some((c) => c.startsWith(`${SESSION_COOKIE}=abc`))).toBe(true);
  });
});

describe('dot2670 revalidate SSO — grace hữu hạn rồi fail-closed', () => {
  it('SSO chết trong grace -> giữ session (dot-2639), quá grace -> hủy + null', async () => {
    const { id } = createSession(USER_A, 'sso');
    mocks.validateSsoToken.mockResolvedValue(null);
    // +61s: đến hạn revalidate, SSO chết nhưng còn trong grace.
    vi.setSystemTime(T0 + 61 * 1000);
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    // Quá grace kể từ lần OK gần nhất (mint ở T0): fail-closed.
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 61 * 1000);
    const dropped = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(dropped).toBeNull();
    expect(getSession(id)).toBeNull();
  });

  it('validate OK gia hạn mốc grace: SSO chết sau đó vẫn còn grace mới', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({ ...USER_A });
    const ok = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(ok?.operator.userCode).toBe('000000');
    // Chết ở mốc mà grace tính từ mint đã hết nhưng từ lần OK chưa hết.
    vi.setSystemTime(T0 + 61 * 1000 + SSO_REVALIDATE_GRACE_MS - 30 * 1000);
    mocks.validateSsoToken.mockResolvedValue(null);
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    destroySession(id);
  });

  it('validate throw ở revalidate -> không nổ, đi đường grace; adopt -> null', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockRejectedValue(new Error('Thieu REDIS_URL'));
    const kept = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );
    expect(kept?.operator.userCode).toBe('000000');
    destroySession(id);
    const adopted = await getOrAdoptSession(
      reqWithCookies({ [SSO_COOKIE]: 'tok-a' }),
    );
    expect(adopted).toBeNull();
  });

  it('session direct không bị grace SSO đá (không revalidate)', async () => {
    const { id } = createSession(USER_A, 'direct');
    vi.setSystemTime(T0 + SSO_REVALIDATE_GRACE_MS + 10 * 60 * 1000);
    // getSession sliding: chạm để gia hạn trước khi hết 30 phút idle.
    expect(getSession(id)?.userCode).toBe('000000');
    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-khac' }),
    );
    expect(res?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    destroySession(id);
  });
});
