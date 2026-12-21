import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  DepartSchema, NationSchema, NationalitySchema, PatiAreaSchema, StaffDutySchema,
} from '@/lib/catalog';

/**
 * dot-2264 partial-fix216 (verify256) — residual catalog.ts
 * nullable→[]: đối chiếu spec .NET trực tiếp chứng minh lệch spec,
 * không phải rỗng thật hợp lệ (khác menu dot-2226):
 * - HIS.BaseAPI OrgServiceController.cs:59,65-66
 *   GetsysStaffDutyList, cs:75,81-82 GetsysDepartList,
 *   cs:91,97-98 GetsysPatiAreaList: SUCCESS vô điều kiện với
 *   Data = List service (FAIL riêng khi thiếu OrganizeId).
 * - SystemController.cs:115,117-118 GetsysNationalityList,
 *   cs:126,128-129 GetsysNationList: SUCCESS + Data = List.
 * - Service luôn List từ query SqlSugar, không nhánh return
 *   null/default: SysUserStaffDutyDmnService.cs:18,22,26 +
 *   SysWardDmnService.cs:17,19-20 (GetByWhereWithAttr),
 *   SysDepartmentDmnService.cs:22,24 (FindAllWithAttr),
 *   SysNationalityDmnService.cs:14,16-18 +
 *   SysNationDmnService.cs:14,16-18 (GetListBySqlQuery);
 *   SugarRepository.cs:466-468/497-499 ToListAsync,
 *   cs:571-578 SqlQueryAsync — 0 dòng là [], không phải null.
 * Trước đây fetchCatalog .nullable() + rows ?? [] biến
 * Data=null kèm SUCCESS thành danh mục rỗng giả. Nay schema
 * mảng bắt buộc như baseApiTypedRows gốc: null/thiếu/rác
 * fail-closed (ApiClient BAD_SCHEMA, /api/danh-muc 502),
 * [] thật + field nullable hợp lệ giữ nguyên.
 */
const CATALOG_SCHEMAS = [
  baseApiTypedRows(DepartSchema),
  baseApiTypedRows(NationSchema),
  baseApiTypedRows(NationalitySchema),
  baseApiTypedRows(StaffDutySchema),
  baseApiTypedRows(PatiAreaSchema),
];

describe('dot-2264 web-emr catalog Data=null fail-closed (verify256)', () => {
  it('cả 5 danh mục: null/thiếu/không-phải-mảng lệch spec, [] rỗng thật giữ nguyên', () => {
    for (const schema of CATALOG_SCHEMAS) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, true]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });

  it('dòng thật + field nullable hợp lệ giữ nguyên, dòng rác fail-closed', () => {
    // dot-2317: zt cot NOT NULL nen zt:null fail-closed (xem
    // dot2317); fixture du field NOT NULL, nullable null giu.
    expect(baseApiTypedRows(DepartSchema).parse([{
      id: 'd1', code: 'KS01', name: 'Khoa', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      parentId: null, px: null,
    }])).toEqual([expect.objectContaining({ code: 'KS01', zt: '1', px: null })]);
    expect(baseApiTypedRows(NationSchema).parse([{ mzCode: '01', mzmc: null }]))
      .toEqual([expect.objectContaining({ mzCode: '01', mzmc: null })]);
    expect(baseApiTypedRows(PatiAreaSchema).parse([{ bqCode: 'B1', bqmc: 'Khu 1' }]))
      .toHaveLength(1);
    for (const schema of CATALOG_SCHEMAS) {
      expect(schema.safeParse([{}, null]).success).toBe(false);
      expect(schema.safeParse([null, {}]).success).toBe(false);
    }
  });

  it('source lock: fetchCatalog không còn nullable→[], 5 caller giữ nguyên', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    expect(catalog).not.toContain('return rows ?? [];');
    const route = readFileSync(join(process.cwd(), 'src/app/api/danh-muc/route.ts'), 'utf8');
    for (const path of [
      'api/organize/GetsysDepartList',
      'api/organize/GetsysPatiAreaList',
      'api/system/GetsysNationList',
      'api/system/GetsysNationalityList',
      'api/organize/GetsysStaffDutyList',
    ]) {
      expect(route).toContain(path);
    }
    // Menu null-rỗng-thật dot-2226 không bị siết theo vòng này.
    const baseapi = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    // dot-2354: assertion cũ lệch từ dot-2339 (menu typed) ->
    // khóa dạng nullable->[] của schema typed hiện tại.
    expect(baseapi).toContain('.array(SysModuleRowSchema)');
    expect(baseapi).toContain('.transform((rows) => rows ?? []);');
  });
});
