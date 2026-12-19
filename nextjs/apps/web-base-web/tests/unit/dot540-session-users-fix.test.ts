import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import { resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';

/**
 * dot-540 — khóa 2 sửa rẻ theo dot-519 (hàng Base Web) / dot-517:
 * 1. clear-cookie thiếu `Secure` ở production (cookie set đã có).
 * 2. resolveVendorSort: key kế thừa Object.prototype trả hàm/object
 *    thay vì fallback `Account`.
 * Text-only vòng này: test để verifier dot-496 chạy.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot540 clearSessionCookieHeader', () => {
  it('production: có Secure, khớp cookie lúc set, giữ đủ thuộc tính xóa', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const clear = clearSessionCookieHeader();
    expect(clear).toBe(
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure`,
    );
    // Đối chứng: cookie set ở production cũng Secure (không đổi hành vi set).
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).toContain('; Secure');
  });

  it('non-production: không Secure (dev http vẫn xóa được), còn lại giữ nguyên', () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(clearSessionCookieHeader()).toBe(
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`,
    );
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).not.toContain('Secure');
  });

  it('test env: không Secure', () => {
    vi.stubEnv('NODE_ENV', 'test');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
    expect(clearSessionCookieHeader()).toContain('Max-Age=0');
  });
});

describe('dot540 resolveVendorSort', () => {
  it('key hợp lệ giữ nguyên map vendor (đủ 7 key)', () => {
    for (const [key, vendor] of Object.entries(USER_SORT_FIELDS)) {
      expect(resolveVendorSort(key)).toBe(vendor);
    }
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
  });

  it('key kế thừa Object.prototype → Account, luôn là string', () => {
    for (const key of [
      'constructor',
      'toString',
      'valueOf',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      'toLocaleString',
      '__proto__',
      '__defineGetter__',
      '__lookupGetter__',
    ]) {
      const resolved = resolveVendorSort(key);
      expect(typeof resolved).toBe('string');
      expect(resolved).toBe('Account');
    }
  });

  it('key lạ / sai hoa-thường / rỗng / null / undefined → Account', () => {
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
    expect(resolveVendorSort('Account')).toBe('Account');
    expect(resolveVendorSort('ACCOUNT')).toBe('Account');
    expect(resolveVendorSort('')).toBe('Account');
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });
});
