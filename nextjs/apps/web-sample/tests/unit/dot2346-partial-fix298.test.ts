import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema } from '@/lib/baseapi';

// dot-2346 (verify338 partial-fix298): web-sample menu con
// record long — portal cuoi ho menu (mobile dot-2335,
// web-base-hosp 2336, web-base-web 2337, web-cis 2338,
// web-emr 2339, web-herp 2340, web-mrms 2341, web-mrqc 2342,
// web-pds 2343, web-sett 2344, web-sso 2345 da typed), doi
// chieu caller/spec rieng web-sample truc tiep:
// - MOT caller duy nhat dung BaseApiMenuRowsSchema:
//   getMenuList -> POST /api/system/GetMenuList
//   (ValidLimit:true, khong normalize/enrich). Consumer:
//   trang chu allSettled chi doc menuRes.value.length,
//   /api/menu tra raw {ok:true,data:menu} — khong guard
//   field nao o ca hai, nen dong {}/thieu danh tinh-zt/
//   sai kieu thanh "N muc" gia + ok data rac.
// - SystemController.cs (HIS.BaseAPI) GetMenuList cs:45-52
//   SUCCESS Data = list != null ? Adapt<List<SysModuleVO>>
//   : null; service SysConfigDmnService.GetMenuList
//   (cs:180-249) tra null/default khi 0 module hop le /
//   roleIdList null / vai tro khong co module -> Data=null
//   genuine empty, giu nullable->[]; zt='0' hop le theo
//   cot, khong siet enum. Duong FAIL/401 giu nguyen
//   (api-client nem truoc schema).
// - SysModuleVO (NewtouchHIS.Base.Domain.ValueObjects)
//   13 field string? (px int?); SysModuleEntity Id PK +
//   Name [Required], IEntity zt [Required] -> id/name/zt
//   reqStr non-blank. OrganizeId cot DB nullable (null =
//   dung chung), probe read-only Sys_Module 58 dong (ke
//   thua dot-2336): Id/Name/zt null/trang 0/58, OrganizeId
//   null 45 + trang 1 -> 9 field con lai strictNullable
//   (null/thieu/trang giu, sai kieu fail), px Int32
//   nullable, passthrough.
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

describe('dot-2346 web-sample menu typed fail-closed (partial-fix298)', () => {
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

  it('caller menu duy nhat khoa schema typed, khong con record long', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).toContain('.array(SysModuleRowSchema)');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    expect(src).toContain(
      "'/api/system/GetMenuList', envelope(req), BaseApiMenuRowsSchema",
    );
    expect(src.match(/BaseApiMenuRowsSchema/g)).toHaveLength(2);
  });
});
