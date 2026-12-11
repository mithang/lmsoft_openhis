/**
 * Unit test session BFF in-memory + cookie helper (web-sample).
 * Dữ liệu operator dưới đây là FIXTURE GIẢ LẬP cho test, không phải user thật.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

const fixtureOperator = {
  userId: 'fixture-user-id-001',
  userCode: 'fixture-user',
  userName: 'Fixture User',
  topOrganizeId: 'fixture-org-001',
};

beforeEach(() => {
  vi.useRealTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createSession / getSession', () => {
  it('tạo session trả về id + expiresAt ~30 phút sau, getSession trả đúng operator', () => {
    const before = Date.now();
    const { id, expiresAt } = createSession(fixtureOperator);
    expect(id.length).toBeGreaterThan(0);
    expect(expiresAt - before).toBeGreaterThanOrEqual(30 * 60 * 1000 - 1000);
    expect(expiresAt - before).toBeLessThanOrEqual(30 * 60 * 1000 + 1000);
    expect(getSession(id)).toMatchObject({ userId: 'fixture-user-id-001', userCode: 'fixture-user' });
  });

  it('id lạ / null / undefined đều trả null', () => {
    expect(getSession('khong-ton-tai')).toBeNull();
    expect(getSession(null)).toBeNull();
    expect(getSession(undefined)).toBeNull();
  });

  it('hết hạn sau 30 phút: quá 31 phút thì getSession trả null', () => {
    vi.useFakeTimers();
    const { id } = createSession(fixtureOperator);
    expect(getSession(id)).not.toBeNull();
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(getSession(id)).toBeNull();
  });

  it('sliding expiry: đọc session trước hạn sẽ gia hạn thêm 30 phút', () => {
    vi.useFakeTimers();
    const { id } = createSession(fixtureOperator);
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(id)).not.toBeNull(); // gia hạn tới phút 59
    vi.advanceTimersByTime(29 * 60 * 1000); // phút 58 — vẫn còn hạn
    expect(getSession(id)).not.toBeNull();
    vi.advanceTimersByTime(31 * 60 * 1000); // quá hạn mới (phút 58 + 30)
    expect(getSession(id)).toBeNull();
  });
});

describe('destroySession', () => {
  it('hủy xong thì getSession trả null; hủy id lạ không ném lỗi', () => {
    const { id } = createSession(fixtureOperator);
    expect(getSession(id)).not.toBeNull();
    destroySession(id);
    expect(getSession(id)).toBeNull();
    expect(() => destroySession('khong-ton-tai')).not.toThrow();
    expect(() => destroySession(null)).not.toThrow();
  });
});

describe('cookie header', () => {
  it('sessionCookieHeader: httpOnly + SameSite=Lax + Path=/ + Max-Age ~1800, không Secure ở non-production', () => {
    const { id, expiresAt } = createSession(fixtureOperator);
    const header = sessionCookieHeader(id, expiresAt);
    expect(header).toContain(`${SESSION_COOKIE}=${id}`);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toMatch(/Max-Age=1[78]\d\d/); // 1799 hoặc 1800 giây (~30 phút)
    expect(header).not.toContain('Secure');
  });

  it('clearSessionCookieHeader: xóa cookie (giá trị rỗng, Max-Age=0)', () => {
    const header = clearSessionCookieHeader();
    expect(header).toContain(`${SESSION_COOKIE}=;`);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('Max-Age=0');
  });
});
