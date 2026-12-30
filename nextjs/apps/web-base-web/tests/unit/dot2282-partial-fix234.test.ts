import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AuthAppRowSchema, BaseApiMenuRowsSchema, baseApiTypedRows } from '@/lib/baseapi';
import {
  CashPaySchema,
  DepartSchema,
  DutyStaffSchema,
  FailedCodeMessageSchema,
  MajorClassSchema,
  NationSchema,
  NationalitySchema,
  PatiAreaSchema,
  PatientNatureSchema,
  StaffDutySchema,
  SysItemSchema,
  WardDeptRelationSchema,
} from '@/lib/catalog';

/**
 * dot-2282 partial-fix234 (verify274) — residual web-base-web
 * fetchCatalog nullable→[]: đối chiếu spec .NET trực tiếp chứng
 * minh Data=null+SUCCESS là lệch spec, không phải rỗng thật hợp lệ
 * (khác menu SystemController.cs:52,72 `list != null ? Adapt :
 * null`, mẫu web-emr dot-2264):
 * - OrgServiceController.cs:59,65-66 GetsysStaffDutyList,
 *   cs:75,81-82 GetsysDepartList, cs:91,97-98 GetsysPatiAreaList,
 *   cs:107,113-114 GetsysMajorClassList, cs:123,129-130
 *   GetStaffByDutyCode, cs:139,145-146 GetsysPatientNatureList,
 *   cs:155,161-162 GetsysWardDeptRelation, cs:171,177-178
 *   GetSysFailedCodeMessageMapList: SUCCESS vô điều kiện với
 *   Data = List service (FAIL riêng khi thiếu OrganizeId).
 * - SystemController.cs:99,105-106 GetItemDetailsList (FAIL riêng
 *   khi thiếu OrganizeId), cs:115,117-118 GetsysNationalityList,
 *   cs:126,128-129 GetsysNationList, cs:137,139-140
 *   GetSysForCashPayList, cs:148,150-151 GetRegAppList
 *   (/api/applications): SUCCESS + Data = List.
 * - Service luôn List từ query SqlSugar/LINQ, không nhánh return
 *   null: GetByWhereWithAttr, FindAllWithAttr, GetListBySqlQuery,
 *   LINQ ToList+Adapt (chi tiết ở catalog.ts fetchCatalog);
 *   SugarRepository.cs:466-468/497-499 ToListAsync, cs:571-578
 *   SqlQueryAsync — 0 dòng là [], không phải null.
 * Trước đây fetchCatalog .nullable() + fallback rỗng biến
 * Data=null kèm SUCCESS thành danh mục rỗng giả. Nay schema mảng
 * bắt buộc: null/thiếu/rác fail-closed (ApiClient BAD_SCHEMA,
 * route catalogError 502), [] thật + field nullable hợp lệ (kể cả
 * SysItem items lồng) giữ nguyên. Không siết tầng field.
 */
const CATALOG_SCHEMAS = [
  baseApiTypedRows(DepartSchema),
  baseApiTypedRows(NationSchema),
  baseApiTypedRows(NationalitySchema),
  baseApiTypedRows(PatientNatureSchema),
  baseApiTypedRows(StaffDutySchema),
  baseApiTypedRows(DutyStaffSchema),
  baseApiTypedRows(PatiAreaSchema),
  baseApiTypedRows(WardDeptRelationSchema),
  baseApiTypedRows(MajorClassSchema),
  baseApiTypedRows(CashPaySchema),
  baseApiTypedRows(SysItemSchema),
  baseApiTypedRows(FailedCodeMessageSchema),
  // /api/applications GetRegAppList: dot-2352 schema typed
  // AuthAppVO như route (trước là object-rỗng passthrough).
  baseApiTypedRows(AuthAppRowSchema),
];

