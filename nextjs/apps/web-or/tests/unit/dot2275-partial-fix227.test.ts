import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// dot-2349: record long da go, schema typed GetItemDetailsList thay the.
import { BaseApiItemDetailsRowsSchema } from '@/lib/baseapi';
import { extractCqfsItems, extractItemDetailsItems } from '@/lib/cyfs-dictionary';
import { extractDepartmentItems } from '@/lib/department-dictionary';

// dot-2275 (partial-fix227, residual verify266): spec .NET truc tiep
// — GetItemDetailsList (HIS.BaseAPI SystemController.cs:97-107:
// OrganizeId trang -> FAIL, con lai SUCCESS Data=list;
// SysConfigDmnService.cs:256-275 LINQ ToList().Adapt<
// List<SysItemExtendVO>> luon List) va GetsysDepartList
// (OrgServiceController.cs:74-83: OrganizeId trang -> FAIL, con
// lai SUCCESS Data=sysDepartList; SysDepartmentDmnService.cs:
// 22-25 GetList -> FindAllWithAttr -> SugarRepository.cs:
// 466-469 ToListAsync() luon List). Rong that la [], khong bao
// gio Data=null khi SUCCESS — khac GetMenuList* (controller ghi
// ro list khac null thi Adapt, khong thi null). Ban nullable +
// fallback mang rong cu bien Data=null lech spec thanh
// dictionary rong gia thanh cong; nay schema mang bat buoc nem
// BAD_SCHEMA -> route dictionary tra 502 san co, FE giu ma goc.
describe('dot-2275 web-or baseapi dictionary Data=null fail-closed (partial-fix227)', () => {
  it('rong that [] + dong object that giu nguyen', () => {
    expect(BaseApiItemDetailsRowsSchema.parse([])).toEqual([]);
    expect(BaseApiItemDetailsRowsSchema.parse([{ type: 'cqfs', items: [] }])).toEqual([
      { type: 'cqfs', items: [] },
    ]);
    // extract* giu guard cu: nhom/khoa dung spec trich binh thuong,
    // khong co nhom/khoa cua org -> [] rong that.
    expect(extractCqfsItems([])).toEqual([]);
    expect(
      extractCqfsItems([
        { type: 'cqfs', items: [{ code: '1', name: 'Ra khu', zt: '1' }] },
      ]),
    ).toEqual([{ code: '1', name: 'Ra khu' }]);
    expect(extractItemDetailsItems([], 'RelativeType')).toEqual([]);
    expect(extractDepartmentItems([], ['org-a'])).toEqual([]);
    expect(
      extractDepartmentItems(
        [{ organizeId: 'org-a', code: 'K01', name: 'Khoa nhi', zt: '1' }],
        ['org-a'],
      ),
    ).toEqual([{ code: 'K01', name: 'Khoa nhi' }]);
  });

  it('Data=null/thieu/sai kieu/dong rac fail-closed, khong thanh rong gia', () => {
    for (const bad of [null, undefined, 'x', 0, true, {}, [null], [{ a: 1 }, null], [[{ a: 1 }]]]) {
      expect(BaseApiItemDetailsRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('cho goi dictionary khong con nullable/fallback mang rong, route 502 san co', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('BaseApiRowsSchema.nullable()');
    expect(src).not.toContain('export const BaseApiRowsSchema');
    expect(src).not.toContain('groups ?? []');
    expect(src).not.toContain('rows ?? []');
    expect(src).toContain('extractCqfsItems(groups)');
    expect(src).toContain("extractItemDetailsItems(groups, 'RelativeType')");
    expect(src).toContain('extractDepartmentItems(rows, orgs)');
    for (const route of ['cqfs', 'relative-type', 'department']) {
      const routeSrc = readFileSync(
        join(process.cwd(), `src/app/api/dictionary/${route}/route.ts`),
        'utf8',
      );
      expect(routeSrc, route).toContain('status: 502');
    }
  });
});
