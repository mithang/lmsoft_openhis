import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
} from '@/lib/session';

/**
 * Vòng 1 S1 (session/bảo mật): cookie phiên MRQC trước đây là id trần
 * không ký, production thiếu BFF_SESSION_SECRET vẫn mint/nhận phiên
 * trần (fail-open; env.sessionSecret còn lùi về mặc định dev). Mẫu
 * web-base-web dot-3384: secret mạnh (>=32, không mặc định dev) thì
 * cookie ký HMAC `id.sig` và signed-only; production thiếu secret
 * mạnh thì fail-closed (createSession throw, getSession từ chối id
 * trần). Ngoài production chưa có secret mạnh giữ id trần như cũ.
 */
const STRONG_SECRET = 'mrqc-r1-s1-secret-du-manh-0123456789abcdef';
const OPERATOR = { userId: 'u-r1s1', userCode: '000000', topOrganizeId: 'org' };

function cookieValue(header: string): string {
  return header.split(';')[0].split('=').slice(1).join('=');
}

describe('mrqc-r1-s1 ký cookie phiên + production fail-closed', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('có secret mạnh: cookie ký id.sig, id trần bị từ chối, chữ ký giả bị từ chối', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_SECRET);
    const s = createSession(OPERATOR);
    const value = cookieValue(sessionCookieHeader(s.id, s.expiresAt));
    expect(value).not.toBe(s.id);
    expect(value.startsWith(`${s.id}.`)).toBe(true);
    expect(getSession(value)?.userCode).toBe('000000');
    // Id trần lộ từ log/cache không trình thẳng được khi đã bật ký.
    expect(getSession(s.id)).toBeNull();
    const tampered = `${s.id}.${'A'.repeat(43)}`;
    expect(getSession(tampered)).toBeNull();
    destroySession(value);
    expect(getSession(value)).toBeNull();
  });

  it('production thiếu secret mạnh: createSession throw, id trần cũ bị từ chối', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const s = createSession(OPERATOR); // ngoài production: id trần như cũ
    expect(getSession(s.id)?.userCode).toBe('000000');

    vi.stubEnv('NODE_ENV', 'production');
    expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
    expect(getSession(s.id)).toBeNull();

    // Secret yếu/mặc định dev (kể cả lặp cho đủ 32 ký tự) vẫn fail-closed.
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
    expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-medev-only-change-me');
    expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
  });

  it('NODE_ENV lệch hoa-thường/khoảng trắng vẫn là production (không fail-open)', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', ' Production ');
    expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
    expect(clearSessionCookieHeader()).toContain('; Secure');
  });

  it('production có secret mạnh: mint + nhận cookie ký, cookie Secure', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_SECRET);
    const s = createSession(OPERATOR);
    const header = sessionCookieHeader(s.id, s.expiresAt);
    expect(header).toContain('; Secure');
    expect(getSession(cookieValue(header))?.userCode).toBe('000000');
    expect(getSession(s.id)).toBeNull();
  });

  it('sessionCookieHeader: id chứa ký tự injection không echo vào Set-Cookie, Max-Age kẹp [0,1800]', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const injected = sessionCookieHeader('x; Domain=evil.example', Date.now() + 60_000);
    expect(injected).not.toContain('Domain=evil.example');
    expect(injected).toContain('Max-Age=0');
    expect(sessionCookieHeader('sess-1', Number.NaN)).toContain('Max-Age=0');
    expect(sessionCookieHeader('sess-1', Date.now() - 60_000)).toContain('Max-Age=0');
    const far = sessionCookieHeader('sess-1', Date.now() + 365 * 24 * 3600 * 1000);
    expect(Number(far.match(/Max-Age=(\d+)/)?.[1])).toBeLessThanOrEqual(1800);
  });
});
