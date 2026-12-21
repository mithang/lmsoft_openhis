import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  BaseApiRegAppRowsSchema,
  SysUserSvcPageSchema,
} from '@/lib/baseapi';
import { normalizeSysUser } from '@/lib/menu-admin';

// dot-2287 (verify279 partial-fix239): residual field-level/slice
// SysUserVO + strict-record web-sso (verify275/276 ghi con lai).
// Spec .NET truc tiep:
// - GetSysUserPage SysUserController.cs:28-31 SUCCESS vo dieu kien
//   BusResult<PageResponseRow<List<SysUserVO>>>;
//   SysUserDmnService.cs:24,56-78 dung new SysUserVO qua
//   GetJoinOrderbyPageList (BaseDmnService.cs:276-285,
//   PageIndexOffset cs:367-374) nen rows luon List dung slice,
//   rong that []+total 0 / trang vuot cuoi []+total>0 hop le.
//   Danh tinh id/topOrganizeId/account [Required]
//   (SysUserVEntity.cs:19-20,25-26,31-32) tu bang chinh a
//   (cs:60-62); field LEFT JOIN/nullable (gh, name,
//   departmentCode, departmentName, organizeId, organizeName, zt,
//   languageType, locked) null hop le giu nguyen, normalizeSysUser
//   van loai userPassword/userSecretkey.
// - Menu SystemController.cs:45-52/61-72/81-88 Data=null+SUCCESS
//   la rong that (chi menu nullable->[]); GetRegAppList
//   cs:148-151 luon List. Phan tu List<SysModuleVO>/
//   List<AuthAppVO> luon object VO: dong rac fail-closed thay
//   loc lang dot-2116.
// Caller web-sso: route quan-tri kep page>=1, rows 1..50; trang
// chu/connection-status goi (1,1), trang nguoi dung (1,5);
// getSysUserPage khong sanitize, page/rows hong nem o
// OLPaginationSchema — factory nhan req.offset/limit thuc gui.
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
  userPassword: null,
  userSecretkey: null,
};

describe('dot-2287 web-sso SysUser slice + strict-record (partial-fix239)', () => {
  it('rong that, trang day, trang cuoi le, trang vuot cuoi giu nguyen', () => {
    expect(SysUserSvcPageSchema(0, 5).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    const page = SysUserSvcPageSchema(0, 1).parse({ total: 6, rows: [good] });
    expect(page.rows[0]).toMatchObject({ account: '000000', gh: null, zt: null, locked: null });
    // Trang nguoi dung mac dinh 5/trang, total 6: trang 2 offset 5 -> 1 dong.
    expect(SysUserSvcPageSchema(5, 5).safeParse({ total: 6, rows: [good] }).success).toBe(true);
    // offset khong can limit: offset 5/limit 2 -> pageIndex 3, start 4, du 2.
    expect(SysUserSvcPageSchema(5, 2).safeParse({ total: 7, rows: [good, good] }).success).toBe(true);
    // Trang vuot cuoi: [] + total > 0 hop le.
    expect(SysUserSvcPageSchema(100, 50).safeParse({ total: 6, rows: [] }).success).toBe(true);
    // normalize van loai mat khau/secretkey khoi dong tra browser.
    const row = normalizeSysUser(page.rows[0]);
    expect(row).toMatchObject({ id: 'u1', account: '000000', topOrganizeId: 'o1' });
    expect(row).not.toHaveProperty('userPassword');
    expect(row).not.toHaveProperty('userSecretkey');
  });

  it('rows null/thieu/non-array/dong rac fail ke ca total=0', () => {
    const schema = SysUserSvcPageSchema(0, 5);
    for (const bad of [
      { total: 0, rows: null },
      { total: 0 },
      { total: 6, rows: null },
      { total: 1, rows: good },
      { total: 1, rows: 'x' },
      { total: 1, rows: [null] },
      { total: 1, rows: [{}] },
      { total: 1, rows: [good, {}] },
      null,
      undefined,
      [],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('danh tinh trang/thieu/sai kieu fail, nullable hop le giu null', () => {
    for (const badRow of [
      { ...good, id: '' },
      { ...good, id: '   ' },
      { ...good, topOrganizeId: null },
      { ...good, topOrganizeId: ' ' },
      { ...good, account: '' },
      { ...good, account: 5 },
      { topOrganizeId: 'o1', account: '000000' },
    ]) {
      expect(SysUserSvcPageSchema(0, 5).safeParse({ total: 1, rows: [badRow] }).success).toBe(false);
    }
    const parsed = SysUserSvcPageSchema(0, 5).parse({ total: 1, rows: [good] });
    expect(parsed.rows[0]).toMatchObject({
      gh: null,
      name: null,
      departmentCode: null,
      departmentName: null,
      zt: null,
      languageType: null,
      locked: null,
    });
  });

  it('total rac + slice lech + offset/limit hong fail', () => {
    for (const badTotal of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '6', null]) {
      expect(
        SysUserSvcPageSchema(0, 5).safeParse({ total: badTotal, rows: [] }).success,
      ).toBe(false);
    }
    // Thieu dong so voi total, thua dong ngoai slice, total 0 ma co dong.
    expect(SysUserSvcPageSchema(0, 5).safeParse({ total: 6, rows: [good] }).success).toBe(false);
    expect(
      SysUserSvcPageSchema(0, 1).safeParse({ total: 6, rows: [good, good] }).success,
    ).toBe(false);
    expect(SysUserSvcPageSchema(0, 5).safeParse({ total: 0, rows: [good] }).success).toBe(false);
    for (const [offset, limit] of [[-1, 5], [0, 0], [0.5, 5], [0, 2.5]] as const) {
      expect(SysUserSvcPageSchema(offset, limit).safeParse({ total: 0, rows: [] }).success).toBe(false);
    }
  });

  it('strict-record menu/RegApp: menu null rong that, dong rac fail toan bo', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2345: bo sung zt [Required]; thieu zt fail-closed.
    expect(BaseApiMenuRowsSchema.parse([{ id: 'm1', name: 'Menu', zt: '1' }]))
      .toEqual([{ id: 'm1', name: 'Menu', zt: '1' }]);
    expect(BaseApiMenuRowsSchema.safeParse([{ id: 'm1', name: 'Menu' }]).success).toBe(false);
    // dot-2359: RegApp typed AuthAppVO 6/6, khong con record long.
    const goodApp = { authId: 'a1', appId: 'His.SSO', appName: 'SSO', domain: '', host: '', authType: 1 };
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([goodApp])).toEqual([goodApp]);
    expect(BaseApiRegAppRowsSchema.safeParse(null).success).toBe(false);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(BaseApiMenuRowsSchema.safeParse([{ id: 'm1', name: 'Menu', zt: '1' }, junk]).success).toBe(false);
      expect(BaseApiRegAppRowsSchema.safeParse([{ appId: 'a1' }, junk]).success).toBe(false);
    }
  });

  it('source: getSysUserPage khoa cua so req, khong loc lang rows', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('BaseApiRowsSchema'); // dot-2359 go record long
    expect(src).toContain('export const BaseApiRegAppRowsSchema = z.array(AuthAppRowSchema);');
    expect(src).toContain('SysUserSvcPageSchema(req.offset, req.limit)');
    expect(src).not.toContain('rows: BaseApiRowsSchema');
    const fn = src.slice(
      src.indexOf('export async function getSysUserPage'),
      src.indexOf('export async function getMenuList('),
    );
    expect(fn).not.toContain('?? []');
    expect(fn).toContain('res.rows.map(normalizeSysUser)');
  });
});
