import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiItemDetailsRowsSchema } from '@/lib/baseapi';

// dot-2349 (verify341 partial-fix301): web-or GetItemDetailsList
// con record long (residual verify340), doi chieu spec .NET truc
// tiep rieng endpoint nay:
// - Caller duy nhat fetchItemDetailsGroups (JWT dich vu dot-160,
//   org session, khong fallback demo) -> POST
//   /api/system/GetItemDetailsList; consumer getCqfsDictionary/
//   getRelativeTypeDictionary qua extract* loc lang nhom/muc
//   thieu Code/Name/zt -> route dictionary 200 data thieu/rong
//   gia, FE ghi "chua xac minh" oan. Reject nem BAD_SCHEMA ->
//   route 502 san co, FE giu ma goc; 401 session/upstream giu
//   nguyen (route check truoc, api-client nem truoc schema).
// - SystemController.cs GetItemDetailsListAsync cs:97-107:
//   OrganizeId trang -> FAIL, con lai SUCCESS Data=list;
//   SysConfigDmnService.GetItemDetailsList cs:256-275: itemdata
//   SysItemsEntity zt='1', itemdetaildata SysItemsDetailEntity
//   zt='1' + OrganizeId in {'*',orgId}, projection
//   {Type=k.Code, Items=(...{Name,Code,zt}).ToList()}.ToList()
//   .Adapt<List<SysItemExtendVO>>() -> rong that [], Data=null
//   KHONG genuine empty, Items luon mang (nhom 0 muc = []).
// - SysItemExtendVO Type string non-nullable, Items
//   List<SysItemDetailVO>? (service luon gan List);
//   SysItemDetailVO Name/Code/zt string? chi la kieu chua.
//   Entity nguon: SysItemsEntity.Code [Required] string
//   Nullable:False; SysItemsDetailEntity Name/Code [Required]
//   string Nullable:False; zt IEntity [Required] + loc zt='1'.
//   Probe SELECT read-only 2026-12-22 NewtouchHIS_Base.dbo:
//   Sys_Items 73 dong/72 zt='1', Code null/trang 0/72, 6 Code
//   trailing-space (khoa he thong, giu nguyen van); cot dbo
//   Code/Name/zt NOT NULL. Sys_ItemsDetail 507/460 zt='1',
//   Name/Code/zt null/trang 0/460; cot Name/Code/zt NOT NULL;
//   3 nhom zt='1' khong muc nao (items [] that). Nen type/name/
//   code/zt reqStr non-blank (trailing-space giu, khong trim
//   gia tri), zt khong siet literal '1' (mau dot-2229, extract
//   giu loc zt), items mang bat buoc, passthrough. Record long
//   BaseApiRowsSchema het caller cuoi cung -> go dinh nghia.
const good = {
  type: 'cqfs',
  items: [{ name: 'Ra khu', code: '1', zt: '1' }],
};

