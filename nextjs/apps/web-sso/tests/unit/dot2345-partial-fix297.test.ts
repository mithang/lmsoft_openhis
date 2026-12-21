import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema } from '@/lib/baseapi';

// dot-2345 (verify337 partial-fix297): web-sso menu con record
// long — mirror mobile dot-2335 / base-hosp 2336 / base-web
// 2337 / cis 2338 / emr 2339 / herp 2340 / mrms 2341 / mrqc
// 2342 / pds 2343 / sett 2344, nhung doi chieu caller/spec
// rieng web-sso truc tiep:
// - BA caller dung BaseApiMenuRowsSchema: getMenuList ->
//   POST /api/system/GetMenuList (JWT user, ValidLimit:true,
//   enrich BuildLoginStatusOpr) + getMenuListbyAppId -> POST
//   /api/System/GetMenuListbyAppId (ValidLimit tham so), ca
//   hai raw.map(normalizeMenuNode); getAppMenuList -> POST
//   /api/system/GetAppMenuList tra raw (probe, chua consumer).
//   normalizeMenuNode chi bat id/name la string (trang van
//   lot), zt optStr nuot thieu/null/so thanh chuoi, field phu
//   sai kieu thanh null lang — dong thieu danh tinh/zt van
//   thanh node menu + so muc gia o page/sso-index/menu routes.
// - SystemController.cs (HIS.BaseAPI) ca 3 endpoint SUCCESS
//   Data = list != null ? Adapt<List<SysModuleVO>>() : null
//   (cs:52 GetMenuList, cs:72 GetAppMenuList, cs:88
//   GetMenuListbyAppId); service tra null/default khi 0
//   module/vai tro khong co module -> Data=null genuine
//   empty, giu nullable->[]; zt='0' hop le theo cot, khong
//   siet enum. Duong 401/FAIL giu nguyen (api-client nem
//   truoc schema).
// - SysModuleVO (NewtouchHIS.Base.Domain.ValueObjects) 13
//   field string? (px int?); SysModuleEntity Id PK + Name
//   [Required], IEntity zt [Required] -> id/name/zt reqStr
//   non-blank. OrganizeId cot DB nullable (null = dung
//   chung), probe read-only Sys_Module 58 dong (ke thua
//   dot-2336): Id/Name/zt null/trang 0/58, OrganizeId null
//   45 + trang 1 -> 9 field con lai strictNullable
//   (null/thieu/trang giu, sai kieu fail), px Int32
//   nullable, passthrough.
// - BaseApiRowsSchema record long GIU nguyen cho
//   GetRegAppList (AuthAppVO khac shape, dot-2283/2287) —
//   chi menu typed, khong siet RegApp theo.
const good = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Quan tri he thong',
  enName: null,
  code: null,
  appId: 'His.SSO',
  icon: null,
  urlAddress: '/quan-tri',
  target: 'expand',
  px: 1,
  description: null,
  zt: '1',
};

describe('dot-2345 web-sso menu typed fail-closed (partial-fix297)', () => {
  it('Data=null/[] la rong that, dong du spec + zt=0 + passthrough giu nguyen', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([good])).toEqual([good]);
    expect(BaseApiMenuRowsSchema.parse([{ ...good, zt: '0' }])).toEqual([
      { ...good, zt: '0' },
    ]);
    const extra = { ...good, isOpenToOrg: true };
    expect(BaseApiMenuRowsSchema.parse([extra])).toEqual([extra]);
  });

  it('dong {}/thieu/null/trang/sai kieu o id/name/zt fail-closed', () => {
    for (const bad of [
      {},
      { id: 'm1' },
      { a: 1 },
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

  it('ca 3 caller menu khoa schema typed, RegApp giu record rieng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    expect(src).toContain("'/api/system/GetMenuList'");
    expect(src).toContain("'/api/System/GetMenuListbyAppId'");
    expect(src).toContain("'/api/system/GetAppMenuList'");
    expect(src.match(/BaseApiMenuRowsSchema,/g)).toHaveLength(2);
    expect(src).toContain('BaseApiMenuRowsSchema);');
    // GetRegAppList khong bi siet theo menu (AuthAppVO khac shape).
    const regApp = src.slice(
      src.indexOf('export async function getRegAppList'),
      src.indexOf('export async function getAppMenuList'),
    );
    expect(regApp).toContain('BaseApiRowsSchema,');
    expect(regApp).not.toContain('BaseApiMenuRowsSchema');
  });
});
