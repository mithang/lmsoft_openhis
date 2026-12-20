import { describe, expect, it, vi } from 'vitest';
import { clearSessionCookieHeader, sessionCookieHeader, SESSION_COOKIE } from '@/lib/session';
import { resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';

/**
 * dot-537 — khóa 2 carry rẻ dot-519 cho OR (text-only, QUEUED verifier):
 * 1. clear-cookie thiếu Secure ở production (session.ts).
 * 2. resolveVendorSort tra USER_SORT_FIELDS[key] trực tiếp nên key prototype
 *    ('constructor'...) trả hàm kế thừa thay vì fallback 'Account' (users.ts).
 * Không đổi auth/allowlist/DEMO fallback/write-flag.
 */

describe('dot537 clearSessionCookieHeader Secure production', () => {
  it('production có Secure như set-cookie, giữ HttpOnly/SameSite/Path/Max-Age=0', () => {
    try {
      vi.stubEnv('NODE_ENV', 'production');
      const clear = clearSessionCookieHeader();
      expect(clear).toBe(
        `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure`,
      );
      expect(sessionCookieHeader('sid', Date.now() + 1000)).toContain('; Secure');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('ngoài production không Secure (dev/test qua HTTP vẫn xóa được cookie)', () => {
    try {
      vi.stubEnv('NODE_ENV', 'development');
      expect(clearSessionCookieHeader()).toBe(
        `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`,
      );
      vi.stubEnv('NODE_ENV', 'test');
      expect(clearSessionCookieHeader()).not.toContain('Secure');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('dot537 resolveVendorSort prototype fallback', () => {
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

  it('key lạ/rỗng/null/undefined → Account; sai case vẫn khớp (dot-1768)', () => {
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
    expect(resolveVendorSort('')).toBe('Account');
    expect(resolveVendorSort('Account')).toBe('Account');
    expect(resolveVendorSort('ACCOUNT')).toBe('Account');
    // dot-1982: expect cũ 'Name'->'Account' stale — dot-1768 chủ ý
    // trim/không phân biệt hoa-thường (dot1768 test khóa ' Name '),
    // UI gửi 'Name' phải ra Name chứ không lặng lẽ thành Account.
    expect(resolveVendorSort('Name')).toBe('Name');
    expect(resolveVendorSort(' NAME ')).toBe('Name');
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });
});
