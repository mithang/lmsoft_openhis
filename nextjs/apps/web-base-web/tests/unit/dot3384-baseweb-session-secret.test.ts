import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
  resolvePresentedSessionId,
  sessionCookieHeader,
  sessionCookieValue,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * dot-3384 (vòng 7 web-base-web, mẫu web-base-hosp dot-2807/2813/2817):
 * cookie phiên ký HMAC bằng BFF_SESSION_SECRET mạnh (>=32, không mặc
 * định dev); production thiếu secret mạnh fail-closed rõ ràng (không
 * mint phiên trần, không nhận cookie trần/ký, không in secret); dev
 * staged chưa có secret mạnh giữ luồng trần như cũ; đặt secret mạnh
 * là signed-only bất kể NODE_ENV.
 */
const STRONG = 'dot3384-secret-du-dai-32-ky-tu-tro-len';
const operator = { userId: 'u3384', userCode: 'NV3384', userName: 'Kiểm thử' };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot3384 production thiếu secret mạnh -> fail-closed', () => {
  it.each([
    ['thiếu hẳn', ''],
    ['chỉ khoảng trắng', '   '],
    ['mặc định dev', 'dev-only-change-me'],
    ['mặc định dev đệm trắng', '  dev-only-change-me  '],
    ['ngắn dưới 32', 'ngan'],
    ['31 ký tự', 'x'.repeat(31)],
  ])('%s: createSession throw rõ ràng, không chứa giá trị secret', (_label, secret) => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', secret);
    expect(productionSessionSecretError()).toMatch(/BFF_SESSION_SECRET/);
    expect(productionSessionSecretError()).toMatch(/32/);
    let message = '';
    try {
      createSession(operator);
    } catch (e) {
      message = e instanceof Error ? e.message : String(e);
    }
    expect(message).toMatch(/BFF_SESSION_SECRET/);
    if (secret.trim()) expect(message).not.toContain(secret.trim());
  });

  it('production secret yếu: cookie trần và cookie ký đều bị từ chối', () => {
    // Tạo phiên lúc dev (trần) rồi chuyển production secret yếu.
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const { id } = createSession(operator);
    expect(getSession(id)?.userCode).toBe('NV3384');

    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    expect(getSession(id)).toBeNull();
    expect(getSession(`${id}.chu-ky-gia`)).toBeNull();
    expect(resolvePresentedSessionId(id)).toBeNull();
    // Hủy phiên bằng id trần UUID vẫn được (hướng an toàn, logout).
    destroySession(id);
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(getSession(id)).toBeNull();
  });
});

describe('dot3384 secret mạnh -> cookie ký, signed-only', () => {
  it('production + secret mạnh: header ký id.sig, getSession nhận signed, từ chối trần/sửa sig', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    expect(productionSessionSecretError()).toBeNull();
    const { id, expiresAt } = createSession(operator);
    const header = sessionCookieHeader(id, expiresAt);
    const value = header.split(';')[0].slice(`${SESSION_COOKIE}=`.length);
    expect(value.startsWith(`${id}.`)).toBe(true);
    expect(value).not.toContain(STRONG);
    expect(header).toContain('; Secure');
    expect(getSession(value)?.userCode).toBe('NV3384');
    expect(getSession(id)).toBeNull();
    const tampered = `${value.slice(0, -1)}${value.endsWith('A') ? 'B' : 'A'}`;
    expect(getSession(tampered)).toBeNull();
    // Đổi secret -> chữ ký cũ không còn hợp lệ.
    vi.stubEnv('BFF_SESSION_SECRET', 'dot3384-secret-khac-du-dai-32-ky-tu-x');
    expect(getSession(value)).toBeNull();
  });

  it('ngoài production nhưng đã đặt secret mạnh: vẫn signed-only, destroy bằng signed/trần UUID', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', `  ${STRONG}  `);
    const { id } = createSession(operator);
    const value = sessionCookieValue(id);
    expect(value).not.toBe(id);
    expect(getSession(value)?.userCode).toBe('NV3384');
    expect(getSession(id)).toBeNull();
    // Signed sai không hủy được phiên người khác.
    destroySession(`${id}.chu-ky-gia`);
    expect(getSession(value)?.userCode).toBe('NV3384');
    destroySession(value);
    expect(getSession(value)).toBeNull();
  });
});

describe('dot3384 dev staged chưa có secret mạnh -> không vỡ luồng', () => {
  it.each([
    ['thiếu hẳn', ''],
    ['mặc định dev', 'dev-only-change-me'],
    ['secret ngắn', 'ngan'],
  ])('%s: cookie trần như cũ, create/get/destroy chạy', (_label, secret) => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', secret);
    expect(productionSessionSecretError()).toBeNull();
    const { id, expiresAt } = createSession(operator);
    expect(sessionCookieValue(id)).toBe(id);
    expect(sessionCookieHeader(id, expiresAt)).toContain(`${SESSION_COOKIE}=${id};`);
    expect(getSession(id)?.userCode).toBe('NV3384');
    destroySession(id);
    expect(getSession(id)).toBeNull();
  });

  it('giá trị rác/ký giả ở dev -> null, không lùi về id trần trong signed', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const { id } = createSession(operator);
    expect(getSession(`${id}.chu-ky-gia`)).toBeNull();
    expect(getSession('khong-ton-tai')).toBeNull();
    expect(getSession('a;b')).toBeNull();
    expect(getSession(undefined)).toBeNull();
    expect(getSession(id)?.userCode).toBe('NV3384');
    destroySession(id);
  });
});
