import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  BaseApiRegAppRowsSchema,
  baseApiTypedRows,
  sysUserPageSchema,
} from '@/lib/baseapi';
import { DepartSchema } from '@/lib/catalog';
import { PatiAreaSchema, WardDeptRelationSchema } from '@/lib/ward-bed';

// dot-2188 (partial-fix141, verify181): rows schema/
// baseApiTypedRows bo loc lang dong rac cua dot-2116/2118,
// fail-closed theo spec .NET truc tiep:
// - GetMenuList/GetAppMenuList List<SysModuleVO>, GetRegAppList
//   List<AuthAppVO> (HIS.BaseAPI SystemController.cs:45,61,148);
//   rieng menu Data=null + SUCCESS khi service tra null (0 module/
//   vai tro khong co module, SystemController.cs:52,72 +
//   SysConfigDmnService.GetMenuList) = rong that -> [].
// - Typed: List<DrugUsageEntity/DrugFormulationUsageVO/SysOrgVo/
//   SysDepartmentEntity/SysUserVO> + catalog/ward-bed
//   List<entity/VO> (OrgServiceController.cs:41,75,98,155,
//   GetItemDetailsList List<SysItemExtendVO>) — khong phan tu
//   null/vo huong/mang long hop le, field danh tinh bat buoc.
// - GetSysUserPage PageResponseRow<List<SysUserVO>>
//   (SysUserController.cs:28): rows = ToPageListAsync(page, limit,
//   totalNumber), total = totalNumber; offset=(page-1)*limit nen
//   rows.length duy nhat theo (total,page,limit), trang vuot cuoi
//   rows=[]/total>0 va rong that total=0/rows=[] giu nguyen.
const user = (id: string) => ({ id, topOrganizeId: 'o1', account: id });

describe('dot-2188 web-base-hosp baseapi fail-closed (partial-fix141)', () => {
  it('menu: null spec rong that -> [], dong that giu, dong rac fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2336: menu typed SysModuleVO 13/13 — {id} thieu
    // name/zt bat buoc theo spec la dong rac, fail-closed.
    expect(
      BaseApiMenuRowsSchema.parse([{ id: 'm1', name: 'Menu', zt: '1' }]),
    ).toEqual([{ id: 'm1', name: 'Menu', zt: '1' }]);
    for (const bad of [undefined, {}, 'x', [null], [{ id: 'm1' }], [{ id: 'm1', name: 'Menu', zt: '1' }, 5], [[1]]]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // GetRegAppList khong co nhanh null: mang strict.
    // dot-2351: schema typed AuthAppVO thay record lỏng.
    expect(BaseApiRegAppRowsSchema.safeParse(null).success).toBe(false);
  });

  it('catalog/ward-bed typed rows: dong rac fail, [] giu nguyen', () => {
    // dot-2198 ward-bed + dot-2200 catalog bỏ .nullable() vì
    // SUCCESS luôn là List (rỗng thật []), null fail-closed.
    expect(baseApiTypedRows(DepartSchema).safeParse(null).success).toBe(false);
    // dot-2223: khai kiểu chung vì PatiArea nay có field bắt buộc,
    // union schema không còn suy được T chung cho baseApiTypedRows.
    const schemas: Array<Parameters<typeof baseApiTypedRows>[0]> = [
      DepartSchema, PatiAreaSchema, WardDeptRelationSchema,
    ];
    for (const schema of schemas) {
      const rows = baseApiTypedRows(schema);
      expect(rows.parse([])).toEqual([]);
      // dot-2223: PatiArea {} thiếu bqId/organizeId/zt bắt buộc
      // theo spec -> fail; dot-2235: Depart {} thiếu PK/non-
      // nullable id/mzzybz/yjbz/createTime -> fail;
      // WardDeptRelation {} vẫn hợp lệ.
      if (schema === PatiAreaSchema || schema === DepartSchema) {
        expect(rows.safeParse([{}]).success).toBe(false);
      } else {
        expect(rows.parse([{}])).toHaveLength(1);
      }
      for (const bad of [[null], [5], ['x'], [[1]], [{}, null]]) {
        expect(rows.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    }
    expect(baseApiTypedRows(PatiAreaSchema).safeParse(null).success).toBe(false);
    expect(baseApiTypedRows(WardDeptRelationSchema).safeParse(null).success).toBe(false);
  });

  it('GetSysUserPage: slice dung spec giu nguyen ke ca rong/vuot cuoi', () => {
    const page1 = sysUserPageSchema(1, 2);
    expect(page1.parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
    expect(page1.parse({ total: 3, rows: [user('u1'), user('u2')] }).rows).toHaveLength(2);
    expect(sysUserPageSchema(2, 2).parse({ total: 3, rows: [user('u3')] }).rows).toHaveLength(1);
    expect(sysUserPageSchema(3, 2).parse({ total: 3, rows: [] })).toEqual({ total: 3, rows: [] });
    expect(sysUserPageSchema(1, 1).parse({ total: 7, rows: [user('u1')] }).total).toBe(7);
  });

  it('GetSysUserPage: lech total/rows fail-closed, khong rong/tong gia', () => {
    const page1 = sysUserPageSchema(1, 2);
    for (const bad of [
      { total: 3, rows: [user('u1')] }, // thieu dong trang day
      { total: 3, rows: [] }, // rong gia khi total > 0
      { total: 0, rows: [user('u1')] }, // dong that canh total 0
      { total: 1, rows: [user('u1'), user('u2')] }, // rows vuot total/limit
      { total: 3, rows: null },
      { total: 3 }, // thieu rows
      { total: 3, rows: [user('u1'), null] }, // dong rac
      { total: 3, rows: [user('u1'), { id: 'u2', account: 'thieu-org' }] },
      { total: -1, rows: [] },
      { total: 1.5, rows: [] },
      { total: Number.MAX_SAFE_INTEGER + 1, rows: [] },
      { total: Infinity, rows: [] },
      { rows: [] }, // thieu total
    ]) {
      expect(page1.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // Trang 2 ma tra du 2 dong khi total chi con 1 dong cuoi.
    expect(sysUserPageSchema(2, 2).safeParse({ total: 3, rows: [user('u3'), user('u4')] }).success).toBe(false);
  });

  it('baseapi khong con loc lang dong rac', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
    expect(src).toContain('BaseApiMenuRowsSchema');
    expect(src).toContain('sysUserPageSchema(page, rows)');
  });
});