describe('dot-2282 web-base-web fetchCatalog Data=null fail-closed (verify274)', () => {
  it('cả 13 endpoint: null/thiếu/không-phải-mảng lệch spec, [] rỗng thật giữ nguyên', () => {
    for (const schema of CATALOG_SCHEMAS) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, true]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });

  it('dòng thật + field nullable hợp lệ giữ nguyên, dòng rác fail-closed', () => {
    // dot-2315: DepartSchema siết field-level — zt String NOT
    // NULL nên zt:null lệch spec fail; dòng đúng spec giữ nguyên.
    const departGood = {
      id: 'd1', organizeId: 'org-a', topOrganizeId: 'org-top', code: 'KS01',
      name: 'Khoa', zt: '1', mzzybz: 0, yjbz: false, creatorCode: '000000',
      createTime: '2024-03-28T15:11:22.477', parentId: null, px: null,
    };
    expect(baseApiTypedRows(DepartSchema).parse([departGood]))
      .toEqual([expect.objectContaining({ code: 'KS01', zt: '1' })]);
    expect(baseApiTypedRows(DepartSchema).safeParse([{ ...departGood, zt: null }]).success)
      .toBe(false);
    // Vòng 21 S5: NationSchema siết field-level — dòng đúng spec
    // đầy đủ field (mzId 0/zt null/audit mặc định thật) giữ nguyên,
    // mzmc null thật vẫn qua; dòng thiếu field fail-closed.
    const nationGood = {
      mzId: 0, mzCode: '01', mzmc: null, py: null, zt: null,
      createTime: '0001-01-01T00:00:00', creatorCode: null,
      lastModifyTime: null, lastModifierCode: null,
    };
    expect(baseApiTypedRows(NationSchema).parse([nationGood]))
      .toEqual([expect.objectContaining({ mzCode: '01', mzmc: null })]);
    expect(baseApiTypedRows(NationSchema).safeParse([{ mzCode: '01', mzmc: null }]).success)
      .toBe(false);
    // Vòng 28 S5: SysItem items luôn mảng ToList + nhóm rỗng []
    // giữ nguyên; items null lệch spec fail-closed.
    expect(baseApiTypedRows(SysItemSchema).parse([
      { type: 'OrganizeType', items: [{ name: 'Benh vien', code: '1', zt: '1' }] },
      { type: 'Empty', items: [] },
    ])).toEqual([
      expect.objectContaining({ type: 'OrganizeType', items: [expect.objectContaining({ code: '1' })] }),
      expect.objectContaining({ type: 'Empty', items: [] }),
    ]);
    expect(baseApiTypedRows(SysItemSchema).safeParse([{ type: 'OrganizeType', items: null }]).success)
      .toBe(false);
    for (const schema of CATALOG_SCHEMAS) {
      expect(schema.safeParse([{}, null]).success).toBe(false);
      expect(schema.safeParse([null, {}]).success).toBe(false);
    }
  });

  it('menu null-rỗng-thật (dot-2239) không bị siết theo vòng này', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
  });

  it('source lock: fetchCatalog không còn nullable→[], 13 caller giữ nguyên', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    expect(catalog).not.toContain('rows ?? []');
    const routes: Array<[string, string]> = [
      ['src/app/api/applications/route.ts', 'api/system/GetRegAppList'],
      ['src/app/api/danh-muc/bac-si-theo-chuc-vu/route.ts', 'api/organize/GetStaffByDutyCode'],
      ['src/app/api/danh-muc/chuc-vu/route.ts', 'api/organize/GetsysStaffDutyList'],
      ['src/app/api/danh-muc/dan-toc/route.ts', 'api/system/GetsysNationList'],
      ['src/app/api/danh-muc/khoa/route.ts', 'api/organize/GetsysDepartList'],
      ['src/app/api/danh-muc/khu-benh/route.ts', 'api/organize/GetsysPatiAreaList'],
      ['src/app/api/danh-muc/khu-theo-khoa/route.ts', 'api/organize/GetsysWardDeptRelation'],
      ['src/app/api/danh-muc/ma-loi/route.ts', 'api/organize/GetSysFailedCodeMessageMapList'],
      ['src/app/api/danh-muc/nhom-thu-phi/route.ts', 'api/organize/GetsysMajorClassList'],
      ['src/app/api/danh-muc/quoc-tich/route.ts', 'api/system/GetsysNationalityList'],
      ['src/app/api/danh-muc/sys-items/route.ts', 'api/system/GetItemDetailsList'],
      ['src/app/api/danh-muc/tinh-chat-benh-nhan/route.ts', 'api/organize/GetsysPatientNatureList'],
      ['src/app/api/danh-muc/tra-tien-mat/route.ts', 'api/system/GetSysForCashPayList'],
    ];
    for (const [file, path] of routes) {
      expect(readFileSync(join(process.cwd(), file), 'utf8'), file).toContain(path);
    }
  });
});
