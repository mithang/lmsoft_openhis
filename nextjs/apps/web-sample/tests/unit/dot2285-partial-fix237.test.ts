import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysUserSvcPageSchema, SysUserVORowsSchema } from '@/lib/baseapi';

// dot-2285 (verify277 partial-fix237): getSysUserPage web-sample
// còn rows nullable/optional + lọc dòng rác lặng + danh tính
// trắng lọt + total chưa safe-int/slice (mẫu đã merge web-or
// dot-2261..web-sett dot-2281, mobile dot-2284). Spec .NET trực
// tiếp: SysUserController.GetPagintionUserListAsync
// (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/SysUserController.cs:
// 28-31) SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>;
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// .../SysUser/SysUserDmnService.cs:24,56-78) qua
// GetJoinOrderbyPageList (BaseDmnService.cs:276-285,
// PageIndexOffset cs:367-374) nên rows luôn List đúng slice,
// rỗng thật []+total 0 / trang vượt cuối []+total>0 hợp lệ,
// null/thiếu là upstream hỏng. Danh tính id/topOrganizeId/account
// [Required] (SysUserVEntity.cs:19-20,25-26,31-32) từ bảng chính
// a (cs:60-62); field LEFT JOIN/nullable (gh, name,
// departmentCode, departmentName, organizeId, organizeName, zt,
// languageType, locked) null hợp lệ giữ nguyên. Khác mobile
// (probe cố định 0/5) và web-sett (sanitize trong svc):
// web-sample caller /api/users kẹp page>=1, rows 1..50, trang chủ
// gọi cố định (1, 1); getSysUserPage không sanitize, page/rows
// hỏng ném ở OLPaginationSchema — factory nhận req.offset/limit.
const good = {
  id: 'u1',
  topOrganizeId: 'o1',
  account: '000000',
  organizeId: null,
  organizeName: null,
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  zt: null,
  languageType: null,
  locked: null,
};

describe('dot-2285 web-sample baseapi SysUser page fail-closed (partial-fix237)', () => {
  it('rỗng thật, trang đầy, trang cuối lẻ, trang vượt cuối giữ nguyên', () => {
    expect(SysUserSvcPageSchema(0, 10).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    const page = SysUserSvcPageSchema(0, 1).parse({ total: 7, rows: [good] });
    expect(page.rows[0]).toMatchObject({ account: '000000', gh: null, zt: null, locked: null });
    // /api/users trang 2, rows 50: offset 50/limit 50, total 51 -> 1 dòng.
    expect(SysUserSvcPageSchema(50, 50).safeParse({ total: 51, rows: [good] }).success).toBe(true);
    // offset không căn limit: offset 5/limit 2 -> pageIndex 3, start 4, đủ 2.
    expect(SysUserSvcPageSchema(5, 2).safeParse({ total: 7, rows: [good, good] }).success).toBe(true);
    // Trang vượt cuối: [] + total > 0 hợp lệ.
    expect(SysUserSvcPageSchema(100, 50).safeParse({ total: 7, rows: [] }).success).toBe(true);
  });

  it('rows null/thiếu/non-array/dòng rác fail kể cả total=0', () => {
    const schema = SysUserSvcPageSchema(0, 10);
    for (const bad of [
      { total: 0, rows: null },
      { total: 0 },
      { total: 7, rows: null },
      { total: 1, rows: good },
      { total: 1, rows: 'x' },
      { total: 1, rows: [null] },
      { total: 1, rows: [{}] },
      // Dòng rác thừa ngoài slice không được lọc lặng thành đủ slice.
      { total: 1, rows: [good, {}] },
      null,
      undefined,
      [],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('danh tính trắng/thiếu/sai kiểu fail, nullable hợp lệ giữ null', () => {
    for (const badRow of [
      { ...good, id: '' },
      { ...good, id: '   ' },
      { ...good, topOrganizeId: ' ' },
      { ...good, account: '' },
      { topOrganizeId: 'o1', account: '000000' },
      { id: 'u1', account: '000000' },
      { id: 'u1', topOrganizeId: 'o1' },
      { ...good, account: 0 },
      { ...good, id: null },
      null,
      'x',
      [good],
    ]) {
      expect(SysUserVORowsSchema.safeParse([badRow]).success).toBe(false);
      expect(
        SysUserSvcPageSchema(0, 10).safeParse({ total: 1, rows: [badRow] }).success,
      ).toBe(false);
    }
    expect(SysUserVORowsSchema.parse([good])[0]).toMatchObject({
      id: 'u1',
      gh: null,
      departmentName: null,
      languageType: null,
    });
  });

  it('total lệch spec và slice lệch total fail-closed', () => {
    const schema = SysUserSvcPageSchema(0, 10);
    for (const bad of [
      { total: -1, rows: [] },
      { total: 1.5, rows: [good] },
      { total: '7', rows: [good] },
      { total: Number.MAX_SAFE_INTEGER + 1, rows: [good] },
      { total: Infinity, rows: [good] },
      { rows: [] },
      { total: 7, rows: [good] },
      { total: 2, rows: [good, good, good] },
      { total: 0, rows: [good] },
      { total: 1, rows: [] },
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
    expect(SysUserSvcPageSchema(-1, 10).safeParse({ total: 0, rows: [] }).success).toBe(false);
    expect(SysUserSvcPageSchema(0, 0).safeParse({ total: 0, rows: [] }).success).toBe(false);
    expect(
      SysUserSvcPageSchema(Number.MAX_SAFE_INTEGER + 1, 10).safeParse({ total: 0, rows: [] })
        .success,
    ).toBe(false);
  });

  it('getSysUserPage dùng schema đúng cửa sổ req, không nullable/optional sót', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    const fn = src.slice(src.indexOf('export async function getSysUserPage'));
    const body = fn.slice(0, fn.indexOf('export async function getMenuList'));
    expect(body).toContain('SysUserSvcPageSchema(req.offset, req.limit)');
    expect(body).not.toContain('nullable()');
    expect(body).not.toContain('optional()');
    const route = readFileSync(join(process.cwd(), 'src/app/api/users/route.ts'), 'utf8');
    expect(route).toContain('rows: data.rows,');
    expect(route).not.toContain('data.rows ?? []');
  });
});
