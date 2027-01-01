import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';
import {
  clearSessionCookieHeader,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import { normalizeOperator, validateSsoToken } from '@/lib/sso-adopt';

/**
 * dot-529 — khóa 3 carry dot-513/dot-519 cho MRQC:
 * 1. `resolveVendorSort` prototype fallback: sort=`constructor` trước đây
 *    trả hàm kế thừa từ Object.prototype thay vì `Account`.
 * 2. `clearSessionCookieHeader` thiếu `Secure` ở production, không nhất
 *    quán với `sessionCookieHeader` (dot-513 carry 6).
 * 3. `normalizeOperator` giữ `token`/`access_token` của phiên SSO vào
 *    operator lưu trong session store BFF (dot-513 carry 2) — nay strip;
 *    rg toàn web-mrqc không nơi nào đọc operator.token/access_token.
 * Carry còn lại (connection-status detail lỗi upstream thô) nằm ở route
 * `src/app/api/connection-status/route.ts`, ngoài allowed lib của dot-529
 * — ghi trong report, không khóa ở đây.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot529 resolveVendorSort prototype fallback', () => {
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

describe('dot529 clearSessionCookieHeader Secure production', () => {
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

describe('dot529 normalizeOperator strip token/access_token', () => {
  const rawWithTokens = {
    UserId: 'u1',
    UserCode: '000000',
    UserName: '000000',
    TopOrganizeId: 'org-top',
    OrganizeId: 'org-top',
    RoleIdList: ['r1'],
    IsAdministrator: true,
    token: 'sso-token-secret',
    access_token: 'access-token-secret',
    Token: 'pascal-token-secret',
    AccessToken: 'pascal-access-secret',
  };

  it('operator không chứa token/access_token (cả lowercase lẫn PascalCase)', () => {
    const op = normalizeOperator(rawWithTokens) as Record<string, unknown> | null;
    expect(op).not.toBeNull();
    expect(op).not.toHaveProperty('token');
    expect(op).not.toHaveProperty('access_token');
    expect(op).not.toHaveProperty('Token');
    expect(op).not.toHaveProperty('AccessToken');
    expect(JSON.stringify(op)).not.toContain('secret');
  });

  it('danh tính/vai trò/org giữ nguyên sau strip', () => {
    const op = normalizeOperator(rawWithTokens);
    expect(op?.userId).toBe('u1');
    expect(op?.userCode).toBe('000000');
    expect(op?.topOrganizeId).toBe('org-top');
    expect(op?.roleIdList).toEqual(['r1']);
    expect(op?.isAdministrator).toBe(true);
  });

  it('validateSsoToken (fake Redis) trả operator đã strip, flow adopt không đổi', async () => {
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken('88888888-9999-4aaa-8bbb-cccccccccccc', {
      get: vi.fn().mockResolvedValue(JSON.stringify(rawWithTokens)),
      expire,
    });
    expect(op?.userCode).toBe('000000');
    expect(op as Record<string, unknown> | null).not.toHaveProperty('token');
    expect(op as Record<string, unknown> | null).not.toHaveProperty('access_token');
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('input không phải object → null như cũ', () => {
    expect(normalizeOperator(null)).toBeNull();
    expect(normalizeOperator('chuoi')).toBeNull();
    expect(normalizeOperator(42)).toBeNull();
  });
});
