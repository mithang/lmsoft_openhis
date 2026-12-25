import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, getSession } from '@/lib/session';
import { resolveSsoHomeUrl } from '@/lib/login-target';
import { resolveWebClientIp } from '@/lib/client-ip';
import { GET as clientIpGET } from '@/app/api/auth/client-ip/route';
import { GET as returnSsoHomeGET } from '@/app/api/auth/return-sso-home/route';
import { GET as ssoAdoptGET } from '@/app/api/auth/sso-adopt/route';

/**
 * dot-2515 review72 slice3 — Login A093/A095/A096/A097.
 * Đối chiếu LoginController gốc (HOSP.Web) + LoginBaseController:
 * - A093 GetWebClientIp: [HandlerLogin] (bỏ qua auth), X-Forwarded-For
 *   trước, RemoteIpAddress sau, không có -> "". Next chưa có equivalent;
 *   bản port fail-closed: chỉ hop đầu XFF / x-real-ip khi là IP hợp lệ,
 *   không echo chuỗi rác/control như gốc trả nguyên header.
 * - A095 OprBeforeSave: override HOSP rỗng, base virtual rỗng, chỉ gọi ở
 *   CheckLogin trước AddCurrent — login trực tiếp Next không enrich là
 *   đúng gốc (không code, xem report).
 * - A096 ReturnSSOHome: RemoveCurrent + xóa cookie LoginFlag/LoginFromFlag
 *   + Redirect(SSOHomeHost) / thiếu cấu hình -> Login/Index. Next chưa có
 *   route; LogoutButton/OutLogin là hành vi khác, không thay thế.
 * - A097 UALogin: đã có phiên trùng token -> đích; token khác -> validate
 *   Redis rồi AddCurrent THAY danh tính. Next sso-adopt trước đây có
 *   session BFF là về đích luôn, không đối chiếu cookie SSO — đổi người ở
 *   SSO mà portal vẫn giữ danh tính cũ vô hạn theo sliding.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));
vi.mock('@/lib/sso-adopt', async () => {
  const actual = await vi.importActual<typeof import('@/lib/sso-adopt')>('@/lib/sso-adopt');
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

function reqWith(cookies: Record<string, string>, headers: Record<string, string> = {}, url = 'http://127.0.0.1:3533/api/auth/sso-adopt?next=%2Fto-chuc') {
  return {
    cookies: { get: (name: string) => (cookies[name] ? { value: cookies[name] } : undefined) },
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    nextUrl: new URL(url),
    url,
  } as never;
}

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.SSO_URL;
});

describe('dot2515 A093 resolveWebClientIp — XFF hop đầu, typed IP, không echo rác', () => {
  const h = (map: Record<string, string>) => ({ get: (n: string) => map[n.toLowerCase()] ?? null });
  it('XFF chain -> hop đầu; IPv6 giữ nguyên', () => {
    expect(resolveWebClientIp(h({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe('203.0.113.7');
    expect(resolveWebClientIp(h({ 'x-forwarded-for': '2001:db8::1' }))).toBe('2001:db8::1');
  });
  it('XFF rác/control -> không echo, rơi x-real-ip hợp lệ, không có -> ""', () => {
    expect(resolveWebClientIp(h({ 'x-forwarded-for': 'not-an-ip', 'x-real-ip': '198.51.100.2' }))).toBe('198.51.100.2');
    expect(resolveWebClientIp(h({ 'x-forwarded-for': '1.2.3.4\r\nX-Evil: 1' }))).toBe('');
    expect(resolveWebClientIp(h({ 'x-forwarded-for': '999.1.1.1' }))).toBe('');
    expect(resolveWebClientIp(h({}))).toBe('');
  });
  it('route client-ip: text/plain + no-store, anonymous như [HandlerLogin] gốc', async () => {
    const res = clientIpGET(reqWith({}, { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('203.0.113.9');
    expect(res.headers.get('cache-control')).toContain('no-store');
  });
});

describe('dot2515 A096 resolveSsoHomeUrl + return-sso-home', () => {
  it('SSOHomeHost hợp lệ -> origin+prefix+"/"; sai/thiếu/userinfo -> null', () => {
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208')).toBe('http://127.0.0.1:5208/');
    expect(resolveSsoHomeUrl('https://sso.example.vn:8443/sso/?x=1')).toBe('https://sso.example.vn:8443/sso/');
    for (const bad of [undefined, null, '', 'javascript:alert(1)', 'https://user:pass@evil.example', '//evil.example']) {
      expect(resolveSsoHomeUrl(bad), String(bad)).toBeNull();
    }
  });
  it('có session: hủy session BFF, xóa LoginFlag/LoginFromFlag, 302 SSO home', async () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208';
    const s = createSession({ userId: 'u1', userCode: '000000' });
    const res = await returnSsoHomeGET(reqWith({ [SESSION_COOKIE]: s.id }));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://127.0.0.1:5208/');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    expect(setCookie).toContain('newtouch.base.web_LoginFromFlag=;');
    expect(setCookie).toContain('newtouch.base.web_000000_LoginFlag=;');
    expect(getSession(s.id)).toBeNull();
  });
  it('thiếu/sai SSO_URL -> 302 /login như gốc thiếu SSOHomeHost; không session vẫn xóa flag', async () => {
    const res = await returnSsoHomeGET(reqWith({}));
    expect(res.headers.get('location')).toBe('/login');
    expect(res.headers.get('set-cookie') ?? '').toContain('newtouch.base.web_LoginFromFlag=;');
    process.env.SSO_URL = 'javascript:alert(1)';
    const res2 = await returnSsoHomeGET(reqWith({}));
    expect(res2.headers.get('location')).toBe('/login');
  });
});

describe('dot2515 A097 sso-adopt — đối chiếu danh tính như UALogin gốc', () => {
  it('session BFF người A + cookie SSO người B hợp lệ -> thay danh tính, hủy session cũ', async () => {
    const old = createSession({ userId: 'u-a', userCode: '000000' });
    mocks.validateSsoToken.mockReset().mockResolvedValue({ userId: 'u-b', userCode: '111111' });
    const res = await ssoAdoptGET(reqWith({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: 'tok-b' }));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/to-chuc');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=`);
    expect(setCookie).not.toContain(`${SESSION_COOKIE}=${old.id};`);
    expect(getSession(old.id)).toBeNull();
  });
  it('cùng danh tính -> giữ session cũ, không mint mới', async () => {
    const old = createSession({ userId: 'u-a', userCode: '000000' });
    mocks.validateSsoToken.mockReset().mockResolvedValue({ userId: 'u-a', userCode: '000000' });
    const res = await ssoAdoptGET(reqWith({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: 'tok-a' }));
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(getSession(old.id)?.userCode).toBe('000000');
  });
  it('cookie SSO hết hạn/bị đá -> giữ session BFF trực tiếp, không đá người dùng', async () => {
    const old = createSession({ userId: 'u-a', userCode: '000000' });
    mocks.validateSsoToken.mockReset().mockResolvedValue(null);
    const res = await ssoAdoptGET(reqWith({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: 'tok-dead' }));
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(getSession(old.id)?.userCode).toBe('000000');
  });
  it('không session BFF + SSO hợp lệ -> mint như cũ (regression)', async () => {
    mocks.validateSsoToken.mockReset().mockResolvedValue({ userId: 'u-b', userCode: '111111' });
    const res = await ssoAdoptGET(reqWith({ [SSO_COOKIE]: 'tok-b' }));
    expect(res.headers.get('location')).toBe('/to-chuc');
    expect(res.headers.get('set-cookie') ?? '').toContain(`${SESSION_COOKIE}=`);
  });
});

describe('dot2515 A097 validateSsoToken/normalizeOperator — guard còn thiếu', () => {
  it('expire treo -> adopt vẫn trả operator sau timeout, không treo vô hạn', async () => {
    const actual = await vi.importActual<typeof import('@/lib/sso-adopt')>('@/lib/sso-adopt');
    vi.useFakeTimers();
    try {
      const p = actual.validateSsoToken('tok', {
        get: vi.fn().mockResolvedValue(JSON.stringify({ UserId: 'u1', UserCode: '000000' })),
        expire: vi.fn().mockReturnValue(new Promise(() => {})),
      });
      await vi.advanceTimersByTimeAsync(6000);
      await expect(p).resolves.toMatchObject({ userCode: '000000' });
    } finally {
      vi.useRealTimers();
    }
  });
  it('LoginTime (DateTime? field 22/22 OperatorModel) sai kiểu -> reject cả operator', async () => {
    const actual = await vi.importActual<typeof import('@/lib/sso-adopt')>('@/lib/sso-adopt');
    expect(actual.normalizeOperator({ UserCode: '000000', LoginTime: 12345 })).toBeNull();
    expect(actual.normalizeOperator({ UserCode: '000000', LoginTime: { t: 1 } })).toBeNull();
    const op = actual.normalizeOperator({ UserCode: '000000', LoginTime: '2026-12-13T04:36:00' }) as unknown as Record<string, unknown> | null;
    expect(op?.loginTime).toBe('2026-12-13T04:36:00');
  });
});
