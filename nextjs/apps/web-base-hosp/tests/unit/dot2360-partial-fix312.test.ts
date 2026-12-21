import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DutyStaffSchema } from '@/lib/catalog';

// dot-2360 (verify352 partial-fix312): DutyStaffSchema web-base-hosp
// con z.object({}).passthrough() — dong {}/thieu danh tinh/sai kieu
// lot thanh bac si gia 200 o BFF bac-si-theo-chuc-vu. Spec .NET:
// OrgServiceController GetStaffByDutyCode -> SysUserStaffDutyDmnService
// .GetStaffByDutyCode (cs:36-60) SQL SELECT DISTINCT StaffName,
// StaffPY, StaffGh, c.Code ks, c.py kspy, c.Name ksmc FROM
// V_C_Sys_StaffDuty A LEFT JOIN V_S_Sys_Staff b ON a.StaffGh=b.gh
// INNER JOIN V_S_Sys_Department C ON b.DepartmentCode=C.Code;
// SysDutyStaffVO 7 field string (DutyCode khong duoc select -> null).
// View V_C_Sys_StaffDuty: StaffName=Sys_Staff.Name, StaffPY=py,
// StaffGh=gh. Probe SELECT read-only 2026-12-22: Sys_Staff
// Name/gh NOT NULL, py nullable; Sys_Department Code/Name NOT NULL,
// py nullable; mo phong SQL (keyword khop rong) chi 2 dong reachable,
// ca 2 du staffName/staffGh/ks/ksmc non-blank. Controller khong
// truyen keyword -> hien tai luon [] that; schema phai fail-closed
// neu upstream tra dong rac thay vi bac si gia.
const REAL_ROW = {
  staffName: 'Quan tri vien',
  staffPY: 'GLY',
  staffGh: '000000',
  ks: 'KS01',
  kspy: 'neike',
  ksmc: 'Khoa Noi',
  dutyCode: null,
};

describe('dot-2360 web-base-hosp DutyStaffSchema typed fail-closed (partial-fix312)', () => {
  it('dong reachable that + [] rong that + passthrough field la giu', () => {
    expect(DutyStaffSchema.parse(REAL_ROW)).toEqual(REAL_ROW);
    expect(baseApiTypedRows(DutyStaffSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(DutyStaffSchema).parse([REAL_ROW])).toEqual([REAL_ROW]);
    const extra = DutyStaffSchema.parse({ ...REAL_ROW, cotLaVendorThem: 'x' });
    expect((extra as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });

  it('dong {}/thieu/trang/null/sai kieu field NOT NULL fail-closed', () => {
    expect(DutyStaffSchema.safeParse({}).success).toBe(false);
    for (const field of ['staffName', 'staffGh', 'ks', 'ksmc'] as const) {
      const missing: Record<string, unknown> = { ...REAL_ROW };
      delete missing[field];
      expect(DutyStaffSchema.safeParse(missing).success, `thieu ${field}`).toBe(false);
      for (const bad of ['', '   ', null, 1, true, {}, []]) {
        expect(
          DutyStaffSchema.safeParse({ ...REAL_ROW, [field]: bad }).success,
          `${field}=${JSON.stringify(bad)}`,
        ).toBe(false);
      }
    }
    expect(baseApiTypedRows(DutyStaffSchema).safeParse([REAL_ROW, {}]).success).toBe(false);
    expect(baseApiTypedRows(DutyStaffSchema).safeParse(null).success).toBe(false);
  });

  it('staffPY/kspy/dutyCode nullable: null/thieu/trang giu, sai kieu fail', () => {
    for (const field of ['staffPY', 'kspy', 'dutyCode'] as const) {
      expect(DutyStaffSchema.parse({ ...REAL_ROW, [field]: null })[field]).toBeNull();
      const missing: Record<string, unknown> = { ...REAL_ROW };
      delete missing[field];
      expect(DutyStaffSchema.safeParse(missing).success, `thieu ${field}`).toBe(true);
      expect(DutyStaffSchema.parse({ ...REAL_ROW, [field]: '' })[field]).toBe('');
      for (const bad of [1, true, {}, []]) {
        expect(
          DutyStaffSchema.safeParse({ ...REAL_ROW, [field]: bad }).success,
          `${field}=${JSON.stringify(bad)}`,
        ).toBe(false);
      }
    }
  });

  it('source: het record long, route bac-si-theo-chuc-vu khoa DutyStaffSchema', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).not.toContain('export const DutyStaffSchema = z.object({}).passthrough();');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/bac-si-theo-chuc-vu/route.ts'),
      'utf8',
    );
    expect(route).toContain('DutyStaffSchema');
    expect(route).toContain("'api/organize/GetStaffByDutyCode'");
  });
});
