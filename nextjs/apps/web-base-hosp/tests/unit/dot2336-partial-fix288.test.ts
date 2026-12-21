import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema } from '@/lib/baseapi';

// dot-2336 (verify328 partial-fix288): web-base-hosp menu con
// BaseApiRowsSchema record long — dong {}/thieu danh tinh lot
// thanh "N muc menu" gia o page.tsx/connection-status va data
// rac o /api/menu. Mirror mobile dot-2335, spec .NET truc tiep:
// - SystemController.GetMenuListAsync/GetAppMenuListAsync
//   (HIS.BaseAPI/Controllers/SystemController.cs:43-52,61-72):
//   SUCCESS Data = list != null ? Adapt<List<SysModuleVO>>() :
//   null.
// - SysConfigDmnService.GetMenuList cs:180-245: default khi 0
//   module, null khi roleIdList null / vai tro khong co module
//   -> Data=null+SUCCESS la rong that, giu nullable->[];
//   validLimit loc zt=="1" (caller gui ValidLimit:true) nhung
//   zt='0' van la gia tri hop le cua cot, khong siet enum.
// - SysModuleVO 13 field string? (px int?); SysModuleEntity Id
//   PK + Name [Required] Nullable:False, IEntity zt [Required]
//   Nullable:False -> id/name/zt reqStr. OrganizeId [Required]
//   o IEntity nhung cot DB YES nullable, service query
//   OrganizeId==null (dung chung), VO comment null=dung chung,
//   probe read-only Sys_Module 58 dong: Id/Name/zt null/trang
//   0/58, OrganizeId null 45 + trang 1 -> field con lai
//   strictNullable (null/thieu/trang giu, sai kieu fail),
//   px Int32 nullable. Duong 401 JWT-gated khong doi.
const good = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Menu he thong',
  enName: null,
  code: null,
  appId: null,
  icon: null,
  urlAddress: '/sys',
  target: 'iframe',
  px: 1,
  description: null,
  zt: '1',
};

describe('dot-2336 web-base-hosp menu typed fail-closed (partial-fix288)', () => {
  it('Data=null/[] la rong that, dong du spec + zt=0 giu nguyen', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([good])).toEqual([good]);
    expect(BaseApiMenuRowsSchema.parse([{ ...good, zt: '0' }])).toEqual([
      { ...good, zt: '0' },
    ]);
  });

  it('dong {}/thieu/null/trang/sai kieu o id/name/zt fail-closed', () => {
    for (const bad of [
      {},
      { id: 'm1' },
      { name: 'Menu', zt: '1' },
      { id: 'm1', zt: '1' },
      { id: 'm1', name: 'Menu' },
      { ...good, id: null },
      { ...good, id: '  ' },
      { ...good, id: 5 },
      { ...good, name: null },
      { ...good, name: '' },
      { ...good, name: true },
      { ...good, zt: null },
      { ...good, zt: ' ' },
      { ...good, zt: 1 },
      null,
      5,
      'x',
      [1],
      true,
    ]) {
      expect(BaseApiMenuRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiMenuRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('field nullable that: null/thieu/trang giu, sai kieu fail', () => {
    const minimal = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([minimal])).toEqual([minimal]);
    expect(
      BaseApiMenuRowsSchema.parse([{ ...good, organizeId: '', parentId: ' ', px: null }]),
    ).toEqual([{ ...good, organizeId: '', parentId: ' ', px: null }]);
    for (const bad of [
      { ...good, organizeId: 5 },
      { ...good, parentId: {} },
      { ...good, enName: [] },
      { ...good, code: true },
      { ...good, appId: 1 },
      { ...good, icon: 1 },
      { ...good, urlAddress: 1 },
      { ...good, target: 1 },
      { ...good, description: 1 },
      { ...good, px: '1' },
      { ...good, px: 1.5 },
      { ...good, px: 2147483648 },
    ]) {
      expect(BaseApiMenuRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('payload ngoai mang/null fail, khong thanh rong gia', () => {
    for (const bad of [undefined, {}, 'x', 5, true]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller getMenuList/getAppMenuList khoa schema typed', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    const menuFn = src.slice(
      src.indexOf('export async function getMenuList'),
      src.indexOf('export async function getRegAppList'),
    );
    expect(menuFn).toContain('BaseApiMenuRowsSchema');
    const appMenuFn = src.slice(src.indexOf('export async function getAppMenuList'));
    expect(appMenuFn).toContain('BaseApiMenuRowsSchema');
  });
});
