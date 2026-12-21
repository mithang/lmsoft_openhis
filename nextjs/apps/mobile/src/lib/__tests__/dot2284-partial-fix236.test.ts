import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SysUserSvcPageSchema, SysUserVORowsSchema } from '../base-api';

// dot-2284 (verify276 partial-fix236): probeSysUserPage mobile
// còn rows BaseApiRowsSchema.nullable().optional() + lọc dòng
// rác lặng nên rows=null/thiếu/dòng {} thành probe ok giả.
// Spec .NET: SysUserController.cs:28-31 SUCCESS vô điều kiện
// PageResponseRow<List<SysUserVO>>; SysUserDmnService.cs:24,
// 56-78 LEFT JOIN + new SysUserVO qua BaseDmnService.cs:
// 276-285,367-374 nên rows luôn đúng slice, rỗng thật
// []+total 0 / trang vượt cuối []+total>0 hợp lệ. Danh tính
// id/topOrganizeId/account [Required] (SysUserVEntity.cs:
// 19-20,25-26,31-32); field LEFT JOIN/nullable giữ null.
// Khác web: mobile probe cố định offset 0/limit 5, caller
// connection.ts runProbe bắt lỗi thành blocked/error.
const good = {
  id: 'u1',
  topOrganizeId: 'o1',
  account: '000000',
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  organizeId: null,
  organizeName: null,
  zt: null,
  languageType: null,
  locked: null,
};

describe('dot-2284 mobile probeSysUserPage fail-closed (partial-fix236)', () => {
  it('rỗng thật, trang probe 0/5, trang cuối lẻ, vượt cuối giữ nguyên', () => {
    expect(SysUserSvcPageSchema(0, 5).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    const page = SysUserSvcPageSchema(0, 5).parse({ total: 7, rows: [good, good, good, good, good] });
    expect(page.total).toBe(7);
    expect(page.rows[0]).toMatchObject({ account: '000000', gh: null, zt: null, locked: null });
    // offset 6/limit 2 -> pageIndex 4, start 6, còn 1 dòng.
    expect(SysUserSvcPageSchema(6, 2).safeParse({ total: 7, rows: [good] }).success).toBe(true);
    // offset không căn limit: offset 5/limit 2 -> pageIndex 3, start 4, đủ 2.
    expect(SysUserSvcPageSchema(5, 2).safeParse({ total: 7, rows: [good, good] }).success).toBe(true);
    expect(SysUserSvcPageSchema(20, 10).safeParse({ total: 7, rows: [] }).success).toBe(true);
  });

  it('rows null/thiếu/non-array/dòng rác fail kể cả total=0', () => {
    const schema = SysUserSvcPageSchema(0, 5);
    for (const bad of [
      { total: 0, rows: null },
      { total: 0 },
      { total: 7, rows: null },
      { total: 1, rows: good },
      { total: 1, rows: 'x' },
      { total: 1, rows: [null] },
      { total: 1, rows: [{}] },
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
        SysUserSvcPageSchema(0, 5).safeParse({ total: 1, rows: [badRow] }).success,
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
    const schema = SysUserSvcPageSchema(0, 5);
    for (const bad of [
      { total: -1, rows: [] },
      { total: 1.5, rows: [good] },
      { total: '7', rows: [good] },
      { total: Number.MAX_SAFE_INTEGER + 1, rows: [good, good, good, good, good] },
      { total: Infinity, rows: [good] },
      { rows: [] },
      { total: 7, rows: [good] },
      { total: 2, rows: [good, good, good] },
      { total: 0, rows: [good] },
      { total: 1, rows: [] },
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
    expect(SysUserSvcPageSchema(-1, 5).safeParse({ total: 0, rows: [] }).success).toBe(false);
    expect(SysUserSvcPageSchema(0, 0).safeParse({ total: 0, rows: [] }).success).toBe(false);
    expect(
      SysUserSvcPageSchema(Number.MAX_SAFE_INTEGER + 1, 5).safeParse({ total: 0, rows: [] }).success,
    ).toBe(false);
  });

  it('probeSysUserPage dùng schema đúng cửa sổ 0/5, không nullable/optional sót', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    const fn = src.slice(src.indexOf('export async function probeSysUserPage'));
    expect(fn).toContain('SysUserSvcPageSchema(0, 5)');
    expect(fn).not.toContain('nullable()');
    expect(fn).not.toContain('optional()');
    // dot-2286: BaseApiRowsSchema.nullable() nay chỉ còn ở
    // BaseApiMenuRowsSchema (menu null là rỗng thật theo spec),
    // không phải rows của probeSysUserPage.
    expect(src).not.toContain('rows: BaseApiRowsSchema');
  });
});
