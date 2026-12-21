import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysUserSvcPageSchema, SysUserVORowsSchema } from '@/lib/baseapi';

// dot-2281 (verify273 partial-fix233): bản sao svc getSysUserPage
// trong baseapi.ts web-sett còn rows .nullable().optional() + danh
// tính z.string() trắng lọt + total chưa safe-int + không kiểm
// slice (mẫu đã đóng web-or dot-2261, web-cis dot-2262, web-emr
// dot-2263, web-base-web dot-2276, web-herp dot-2277, web-mrms
// dot-2278, web-mrqc dot-2279, web-pds dot-2280; đường user-token
// users.ts web-sett đã strict dot-2252). Spec .NET trực tiếp:
// SysUserController.GetPagintionUserListAsync
// (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/SysUserController.cs:
// 28-31) SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>;
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// .../SysUser/SysUserDmnService.cs:24,56-78) qua
// GetJoinOrderbyPageList (BaseDmnService.cs:276-285,
// PageIndexOffset cs:367-374) nên rows luôn List đúng slice, rỗng
// thật []+total 0 / trang vượt cuối []+total>0 hợp lệ, null/thiếu
// là upstream hỏng. Danh tính id/topOrganizeId/account [Required]
// (SysUserVEntity.cs:19-20,25-26,31-32) từ bảng chính a
// (cs:60-62); field LEFT JOIN/nullable (gh, name, departmentCode,
// departmentName, organizeId, organizeName, zt, languageType,
// locked) null hợp lệ giữ nguyên, không siết ngoài spec. Caller
// web-sett chỉ gọi cố định (1, 1, undefined, operator) ở trang chủ
// (đếm total) + /api/connection-status (probe object). Khác
// web-pds/web-or: web-sett sanitize request dot-1651 (safePage
// fallback 1, safeRows fallback 20 trần 100, keyword trim) trước
// OLPaginationSchema nên factory nhận req.offset/req.limit đã
// parse — đúng cửa sổ sanitize thực gửi, semantics request giữ
// nguyên.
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

describe('dot-2281 web-sett baseapi SysUser svc page fail-closed (partial-fix233)', () => {
  it('rỗng thật, trang đầy, trang cuối lẻ, trang vượt cuối giữ nguyên', () => {
    expect(SysUserSvcPageSchema(0, 1).parse({ total: 0, rows: [] }))
      .toEqual({ total: 0, rows: [] });
    const page = SysUserSvcPageSchema(0, 1).parse({ total: 7, rows: [good] });
    expect(page.total).toBe(7);
    expect(page.rows[0]).toMatchObject({
      account: '000000', gh: null, organizeId: null, organizeName: null, zt: null, locked: null,
    });
    // offset 6/limit 2 -> pageIndex 4, start 6, còn 1 dòng.
    expect(SysUserSvcPageSchema(6, 2).safeParse({ total: 7, rows: [good] }).success).toBe(true);
    // offset không căn limit: offset 5/limit 2 -> pageIndex 3, start 4, đủ 2.
    expect(SysUserSvcPageSchema(5, 2).safeParse({ total: 7, rows: [good, good] }).success).toBe(true);
    // Trang vượt cuối: [] + total>0 hợp lệ.
    expect(SysUserSvcPageSchema(20, 10).safeParse({ total: 7, rows: [] }).success).toBe(true);
  });

  it('rows null/thiếu/non-array fail kể cả total=0, không rỗng giả', () => {
    const schema = SysUserSvcPageSchema(0, 1);
    for (const bad of [
      { total: 0, rows: null },
      { total: 0 },
      { total: 7, rows: null },
      { total: 7 },
      { total: 1, rows: good },
      { total: 1, rows: 'x' },
      null,
      undefined,
      [],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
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
      expect(SysUserVORowsSchema.safeParse([badRow]).success, JSON.stringify(badRow)).toBe(false);
      expect(
        SysUserSvcPageSchema(0, 1).safeParse({ total: 1, rows: [badRow] }).success,
        JSON.stringify(badRow),
      ).toBe(false);
    }
    expect(SysUserVORowsSchema.parse([good])[0]).toMatchObject({
      id: 'u1', gh: null, departmentName: null, languageType: null,
    });
  });

  it('total lệch spec và slice lệch total fail-closed', () => {
    const schema = SysUserSvcPageSchema(0, 2);
    for (const bad of [
      { total: -1, rows: [] },
      { total: 1.5, rows: [good] },
      { total: '7', rows: [good, good] },
      { total: Number.MAX_SAFE_INTEGER + 1, rows: [good, good] },
      { total: Infinity, rows: [good, good] },
      { rows: [] },
      // Slice ngắn/thừa so với total ở cửa sổ đã gửi.
      { total: 7, rows: [good] },
      { total: 7, rows: [good, good, good] },
      { total: 0, rows: [good] },
      { total: 1, rows: [] },
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // Cửa sổ hỏng không đoán: offset/limit ngoài safe-int fail.
    expect(SysUserSvcPageSchema(-1, 1).safeParse({ total: 0, rows: [] }).success).toBe(false);
    expect(SysUserSvcPageSchema(0, 0).safeParse({ total: 0, rows: [] }).success).toBe(false);
    expect(
      SysUserSvcPageSchema(Number.MAX_SAFE_INTEGER + 1, 1)
        .safeParse({ total: 0, rows: [] }).success,
    ).toBe(false);
  });

  it('getSysUserPage dùng schema svc đúng cửa sổ đã sanitize, không nullable/optional sót', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    const fn = src.slice(
      src.indexOf('export async function getSysUserPage'),
      src.indexOf('export async function getMenuList'),
    );
    // Semantics request dot-1651 riêng web-sett giữ nguyên.
    expect(fn).toContain('const safePage = Number.isInteger(page) && page >= 1 ? page : 1;');
    expect(fn).toContain('const safeRows = Number.isInteger(rows) && rows >= 1 ? Math.min(100, rows) : 20;');
    expect(fn).toContain('SysUserSvcPageSchema(req.offset, req.limit)');
    expect(fn).not.toContain('nullable()');
    expect(fn).not.toContain('optional()');
    expect(src).not.toContain('SysUserVORowsSchema.nullable()');
  });
});
