import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sysUserPageResult } from '@/lib/baseapi';

/**
 * dot-2208 partial-fix161 (verify201) — web-cis lib/baseapi
 * getSysUserPage (trang chủ + probe connection-status, gọi
 * 1/1) fail-closed, cụm residual safeCount ghi ở dot-2197.
 * Spec: HIS.BaseAPI SysUserController.cs:28-31
 * BusResult<PageResponseRow<List<SysUserVO>>>; PageResponse.cs:5
 * total `int`, :15 rows nullable; SysUserDmnService.cs:56-78 ->
 * BaseDmnService.cs:276-286 GetJoinOrderbyPageList
 * ToPageListAsync(PageIndexOffset(offset,limit), limit, total)
 * nên rows.length = min(limit, max(0, total-start)).
 * SysUserVEntity.cs:19-32 Id/TopOrganizeId/Account [Required].
 * Trước: safeCount đọc total chuỗi/thập phân/âm/null thành số
 * giả rồi nâng total < rows.length; SysUserVORowsSchema lọc
 * lặng dòng rác/thiếu danh tính; rows thiếu hẳn -> rỗng giả.
 * Nay lệch spec -> null -> getSysUserPage ném ApiError 502
 * UPSTREAM_SHAPE (trang chủ/probe hiện lỗi tường minh qua
 * Promise.allSettled). Rỗng thật, trang vượt cuối và field
 * nullable hợp lệ giữ nguyên. (dot-2262: rows=null kể cả
 * total=0 là lệch spec, không còn thành rỗng giả.)
 */
const ROW = {
  id: 'u1',
  topOrganizeId: 'o1',
  account: '000000',
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  languageType: null,
  locked: null,
  zt: '1',
};
const ROW2 = { ...ROW, id: 'u2', account: 'bs01', gh: 'BS01', name: 'Bac si' };
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2208 sysUserPageResult (baseapi getSysUserPage)', () => {
  it('trang đúng spec giữ nguyên total/rows, field nullable giữ null', () => {
    const r = sysUserPageResult({ total: 7, rows: [ROW] }, 0, 1);
    expect(r?.total).toBe(7);
    expect(r?.rows).toHaveLength(1);
    expect(r?.rows[0]).toMatchObject({
      account: '000000',
      gh: null,
      name: null,
      departmentCode: null,
      locked: null,
    });
    expect(sysUserPageResult({ total: 2, rows: [ROW, ROW2] }, 0, 10)?.rows)
      .toHaveLength(2);
    // Trang cuối ngắn hợp lệ: total=7, offset=6, limit=2 -> 1 dòng.
    expect(sysUserPageResult({ total: 7, rows: [ROW] }, 6, 2)?.total).toBe(7);
  });

  it('rỗng thật []/0, trang vượt cuối []/total>0 hợp lệ; rows=null/total=0 lệch spec (dot-2262)', () => {
    expect(sysUserPageResult({ total: 0, rows: [] }, 0, 1)).toEqual({
      total: 0,
      rows: [],
    });
    expect(sysUserPageResult({ total: 0, rows: null }, 0, 1)).toBeNull();
    expect(sysUserPageResult({ total: 7, rows: [] }, 10, 10)).toEqual({
      total: 7,
      rows: [],
    });
  });

  it('total sai kiểu/âm/thập phân/thiếu -> null, không safeCount giả', () => {
    for (const total of [
      '7', ' 7 ', '+7', '1 000', '0x10', '1e2', 7.5, -1, NaN,
      Infinity, null, true, {}, [], undefined,
    ]) {
      expect(sysUserPageResult({ total, rows: [ROW] }, 0, 1)).toBeNull();
    }
    expect(sysUserPageResult({ rows: [ROW] }, 0, 1)).toBeNull();
    expect(sysUserPageResult(null, 0, 1)).toBeNull();
  });

  it('rows thiếu/không mảng/null kèm total>0/trang ngắn-dài -> null', () => {
    expect(sysUserPageResult({ total: 0 }, 0, 1)).toBeNull();
    expect(sysUserPageResult({ total: 7, rows: null }, 0, 1)).toBeNull();
    expect(sysUserPageResult({ total: 7, rows: {} }, 0, 1)).toBeNull();
    // Trang ngắn: mất dòng từng bị che bởi total nguyên.
    expect(sysUserPageResult({ total: 7, rows: [] }, 0, 1)).toBeNull();
    // Trang dài/total nhỏ hơn dòng: từng bị safeCount nâng total giả.
    expect(sysUserPageResult({ total: 1, rows: [ROW, ROW2] }, 0, 10)).toBeNull();
    expect(sysUserPageResult({ total: 0, rows: [ROW] }, 0, 10)).toBeNull();
    expect(sysUserPageResult({ total: 7, rows: [ROW, ROW2] }, 0, 1)).toBeNull();
  });

  it('dòng rác/thiếu danh tính [Required] không còn lọc lặng -> null', () => {
    for (const bad of [
      null, 5, 'x', [ROW], true,
      { topOrganizeId: 'o1', account: 'a' },
      { id: 'u2', account: 'a' },
      { id: 'u2', topOrganizeId: 'o1' },
      { id: 2, topOrganizeId: 'o1', account: 'a' },
      { id: 'u2', topOrganizeId: null, account: 'a' },
    ]) {
      expect(sysUserPageResult({ total: 2, rows: [ROW, bad] }, 0, 2)).toBeNull();
    }
  });

  it('wiring: getSysUserPage bỏ safeCount/lọc lặng, ném 502 tường minh', () => {
    const s = src('lib/baseapi.ts');
    expect(s).toContain('sysUserPageResult(resultPage, offset, safeRows)');
    expect(s).toContain("code: 'UPSTREAM_SHAPE'");
    expect(s).not.toContain('safeCount(');
    expect(s).not.toContain('SysUserVORowsSchema.nullable().optional()');
    // Caller giữ nguyên: trang chủ hiện total, probe reachable/rejected.
    expect(src('app/page.tsx')).toContain('getSysUserPage(1, 1, undefined, operator)');
    expect(src('app/api/connection-status/route.ts')).toContain(
      'getSysUserPage(1, 1, undefined, operator)',
    );
  });
});
