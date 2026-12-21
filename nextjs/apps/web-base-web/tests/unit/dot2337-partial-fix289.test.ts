import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema } from '@/lib/baseapi';

// dot-2337 (verify329 partial-fix289): web-base-web menu còn
// BaseApiRowsSchema record lỏng — dòng {}/thiếu danh tính lọt
// thành "N mục menu" giả ở page.tsx/connection-status và data
// rác ở /api/menu (dedupe id). Mirror web-base-hosp dot-2336 /
// mobile dot-2335, spec .NET trực tiếp cho caller riêng base-web:
// - getMenuList -> POST /api/system/GetMenuList (JWT dịch vụ,
//   ValidLimit:true), getAppMenuList -> POST
//   /api/system/GetAppMenuList (ValidLimit:true, không header
//   auth — đường 401 giữ nguyên, vòng này không đổi caller).
// - SystemController.GetMenuListAsync/GetAppMenuListAsync
//   (HIS.BaseAPI/Controllers/SystemController.cs:43-52,61-72):
//   SUCCESS Data = list != null ? Adapt<List<SysModuleVO>>() :
//   null.
// - SysConfigDmnService.GetMenuList (overload org cs:180-245,
//   overload appId cs:~98-172): default khi 0 module, null khi
//   roleIdList null / vai trò không có module -> Data=null+
//   SUCCESS là rỗng thật, giữ nullable->[]; validLimit lọc
//   zt=="1" nhưng zt='0' vẫn là giá trị hợp lệ của cột, không
//   siết enum.
// - SysModuleVO 13 field string? (px int?); SysModuleEntity Id
//   PK + Name [Required] Nullable:False, IEntity zt [Required]
//   Nullable:False -> id/name/zt reqStr. OrganizeId [Required]
//   ở IEntity nhưng cột DB YES nullable, service query
//   OrganizeId==null (dùng chung), VO comment null=dùng chung,
//   probe read-only Sys_Module 58 dòng (kế thừa dot-2336):
//   Id/Name/zt null/trắng 0/58, OrganizeId null 45 + trắng 1
//   -> field còn lại strictNullable (null/thiếu/trắng giữ, sai
//   kiểu fail), px Int32 nullable.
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

describe('dot-2337 web-base-web menu typed fail-closed (partial-fix289)', () => {
  it('Data=null/[] là rỗng thật, dòng đủ spec + zt=0 giữ nguyên', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([good])).toEqual([good]);
    expect(BaseApiMenuRowsSchema.parse([{ ...good, zt: '0' }])).toEqual([
      { ...good, zt: '0' },
    ]);
  });

  it('dòng {}/thiếu/null/trắng/sai kiểu ở id/name/zt fail-closed', () => {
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

  it('field nullable thật: null/thiếu/trắng giữ, sai kiểu fail', () => {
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

  it('payload ngoài mảng/null fail, không thành rỗng giả', () => {
    for (const bad of [undefined, {}, 'x', 5, true]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller getMenuList/getAppMenuList khóa schema typed', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    const menuFn = src.slice(
      src.indexOf('export async function getMenuList'),
      src.indexOf('export async function getRegAppList'),
    );
    expect(menuFn).toContain(
      "post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth)",
    );
    const appMenuFn = src.slice(src.indexOf('export async function getAppMenuList'));
    expect(appMenuFn).toContain("'/api/system/GetAppMenuList'");
    expect(appMenuFn).toContain('BaseApiMenuRowsSchema');
  });
});
