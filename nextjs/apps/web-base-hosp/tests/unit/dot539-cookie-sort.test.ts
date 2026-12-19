import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSessionCookieHeader, sessionCookieHeader, SESSION_COOKIE } from '@/lib/session';
import { buildSysUserPageBody, resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';

/**
 * dot-539 — khóa 2 sửa rẻ Base HOSP theo carry dot-519 (hàng Base HOSP):
 * 1. clear-cookie thiếu Secure production (`session.ts` cũ): cookie set với
 *    Secure ở production nhưng header xóa không có Secure.
 * 2. resolveVendorSort tra thẳng USER_SORT_FIELDS[key]: sort=constructor/
 *    toString/__proto__ trả giá trị kế thừa từ Object.prototype (hàm/object)
 *    thay vì fallback 'Account', rồi đi vào body gửi upstream.
 * Không đổi auth/allowlist/DEMO fallback; không chạm base-bff/base-actions.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot-539 clearSessionCookieHeader Secure production', () => {
  it('production: có Secure, giữ HttpOnly/SameSite=Lax/Path=/ /Max-Age=0', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const header = clearSessionCookieHeader();
    expect(header).toBe(
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure`,
    );
  });

  it('production: Secure khớp sessionCookieHeader (set/xóa cùng thuộc tính)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid', Date.now() + 60_000)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');
  });

  it.each(['development', 'test'])('%s: không Secure (dev http loopback)', (env) => {
    vi.stubEnv('NODE_ENV', env);
    const header = clearSessionCookieHeader();
    expect(header).toBe(`${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
    expect(header).not.toContain('Secure');
  });
});

describe('dot-539 resolveVendorSort prototype fallback', () => {
  it('7 key hợp lệ giữ nguyên map vendor', () => {
    for (const [key, vendor] of Object.entries(USER_SORT_FIELDS)) {
      expect(resolveVendorSort(key)).toBe(vendor);
    }
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
  });

  it.each([
    'constructor',
    'toString',
    '__proto__',
    'hasOwnProperty',
    'valueOf',
    'isPrototypeOf',
    'propertyIsEnumerable',
    'toLocaleString',
    '__defineGetter__',
  ])('prototype key %s -> Account (không trả hàm/object kế thừa)', (key) => {
    const resolved = resolveVendorSort(key);
    expect(typeof resolved).toBe('string');
    expect(resolved).toBe('Account');
  });

  it.each(['', 'ten-la-khong-co', 'Account', 'ACCOUNT', ' account'])(
    'key lạ/khác hoa-thường %j -> Account',
    (key) => {
      expect(resolveVendorSort(key)).toBe('Account');
    },
  );

  it('null/undefined -> Account', () => {
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });

  it('buildSysUserPageBody: sort prototype vào body upstream là Account', () => {
    for (const sort of ['constructor', '__proto__', 'toString']) {
      const body = buildSysUserPageBody('org-test', { offset: 0, limit: 10, sort });
      const data = body['Data'] as Record<string, unknown>;
      expect(data['sort']).toBe('Account');
    }
    const ok = buildSysUserPageBody('org-test', { offset: 0, limit: 10, sort: 'name' });
    expect((ok['Data'] as Record<string, unknown>)['sort']).toBe('Name');
  });
});
