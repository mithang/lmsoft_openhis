import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
  withSessionRefresh,
  SESSION_ABSOLUTE_CAP_MS,
  SESSION_COOKIE,
  SESSION_COOKIE_REFRESH_INTERVAL_MS,
} from '@/lib/session';

/**
 * Vòng 3 S1 (session): residual vòng 2 — server trượt expiresAt 30
 * phút theo hoạt động nhưng cookie trình duyệt giữ Max-Age cố định
 * từ lúc mint và không đường nào phát lại, nên trình duyệt xóa
 * cookie đúng phút 30 dù đang thao tác (phiên đăng nhập trực tiếp
 * bị đá cứng; nhánh đã-có-phiên của sso-adopt cũng không gia hạn).
 * Mẫu web-base-web dot-3395 / web-base-hosp dot-2390:
 * refreshSessionCookieHeader + withSessionRefresh cấp lại cookie khi
 * phiên còn sống và qua throttle một phút, Max-Age đồng bộ mốc
 * trượt phía server, kẹp trần tuyệt đối 12 giờ từ lúc mint (vòng
 * 2), không hồi sinh phiên chết/giả, production thiếu secret mạnh
 * (>=32) vẫn fail-closed như vòng 1.
 */
const STRONG_SECRET = 'mrqc-r3-s1-secret-du-manh-0123456789abcdef';
const OPERATOR = { userId: 'u-r3s1', userCode: '000000', topOrganizeId: 'org' };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// Mỗi test một mốc nền cách nhau một ngày để trạng thái module
// (store, mốc prune) của test trước không ảnh hưởng test sau.
const base = (day: number) => Date.UTC(2027, 1, 1 + day, 0, 0, 0);

function cookieValue(header: string): string {
  return header.split(';')[0].split('=').slice(1).join('=');
}

function maxAge(header: string): number {
  return Number(header.match(/Max-Age=(\d+)/)?.[1]);
}

