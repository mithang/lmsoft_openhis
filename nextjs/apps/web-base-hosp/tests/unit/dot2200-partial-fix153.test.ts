import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  DepartSchema,
  DutyStaffSchema,
  NationSchema,
  NationalitySchema,
  requireCatalogRows,
  StaffDutySchema,
  SysItemGroupSchema,
} from '@/lib/catalog';
import { normalizeGroups } from '@/lib/sys-dictionary';

// dot-2200 partial-fix153 (verify193) — web-base-hosp catalog
// fetchCatalog/fetchSysItems nullable + SysItemGroup.items
// nullable/optional siết fail-closed. Spec .NET từng endpoint:
// - GetRegAppList (SystemController.cs:148-152): SUCCESS Data =
//   Adapt<List<AuthAppVO>> từ GetByWhere list
//   (AppManageDmnService.cs:29-33).
// - GetsysNationalityList/GetsysNationList (SystemController.cs:
//   115-130): GetgjList/GetmzList qua GetListBySqlQuery ->
//   SqlQueryAsync (SugarRepository.cs:571-580).
// - GetsysStaffDutyList/GetsysDepartList/GetStaffByDutyCode
//   (OrgServiceController.cs:59-83,123-131): OrganizeId trống ->
//   FAIL; còn lại SUCCESS Data = GetByWhereWithAttr/FindAllWithAttr
//   -> ToListAsync (SugarRepository.cs:466-468,497-500) hoặc
//   GetListBySqlQuery -> SqlQueryAsync (keyword null = 0 dòng []).
// - GetItemDetailsList (SystemController.cs:99-107): OrganizeId
//   trống -> FAIL; còn lại SUCCESS Data = LINQ
//   .ToList().Adapt<List<SysItemExtendVO>>, Items = (...).ToList()
//   (SysConfigDmnService.cs:256-272; 0 mục = []).
// => SUCCESS Data=null/không-mảng, items null/thiếu là lệch spec.
// Trước dot-2200 bị nuốt thành rỗng giả (200 total=0/itemCount
// thiếu). BusResultSchema bọc data nullable/optional nên cần
// requireCatalogRows chặn SUCCESS+null lọt qua ApiClient.
const ENDPOINTS = [
  'GetRegAppList',
  'GetStaffByDutyCode',
  'GetsysStaffDutyList',
  'GetsysNationList',
  'GetsysDepartList',
  'GetsysNationalityList',
  'GetItemDetailsList',
];

describe('dot-2200 web-base-hosp catalog SUCCESS payload fail-closed (partial-fix153)', () => {
  it('schema catalog không còn nullable: null/undefined/không-mảng chặn, []/dòng thật giữ', () => {
    // dot-2360: DutyStaffSchema typed (hết {}) làm union mảng
    // không còn suy luận chung — annotate tường minh cho tsc.
    const schemas: Array<Parameters<typeof baseApiTypedRows>[0]> = [
      DepartSchema,
      NationSchema,
      NationalitySchema,
      StaffDutySchema,
      DutyStaffSchema,
      SysItemGroupSchema,
    ];
    for (const schema of schemas) {
      const rows = baseApiTypedRows(schema);
      expect(rows.safeParse(null).success).toBe(false);
      expect(rows.safeParse(undefined).success).toBe(false);
      expect(rows.safeParse({}).success).toBe(false);
      expect(rows.parse([])).toEqual([]);
    }
    // dot-2235: dòng tối thiểu phải đủ field non-nullable/PK
    // (Depart id/mzzybz/yjbz/createTime, Nation mzId/createTime).
    // dot-2318: Depart đủ 8 field reqStr NOT NULL theo probe.
    expect(
      baseApiTypedRows(DepartSchema).parse([
        {
          id: 'k1', organizeId: 'org-1', topOrganizeId: 'top-1',
          name: 'Khoa A', code: 'KS04', zt: '1', creatorCode: '000000',
          mzzybz: 0, yjbz: true, createTime: '2024-03-28T15:11:22.477',
        },
      ]),
    ).toHaveLength(1);
    expect(
      baseApiTypedRows(NationSchema).parse([
        { mzId: 0, mzCode: '01', mzmc: 'Kinh', createTime: '0001-01-01T00:00:00' },
      ]),
    ).toHaveLength(1);
  });

  it('SysItemGroup.items: null/thiếu/không-mảng/dòng rác fail, [] và mục thật giữ', () => {
    expect(SysItemGroupSchema.parse({ type: 'BloodCompClassifi', items: [] }).items).toEqual([]);
    expect(
      SysItemGroupSchema.parse({
        type: 'DoctorTitle',
        items: [{ name: 'BS', code: '1', zt: '1' }],
      }).items,
    ).toEqual([expect.objectContaining({ name: 'BS', code: '1' })]);
    for (const bad of [
      { type: 'OrganizeType', items: null },
      { type: 'OrganizeType' },
      { type: 'OrganizeType', items: {} },
      { type: 'OrganizeType', items: [null] },
      { type: 'OrganizeType', items: ['x'] },
    ]) {
      expect(SysItemGroupSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // normalizeGroups không còn nuốt items null: [] thật giữ nguyên.
    expect(normalizeGroups([{ type: 'EmptyItems', items: [] }])).toEqual([
      { type: 'EmptyItems', items: [] },
    ]);
  });

  it('requireCatalogRows: null/undefined/không-mảng throw tường minh (mọi endpoint)', () => {
    for (const name of ENDPOINTS) {
      for (const bad of [null, undefined, {}, 'x', 0, true]) {
        expect(() => requireCatalogRows(bad as never, name), `${name}:${String(bad)}`).toThrow(
          new RegExp(`${name}.*SUCCESS phải trả danh sách`),
        );
      }
      expect(requireCatalogRows([], name)).toEqual([]);
    }
    const row = { id: 'k1' };
    expect(requireCatalogRows([row], 'GetsysDepartList')).toEqual([row]);
  });

  it('consumer catalog/sys-dictionary không còn nullable/rows-fallback/items-fallback', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(src).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    expect(src).not.toContain('baseApiTypedRows(SysItemGroupSchema).nullable()');
    expect(src).not.toContain('baseApiTypedRows(SysItemDetailSchema).nullable()');
    expect(src).not.toContain('SysItemGroup[] | null');
    expect(src).not.toContain('return rows ?? [];');
    expect(src).toContain('return requireCatalogRows(rows, call.name);');
    expect(src).toContain("return requireCatalogRows(rows, 'GetItemDetailsList');");
    const dict = readFileSync(join(process.cwd(), 'src/lib/sys-dictionary.ts'), 'utf8');
    expect(dict).not.toContain('r.items ?? []');
  });
});
