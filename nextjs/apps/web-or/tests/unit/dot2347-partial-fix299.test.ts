import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema } from '@/lib/baseapi';
import { dedupeMenuNodes, normalizeMenuNode } from '@/lib/menu';

// dot-2347 (verify339 partial-fix299): web-or menu con record
// long (residual verify338, ngoai danh sach ho menu mobile
// dot-2335..web-sample dot-2346 da typed), doi chieu
// caller/spec rieng web-or truc tiep:
// - HAI caller dung chung schema menu trong baseapi.ts:
//   (1) getMenuList -> POST /api/system/GetMenuList (JWT dich
//   vu dot-160, enrich role qua BuildLoginStatusOpr,
//   ValidLimit:true, khong normalize); consumer trang chu
//   allSettled + /api/connection-status chi doc .length ->
//   dong {}/thieu danh tinh-zt/sai kieu thanh "N muc menu"
//   gia. (2) getMenuListbyAppId -> POST
//   /api/System/GetMenuListbyAppId (JWT theo user dot-107,
//   MenuAppId=OR, ValidLimit:true) roi normalizeMenuNode +
//   dedupeMenuNodes; consumer /api/menu tra nodes/total,
//   RealMenu hien cay. normalizeMenuNode chi bat id/name la
//   string (trang lot), zt optStr nuot sai kieu thanh null
//   roi dedupe coi zt vang mat la giu node -> dong thieu zt/
//   sai kieu van thanh node gia; px optNum nuot sai kieu.
// - SystemController.cs (HIS.BaseAPI) GetMenuList cs:43-52 +
//   GetMenuListbyAppId cs:74-84 deu SUCCESS Data = list !=
//   null ? Adapt<List<SysModuleVO>> : null; service
//   SysConfigDmnService GetMenuList cs:180-249 tra
//   null/default khi 0 module / roleIdList null / vai tro
//   khong co module, GetMenuListbyAppId cs:52-86 tra null
//   khi query rong -> Data=null genuine empty ca hai duong,
//   giu nullable->[] (ban record long cu khong nullable nen
//   Data=null nem loi gia). zt='0' hop le theo cot, khong
//   siet enum (dedupe dot-1768 loc zt!=1 o duong byAppId
//   giu nguyen). Duong FAIL/401 giu nguyen (api-client nem
//   truoc schema).
// - SysModuleVO (NewtouchHIS.Base.Domain.ValueObjects.
//   SysManage) 13 field string? (px int?); SysModuleEntity
//   Id PK + Name [Required], IEntity zt [Required] ->
//   id/name/zt reqStr non-blank. OrganizeId cot DB nullable
//   (null = dung chung), probe read-only Sys_Module 58 dong
//   (ke thua dot-2336): Id/Name/zt null/trang 0/58,
//   OrganizeId null 45 + trang 1 -> 9 field con lai
//   strictNullable (null/thieu/trang giu, sai kieu fail),
//   px Int32 nullable, passthrough.
const good = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Phau thuat',
  enName: null,
  code: null,
  appId: 'OR',
  icon: null,
  urlAddress: '/phau-thuat',
  target: 'expand',
  px: 1,
  description: null,
  zt: '1',
};

describe('dot-2347 web-or menu typed fail-closed (partial-fix299)', () => {
  it('Data=null/[] la rong that, dong du spec + zt=0 + passthrough giu nguyen', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([good])).toEqual([good]);
    expect(BaseApiMenuRowsSchema.parse([{ ...good, zt: '0' }])).toEqual([
      { ...good, zt: '0' },
    ]);
    const extra = { ...good, isOpenToOrg: true };
    expect(BaseApiMenuRowsSchema.parse([extra])).toEqual([extra]);
    // Duong byAppId: normalize + dedupe tren dong da typed giu
    // node that, zt='0' bi dedupe loc nhu cu (dot-1768).
    const nodes = BaseApiMenuRowsSchema.parse([good, { ...good, id: 'm2', zt: '0' }]);
    expect(dedupeMenuNodes(nodes.map(normalizeMenuNode)).map((n) => n.id)).toEqual(['m1']);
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

  it('hai caller menu khoa schema typed, khong con record long', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).toContain('.array(SysModuleRowSchema)');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    const menuFn = src.slice(
      src.indexOf('export async function getMenuList('),
      src.indexOf('export async function getMenuListbyAppId'),
    );
    expect(menuFn).toContain(
      "'/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth",
    );
    expect(menuFn).not.toContain('BaseApiRowsSchema');
    const byAppFn = src.slice(
      src.indexOf('export async function getMenuListbyAppId'),
      src.indexOf('export async function getRegAppList'),
    );
    expect(byAppFn).toContain('BaseApiMenuRowsSchema,');
    expect(byAppFn).not.toContain('BaseApiRowsSchema');
    expect(byAppFn).toContain('dedupeMenuNodes(raw.map(normalizeMenuNode))');
    // Dinh nghia + 2 cho goi menu; BaseApiRowsSchema con cho
    // GetRegAppList/GetItemDetailsList (residual rieng).
    expect(src.match(/BaseApiMenuRowsSchema/g)).toHaveLength(3);
  });
});
