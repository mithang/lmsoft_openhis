import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';
import {
  clearSessionCookieHeader,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * dot-528 — khóa 2 carry dot-519 cho CIS:
 * 1. `resolveVendorSort` prototype fallback: sort=`constructor` trước đây
 *    trả hàm kế thừa từ Object.prototype thay vì `Account`.
 * 2. `clearSessionCookieHeader` thiếu `Secure` ở production, không nhất
 *    quán với `sessionCookieHeader`.
 * CIS không có hàm sanitize/stripSensitive (rg src+tests 0 hit tại base
 * caac49cc1) nên không có test sanitize mảng lồng ở đây — xem report.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot528 resolveVendorSort prototype fallback', () => {
  it('7 key hợp lệ giữ nguyên map vendor', () => {
    for (const [key, vendor] of Object.entries(USER_SORT_FIELDS)) {
      expect(resolveVendorSort(key)).toBe(vendor);
    }
  });

  it('key kế thừa prototype → Account, không trả hàm/object kế thừa', () => {
    for (const key of [
      'constructor',
      'toString',
      'toLocaleString',
      'valueOf',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      '__proto__',
      '__defineGetter__',
      '__lookupGetter__',
    ]) {
      expect(resolveVendorSort(key)).toBe('Account');
      expect(typeof resolveVendorSort(key)).toBe('string');
    }
  });

  it('key lạ/rỗng/null/undefined → Account', () => {
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
    expect(resolveVendorSort('')).toBe('Account');
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });
});

describe('dot528 clearSessionCookieHeader Secure production', () => {
  it('production: clear cookie có Secure + Max-Age=0, nhất quán session cookie', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const clear = clearSessionCookieHeader();
    expect(clear).toContain(`${SESSION_COOKIE}=;`);
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('SameSite=Lax');
    expect(clear).toContain('Path=/');
    expect(clear).toContain('Max-Age=0');
    expect(clear).toContain('; Secure');
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).toContain('; Secure');
  });

  it('non-production: không Secure (dev http loopback), vẫn Max-Age=0', () => {
    vi.stubEnv('NODE_ENV', 'test');
    const clear = clearSessionCookieHeader();
    expect(clear).toContain('Max-Age=0');
    expect(clear).not.toContain('Secure');
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).not.toContain('Secure');
  });
});