describe('mrqc-r3-s1 cookie phiên trượt đồng bộ server', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function setup(day: number): number {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const t0 = base(day);
    vi.setSystemTime(t0);
    return t0;
  }

  it('hằng số throttle phát lại cookie là một phút, trần vẫn 12 giờ', () => {
    expect(SESSION_COOKIE_REFRESH_INTERVAL_MS).toBe(MINUTE);
    expect(SESSION_ABSOLUTE_CAP_MS).toBe(12 * HOUR);
  });

  it('qua throttle: cấp lại cookie Max-Age 1800 đồng bộ mốc trượt, cùng giá trị phiên', () => {
    const t0 = setup(1);
    const s = createSession(OPERATOR);
    const minted = sessionCookieHeader(s.id, s.expiresAt);
    // Chưa qua throttle từ lúc mint: cookie còn mới, không phát lại.
    vi.setSystemTime(t0 + 30_000);
    expect(refreshSessionCookieHeader(cookieValue(minted))).toBeNull();
    // Hoạt động ở phút 29 (adopt/refresh hợp lệ): gia hạn đủ 30 phút
    // từ mốc hoạt động, không còn chết cứng ở phút 30 từ lúc mint.
    vi.setSystemTime(t0 + 29 * MINUTE);
    const header = refreshSessionCookieHeader(cookieValue(minted));
    expect(header).not.toBeNull();
    expect(header).toContain(`${SESSION_COOKIE}=`);
    expect(cookieValue(header as string)).toBe(cookieValue(minted));
    expect(maxAge(header as string)).toBe(1800);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    // Server cũng đã trượt: phút 58 vẫn còn phiên.
    vi.setSystemTime(t0 + 58 * MINUTE);
    expect(getSession(cookieValue(minted))?.userCode).toBe('000000');
  });

  it('phút throttle vẫn trượt phía server dù không phát Set-Cookie', () => {
    const t0 = setup(2);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 30_000);
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    // Nếu không trượt, phiên chết ở t0+30 phút; đã trượt tới
    // t0+30 phút 30 giây nên mốc này vẫn sống.
    vi.setSystemTime(t0 + 30 * MINUTE + 20_000);
    expect(getSession(s.id)?.userCode).toBe('000000');
  });

  it('gần trần 12 giờ: Max-Age kẹp theo thời gian còn lại, qua trần không gia hạn/hồi sinh', () => {
    const t0 = setup(3);
    const s = createSession(OPERATOR);
    // Hoạt động đều mỗi 29 phút để idle không hết hạn trước trần.
    for (let elapsed = 29 * MINUTE; elapsed < 12 * HOUR - 10 * MINUTE; elapsed += 29 * MINUTE) {
      vi.setSystemTime(t0 + elapsed);
      expect(getSession(s.id)?.userCode).toBe('000000');
    }
    // Còn 10 phút tới trần: cookie chỉ được gia hạn 600 giây,
    // không kéo phiên qua trần tuyệt đối.
    vi.setSystemTime(t0 + 12 * HOUR - 10 * MINUTE);
    const header = refreshSessionCookieHeader(s.id);
    expect(header).not.toBeNull();
    expect(maxAge(header as string)).toBe(600);
    // Đúng trần: không cấp cookie, record bị xóa, đồng hồ lùi lại
    // trong trần cũng không hồi sinh.
    vi.setSystemTime(t0 + 12 * HOUR);
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    vi.setSystemTime(t0 + 11 * HOUR);
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    expect(getSession(s.id)).toBeNull();
  });

  it('phiên hết hạn idle / đã hủy / lạ / rỗng: không cấp cookie', () => {
    const t0 = setup(4);
    const expired = createSession(OPERATOR);
    vi.setSystemTime(t0 + 31 * MINUTE);
    expect(refreshSessionCookieHeader(expired.id)).toBeNull();
    vi.setSystemTime(t0 + 10 * MINUTE);
    expect(getSession(expired.id)).toBeNull();

    const destroyed = createSession(OPERATOR);
    destroySession(destroyed.id);
    vi.setSystemTime(t0 + 40 * MINUTE);
    expect(refreshSessionCookieHeader(destroyed.id)).toBeNull();
    expect(refreshSessionCookieHeader('khong-ton-tai')).toBeNull();
    expect(refreshSessionCookieHeader(undefined)).toBeNull();
    expect(refreshSessionCookieHeader(null)).toBeNull();
    expect(refreshSessionCookieHeader('')).toBeNull();
  });

  it('secret mạnh: refresh giữ cookie ký + Secure ở production, id trần/chữ ký giả bị từ chối', () => {
    const t0 = setup(5);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_SECRET);
    const s = createSession(OPERATOR);
    const minted = sessionCookieHeader(s.id, s.expiresAt);
    const signed = cookieValue(minted);
    expect(signed.startsWith(`${s.id}.`)).toBe(true);

    vi.setSystemTime(t0 + 29 * MINUTE);
    const header = refreshSessionCookieHeader(signed);
    expect(header).not.toBeNull();
    expect(cookieValue(header as string)).toBe(signed);
    expect(maxAge(header as string)).toBe(1800);
    expect(header).toContain('; Secure');
    // Id trần lộ từ log và chữ ký giả không gia hạn được phiên.
    vi.setSystemTime(t0 + 31 * MINUTE);
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    expect(refreshSessionCookieHeader(`${s.id}.${'A'.repeat(43)}`)).toBeNull();
  });

  it('production thiếu secret mạnh: refresh fail-closed, không gia hạn cookie trần cũ', () => {
    const t0 = setup(6);
    const s = createSession(OPERATOR); // ngoài production: id trần như cũ
    vi.setSystemTime(t0 + 29 * MINUTE);
    vi.stubEnv('NODE_ENV', 'production');
    // Secret rỗng/yếu/mặc định dev đều không gia hạn được.
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-medev-only-change-me');
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
  });

  it('withSessionRefresh: gắn Set-Cookie gia hạn, không ghi đè cookie route đã đặt, phiên chết không gắn', () => {
    const t0 = setup(7);
    const s = createSession(OPERATOR);
    const req = {
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE ? { value: s.id } : undefined,
      },
    };
    // Chưa qua throttle: response giữ nguyên, không Set-Cookie.
    vi.setSystemTime(t0 + 30_000);
    const early = new Response(null, { headers: { 'X-Test': '1' } });
    expect(withSessionRefresh(req, early)).toBe(early);
    expect(early.headers.get('Set-Cookie')).toBeNull();

    // Qua throttle: append gia hạn bên cạnh Set-Cookie sẵn có.
    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = new Response(null, {
      headers: { 'Set-Cookie': 'khac=1; Path=/' },
    });
    withSessionRefresh(req, res);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('khac=1');
    expect(setCookie).toContain(`${SESSION_COOKIE}=${s.id}`);
    expect(setCookie).toContain('Max-Age=1800');

    // Cookie lạ: không mint/hồi sinh, không Set-Cookie phiên.
    const stranger = new Response(null);
    withSessionRefresh(
      { cookies: { get: () => ({ value: 'khong-ton-tai' }) } },
      stranger,
    );
    expect(stranger.headers.get('Set-Cookie')).toBeNull();
  });
});
