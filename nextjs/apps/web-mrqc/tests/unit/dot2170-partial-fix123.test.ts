import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/app/nguoi-dung/UsersClient';

/**
 * dot-2170 partial-fix123 (residual verify162): usersPageState
 * web-mrqc van theo mau loc-dong/fallback-total dot-2104/2107,
 * chua theo fail-closed moi nhat ssoAdminGridState
 * dot-2163/2164/2165 + usersPageState dot-2168/2169.
 * Spec BFF GET /api/nguoi-dung (lib/users.ts usersOk/
 * fetchSysUserPage): ok:true luon data la mang dong object qua
 * toPublicUser, total safe-int >=0 (zod dot-2081 hoac
 * filtered.length khi loc khoa). .NET SysUserDmnService.
 * GetPagintionUserList -> GetJoinOrderbyPageList: total =
 * totalNumber SqlSugar dem toan bo, rows la lat trang nen
 * total >= rows.length; []+0 rong that, []+total>0 trang vuot
 * cuoi hop le. Lech spec -> null de caller hien loi tuong minh,
 * khong loc/fallback/Math.max thanh rong/thieu/tong gia.
 */
describe('dot-2170 web-mrqc usersPageState fail-closed (partial-fix123)', () => {
  it('payload dung spec giu nguyen, rong that + trang vuot cuoi khong loi', () => {
    expect(usersPageState([{ account: 'a' }, { account: 'b' }], 25))
      .toEqual({ rows: [{ account: 'a' }, { account: 'b' }], total: 25 });
    expect(usersPageState([{ account: 'a' }], 1))
      .toEqual({ rows: [{ account: 'a' }], total: 1 });
    expect(usersPageState([], 0)).toEqual({ rows: [], total: 0 });
    expect(usersPageState([], 25)).toEqual({ rows: [], total: 25 });
  });

  it('data la -> null, khong rong gia', () => {
    for (const bad of [null, undefined, 'x', 1, true, {}]) {
      expect(usersPageState(bad, 0)).toBeNull();
    }
  });

  it('dong rac -> null, khong loc thanh thieu/rong gia', () => {
    for (const badRow of [null, 'x', 1, true, [{ account: 'b' }]]) {
      expect(usersPageState([{ account: 'a' }, badRow], 25)).toBeNull();
      expect(usersPageState([badRow], 1)).toBeNull();
    }
  });

  it('total hong hoac nho hon dong that -> null, khong fallback/tong gia', () => {
    const rows = [{ account: 'a' }, { account: 'b' }];
    for (const bad of [
      undefined, null, '2', -1, 1.5, Number.NaN,
      Number.POSITIVE_INFINITY, 1e21, 0, 1,
    ]) {
      expect(usersPageState(rows, bad)).toBeNull();
    }
    expect(usersPageState([{ account: 'a' }], 0)).toBeNull();
  });

  it('source-lock: main load + gom khoa qua validator, khong loc/fallback', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/nguoi-dung/UsersClient.tsx'), 'utf8');
    expect(src).toContain('if (total < rows.length) return null;');
    expect(src).not.toContain('Math.max(total, rows.length)');
    // Main load: lech spec nem loi tuong minh vao loadError.
    expect(src).toContain(
      "if (!pageState) throw new Error('Dữ liệu người dùng trả về không đúng định dạng');");
    // Gom khoa: cung validator, lech spec -> nem vao deptError
    // (giu khoa da gom), lastTotal tu total that cho co truncated.
    expect(src).toContain('lastTotal = pageState.total;');
    expect(src).toContain(
      'offset = deptOptionsNextOffset(offset, pageState.total, pageState.rows.length);');
    expect(src).not.toContain('offset + body.data.length');
    expect(src).not.toContain('body.data.filter(');
  });
});