describe('dot-2349 web-or GetItemDetailsList typed fail-closed (partial-fix301)', () => {
  it('rong that [] + nhom du spec/items []/type trailing-space/passthrough giu nguyen', () => {
    expect(BaseApiItemDetailsRowsSchema.parse([])).toEqual([]);
    expect(BaseApiItemDetailsRowsSchema.parse([good])).toEqual([good]);
    const emptyGroup = { type: 'RelativeType', items: [] };
    expect(BaseApiItemDetailsRowsSchema.parse([emptyGroup])).toEqual([emptyGroup]);
    const trailing = { type: 'YB_DLBM ', items: [{ name: 'X', code: '01', zt: '1' }] };
    expect(BaseApiItemDetailsRowsSchema.parse([trailing])).toEqual([trailing]);
    const extra = {
      type: 'cqfs',
      items: [{ name: 'Ra khu', code: '1', zt: '1', px: 1 }],
      organizeId: '*',
    };
    expect(BaseApiItemDetailsRowsSchema.parse([extra])).toEqual([extra]);
    // zt khong siet literal: schema qua, extract loc zt != '1' nhu cu.
    const zt0 = { type: 'cqfs', items: [{ name: 'Cu', code: '9', zt: '0' }] };
    expect(BaseApiItemDetailsRowsSchema.parse([zt0])).toEqual([zt0]);
  });

  it('nhom {}/thieu/null/trang/sai kieu o type/items fail-closed', () => {
    for (const bad of [
      {},
      { items: [] },
      { type: 'cqfs' },
      { ...good, type: null },
      { ...good, type: '' },
      { ...good, type: '   ' },
      { ...good, type: 5 },
      { ...good, type: ['cqfs'] },
      { ...good, items: null },
      { ...good, items: 'x' },
      { ...good, items: {} },
      null,
      5,
      'x',
      [good],
      true,
    ]) {
      expect(BaseApiItemDetailsRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiItemDetailsRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('muc {}/thieu/null/trang/sai kieu o name/code/zt fail-closed', () => {
    const withItem = (item: unknown) => [{ type: 'cqfs', items: [item] }];
    for (const badItem of [
      {},
      { code: '1', zt: '1' },
      { name: 'Ra khu', zt: '1' },
      { name: 'Ra khu', code: '1' },
      { name: null, code: '1', zt: '1' },
      { name: '  ', code: '1', zt: '1' },
      { name: 5, code: '1', zt: '1' },
      { name: 'Ra khu', code: null, zt: '1' },
      { name: 'Ra khu', code: '', zt: '1' },
      { name: 'Ra khu', code: 1, zt: '1' },
      { name: 'Ra khu', code: '1', zt: null },
      { name: 'Ra khu', code: '1', zt: ' ' },
      { name: 'Ra khu', code: '1', zt: 1 },
      { name: 'Ra khu', code: '1', zt: true },
      null,
      5,
      'x',
      [{ name: 'Ra khu', code: '1', zt: '1' }],
    ]) {
      expect(
        BaseApiItemDetailsRowsSchema.safeParse(withItem(badItem)).success,
        JSON.stringify(badItem),
      ).toBe(false);
    }
    // Muc rac lan muc that trong cung nhom cung fail, khong thieu muc gia.
    expect(
      BaseApiItemDetailsRowsSchema.safeParse([
        { type: 'cqfs', items: [{ name: 'Ra khu', code: '1', zt: '1' }, {}] },
      ]).success,
    ).toBe(false);
    // Nhom khac cqfs/RelativeType lech spec cung fail (payload toan
    // dictionary phai dung spec, mau fetchSysItems portal anh em).
    expect(
      BaseApiItemDetailsRowsSchema.safeParse([good, { type: 'Other', items: [{}] }]).success,
    ).toBe(false);
  });

  it('Data=null/thieu/sai kieu fail, khong thanh rong gia', () => {
    for (const bad of [null, undefined, {}, 'x', 5, true]) {
      expect(BaseApiItemDetailsRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller khoa schema typed, record long het caller + dinh nghia da go, route 401/502 giu', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysItemExtendRowSchema');
    expect(src).toContain('SysItemDetailRowSchema');
    expect(src).toContain('BaseApiItemDetailsRowsSchema');
    expect(src).not.toContain('export const BaseApiRowsSchema');
    expect(src).not.toContain('z.array(z.record(z.unknown()))');
    const fn = src.slice(src.indexOf('async function fetchItemDetailsGroups'));
    expect(fn).toContain("'/api/system/GetItemDetailsList'");
    expect(fn).toContain('BaseApiItemDetailsRowsSchema,');
    expect(fn).not.toContain('BaseApiRowsSchema,');
    for (const route of ['cqfs', 'relative-type']) {
      const routeSrc = readFileSync(
        join(process.cwd(), `src/app/api/dictionary/${route}/route.ts`),
        'utf8',
      );
      expect(routeSrc, route).toContain('status: 401');
      expect(routeSrc, route).toContain('status: 502');
    }
  });
});
