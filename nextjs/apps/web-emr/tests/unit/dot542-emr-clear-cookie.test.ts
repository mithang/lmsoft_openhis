import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * dot-542 — khóa clear-cookie Secure ở production (EMR).
 * Nguồn: dot-519 [S] `session.ts:53` clear thiếu Secure trong khi
 * sessionCookieHeader đã có Secure chỉ-production (dot-514 ghi nhận).
 * Cookie đặt bằng Secure phải được xóa bằng header cùng thuộc tính
 * Secure, nếu không trình duyệt có thể từ chối/giữ cookie cũ.
 * Không đổi auth/allowlist/DEMO fallback; không chạm template/BljgData.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot-542 clearSessionCookieHeader', () => {
  it('production: có Secure, giữ nguyên tên/HttpOnly/SameSite/Path/Max-Age=0', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(SESSION_COOKIE).toBe('ohis_next_session_emr');
    expect(clearSessionCookieHeader()).toBe(
      'ohis_next_session_emr=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure',
    );
  });

  it('development: không Secure (http loopback), thuộc tính còn lại nguyên', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const header = clearSessionCookieHeader();
    expect(header).toBe(
      'ohis_next_session_emr=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    );
    expect(header).not.toContain('Secure');
  });

  it('test: không Secure', () => {
    vi.stubEnv('NODE_ENV', 'test');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
  });

  it('parity điều kiện Secure với sessionCookieHeader ở production và development', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');

    vi.stubEnv('NODE_ENV', 'development');
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).not.toContain('Secure');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
  });
});
