import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows, BaseApiMenuRowsSchema } from '@/lib/baseapi';
import { DepartSchema } from '@/lib/catalog';
import {
  NationSchema,
  NationalitySchema,
  PatiAreaSchema,
  StaffDutySchema,
} from '@/lib/base-catalog';
import { WardDeptRelationSchema } from '@/lib/ward-bed';

// dot-2289 (partial-fix241): web-cis fetchCatalog Data=null fail-closed.
// Spec .NET trực tiếp 6 endpoint qua fetchCatalog, đều
// BusResult<List<entity/VO>> không nhánh Data=null+SUCCESS:
// GetsysStaffDutyList/GetsysDepartList/GetsysPatiAreaList/
// GetsysWardDeptRelation (OrgServiceController.cs:59,75,91,155 —
// OrganizeId trắng FAIL, còn lại SUCCESS Data=List),
// GetsysNationalityList/GetsysNationList (SystemController.cs:115,
// 126 SUCCESS vô điều kiện). Service luôn List (ToListAsync/
// SqlQueryAsync, SugarRepository.cs:466,497,571), rỗng thật [].
// Khác menu (Data=null+SUCCESS rỗng thật) — menu giữ nullable.
const CASES: Array<[string, Parameters<typeof baseApiTypedRows>[0], unknown]> = [
  // dot-2316: dòng khoa đúng spec đầy đủ field NOT NULL
  // (DepartSchema catalog siết field-level partial-fix268).
  [
    'GetsysDepartList',
    DepartSchema,
    {
      id: 'd1', code: 'K01', name: 'Khoa 1', zt: '1',
      organizeId: 'org-a', topOrganizeId: 'org-top',
      mzzybz: 0, yjbz: false, creatorCode: '000000',
      createTime: '2024-03-28T15:11:22.477', px: null,
    },
  ],
  ['GetsysStaffDutyList', StaffDutySchema, { staffGh: '0001', dutyCode: 'BS', zt: '1' }],
  ['GetsysNationList', NationSchema, { mzCode: '01', mzmc: 'Kinh', zt: null }],
  ['GetsysNationalityList', NationalitySchema, { gjId: 1, gjCode: 'VN', gjmc: 'Viet Nam' }],
  ['GetsysPatiAreaList', PatiAreaSchema, { bqCode: 'BQ1', bqmc: 'Khu 1', zt: '1' }],
  ['GetsysWardDeptRelation', WardDeptRelationSchema, { ks: 'K01', bq: 'BQ1' }],
];

describe('dot-2289 web-cis fetchCatalog fail-closed (partial-fix241)', () => {
  it('rỗng thật [] + dòng đúng spec (field nullable thật) pass cả 6', () => {
    for (const [name, schema, row] of CASES) {
      const rows = baseApiTypedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse([row]).success).toBe(true);
      // dot-2316: riêng khoa [{}] fail-closed field-level;
      // 5 schema còn lại field nullable giữ nguyên vòng này.
      expect(rows.safeParse([{}]).success).toBe(name !== 'GetsysDepartList');
    }
  });

  it('Data null/thiếu/không mảng kèm SUCCESS fail cả 6 (trước đây null -> [] giả)', () => {
    for (const [, schema] of CASES) {
      const rows = baseApiTypedRows(schema);
      expect(rows.safeParse(null).success).toBe(false);
      expect(rows.safeParse(undefined).success).toBe(false);
      expect(rows.safeParse({}).success).toBe(false);
      expect(rows.safeParse('rows').success).toBe(false);
    }
  });

  it('dòng rác lẫn dòng thật fail cả 6', () => {
    for (const [, schema, row] of CASES) {
      const rows = baseApiTypedRows(schema);
      for (const bad of [null, 1, 'x', true, []]) {
        expect(rows.safeParse([row, bad]).success).toBe(false);
      }
    }
  });

  it('source-lock: fetchCatalog strict, menu nullable rỗng thật giữ nguyên', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
    expect(catalog).not.toContain('return rows ?? [];');
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
  });
});
