import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import { buildSysUserPageBody, resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';

/**
 * dot-534 — khóa 2 carry rẻ dot-519 (hàng Sett [S]), text-only/QUEUED verifier:
 * 1. clearSessionCookieHeader thiếu `Secure` ở production (session.ts:51 tại
 *    base caac49cc1) trong khi sessionCookieHeader đã có — cookie Secure
 *    không bị xóa đúng nếu header xóa thiếu Secure.
 * 2. resolveVendorSort dùng `USER_SORT_FIELDS[key] ?? account`: key kế thừa
 *    từ Object.prototype (constructor/toString/...) cho giá trị khác
 *    null/undefined nên không fallback, lọt hàm kế thừa vào sort upstream.
 * Không đổi auth/allowlist/money/F-API-01/DEMO fallback; không đụng
 * sett-parity.ts (dot-524).
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot534 clear-cookie Secure production', () => {
  it('production: clear mang Secure + giữ HttpOnly/SameSite=Lax/Path=/Max-Age=0', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const header = clearSessionCookieHeader();
    expect(header).toBe(
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure`,
    );
  });

  it('ngoài production: clear KHÔNG có Secure (hành vi cũ giữ nguyên)', () => {
    for (const env of ['development', 'test']) {
      vi.stubEnv('NODE_ENV', env);
      const header = clearSessionCookieHeader();
      expect(header).toBe(`${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
      expect(header).not.toContain('Secure');
    }
  });

  it('parity với sessionCookieHeader: prod cả hai Secure, non-prod cả hai không', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid-534', Date.now() + 30 * 60 * 1000)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');

    vi.stubEnv('NODE_ENV', 'development');
    expect(sessionCookieHeader('sid-534', Date.now() + 30 * 60 * 1000)).not.toContain('Secure');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
  });
});

describe('dot534 resolveVendorSort prototype fallback (Object.hasOwn)', () => {
  it('key kế thừa Object.prototype → Account (chuỗi), không lọt hàm/object kế thừa', () => {
    const prototypeKeys = [
      'constructor',
      'toString',
      'valueOf',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      'toLocaleString',
      '__proto__',
      '__defineGetter__',
      '__defineSetter__',
      '__lookupGetter__',
      '__lookupSetter__',
      'prototype',
    ];
    for (const key of prototypeKeys) {
      const resolved = resolveVendorSort(key);
      expect(typeof resolved).toBe('string');
      expect(resolved).toBe('Account');
    }
  });

  it('7 key hợp lệ giữ nguyên mapping vendor', () => {
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('gh')).toBe('gh');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
    expect(resolveVendorSort('departmentName')).toBe('DepartmentName');
    expect(resolveVendorSort('locked')).toBe('Locked');
    expect(resolveVendorSort('zt')).toBe('zt');
    // Mọi own-key của bảng đều resolve đúng giá trị của nó.
    for (const [key, vendor] of Object.entries(USER_SORT_FIELDS)) {
      expect(resolveVendorSort(key)).toBe(vendor);
    }
  });

  it('null/undefined/rỗng/key lạ/sai hoa-thường → Account', () => {
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
    expect(resolveVendorSort('')).toBe('Account');
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
    expect(resolveVendorSort('Account')).toBe('Account');
    expect(resolveVendorSort('NAME')).toBe('Account');
    expect(resolveVendorSort(' account ')).toBe('Account');
  });

  it('buildSysUserPageBody: sort=constructor → Data.sort Account, sort hợp lệ nguyên', () => {
    const hostile = buildSysUserPageBody('org-534', {
      offset: 0,
      limit: 10,
      sort: 'constructor',
    });
    expect((hostile['Data'] as Record<string, unknown>)['sort']).toBe('Account');

    const valid = buildSysUserPageBody('org-534', { offset: 0, limit: 10, sort: 'name' });
    expect((valid['Data'] as Record<string, unknown>)['sort']).toBe('Name');
  });
});
