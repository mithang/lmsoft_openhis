import { describe, expect, it, vi } from 'vitest';
import { clearSessionCookieHeader, sessionCookieHeader, SESSION_COOKIE } from '@/lib/session';
import { resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';

/**
 * dot-538 — khóa 2 carry rẻ dot-519 cho MRMS (text-only, QUEUED verifier):
 * 1. clear-cookie thiếu Secure ở production (session.ts, carry dot-510 #4).
 * 2. resolveVendorSort tra USER_SORT_FIELDS[key] trực tiếp nên key prototype
 *    ('constructor'...) trả hàm kế thừa thay vì fallback 'Account' (users.ts).
 * Không đổi auth/allowlist/DEMO fallback/filterByOrg.
 */

describe('dot538 clearSessionCookieHeader Secure production', () => {
  it('production có Secure như set-cookie, giữ HttpOnly/SameSite/Path/Max-Age=0', () => {
    try {
      vi.stubEnv('NODE_ENV', 'production');
      const clear = clearSessionCookieHeader();
      expect(clear).toContain(`${SESSION_COOKIE}=;`);
      expect(clear).toContain('HttpOnly');
      expect(clear).toContain('SameSite=Lax');
      expect(clear).toContain('Path=/');
      expect(clear).toContain('Max-Age=0');
      expect(clear).toContain('; Secure');
      expect(sessionCookieHeader('sid', Date.now() + 1000)).toContain('; Secure');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('ngoài production không Secure (dev/test qua HTTP vẫn xóa được cookie)', () => {
    try {
      vi.stubEnv('NODE_ENV', 'development');
      const clear = clearSessionCookieHeader();
      expect(clear).not.toContain('Secure');
      expect(clear).toContain('Max-Age=0');
      vi.stubEnv('NODE_ENV', 'test');
      expect(clearSessionCookieHeader()).not.toContain('Secure');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('dot538 resolveVendorSort prototype fallback', () => {
  it('key prototype → Account (string), không lọt hàm/object kế thừa', () => {
    for (const key of [
      'constructor',
      'toString',
      '__proto__',
      'hasOwnProperty',
      'valueOf',
      'isPrototypeOf',
      'propertyIsEnumerable',
      'toLocaleString',
      '__defineGetter__',
      '__lookupGetter__',
    ]) {
      const resolved = resolveVendorSort(key);
      expect(typeof resolved).toBe('string');
      expect(resolved).toBe('Account');
    }
  });

  it('key hợp lệ giữ nguyên map cũ', () => {
    for (const [key, vendor] of Object.entries(USER_SORT_FIELDS)) {
      expect(resolveVendorSort(key)).toBe(vendor);
    }
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
  });

  it('key lạ/rỗng/sai case/null/undefined → Account', () => {
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
    expect(resolveVendorSort('')).toBe('Account');
    expect(resolveVendorSort('Account')).toBe('Account');
    expect(resolveVendorSort('ACCOUNT')).toBe('Account');
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });
});
