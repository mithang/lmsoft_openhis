import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysDepartmentRowsSchema } from '@/lib/baseapi';
import { extractDepartmentItems } from '@/lib/department-dictionary';

// dot-2314 (partial-fix266, verify306): residual uu tien web-sett
// admin-ops.ts:157 da dong san (DepartmentSchema dot-2301 + svc
// SysDepartmentRowsSchema dot-2303, ghi chu cu) -> chuyen residual
// dictionary web-or getDepartmentDictionary (dot-2310 de lai).
// Spec .NET truc tiep: OrgServiceController.cs:74-83
// GetsysDepartList SUCCESS vo dieu kien (OrganizeId trang ->
// FAIL), SysDepartmentDmnService.cs:22-25 GetList ->
// FindAllWithAttr khong loc zt/OrganizeId, entity
// SysDepartmentEntity.cs String non-nullable
// Id/OrganizeId/TopOrganizeId/Name/Code/zt, mzzybz Int32,
// yjbz Boolean, ParentId/py/zxks/ybksbm/zlks cot nullable.
// Probe SELECT read-only 2026-12-21 (Sys_Department): 18 dong,
// 18 zt='1', 2 org, field bat buoc null/trang 0/18, cot bat
// buoc NOT NULL, ParentId null 18/18, ybksbm null 1/18.
// Truoc sua dictionary dung BaseApiRowsSchema long +
// extractDepartmentItems loc lang dong thieu/trang/sai kieu
// code/name/organizeId/zt -> thieu khoa gia 200. Nay dung
// SysDepartmentRowsSchema dot-2310: lech spec nem BAD_SCHEMA ->
// route 502; org khac/zt='0' reachable that nen extract loc
// nghiep vu, [] rong that giu nguyen.
describe('dot-2314 web-or dictionary SysDepartment field-level (partial-fix266)', () => {
  const good = {
    id: 'd1', code: 'K01', name: 'Khoa nhi',
    organizeId: 'org-a', topOrganizeId: 'org-top',
    parentId: null, py: 'KN', zt: '1',
    ybksbm: null, zxks: '1', zlks: '1', mzzybz: 0, yjbz: false,
    // dot-2328 (partial-fix280): creatorCode/createTime NOT NULL
    // bat buoc du 20/20 field entity.
    creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
  };

  it('dong dung spec -> extract chi khoa org minh zt=1; org khac/zt=0 loc nghiep vu, trung ma giu dau', () => {
    const rows = SysDepartmentRowsSchema.parse([
      good,
      { ...good, id: 'd2', code: 'K02', name: 'Khoa org khac', organizeId: 'org-b' },
      { ...good, id: 'd3', code: 'K03', name: 'Khoa ngung dung', zt: '0' },
      { ...good, id: 'd4', code: 'k01', name: 'Khoa trung ma' },
    ]);
    expect(extractDepartmentItems(rows, ['org-a'])).toEqual([
      { code: 'K01', name: 'Khoa nhi' },
    ]);
    // [] rong that giu nguyen ca schema lan extract.
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
    expect(extractDepartmentItems([], ['org-a'])).toEqual([]);
    // Nullable that null/thieu giu nguyen.
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of ['parentId', 'py', 'ybksbm', 'zxks', 'zlks']) delete noNullable[f];
    expect(SysDepartmentRowsSchema.safeParse([noNullable]).success).toBe(true);
  });

  it('dong lech spec fail-closed o schema, khong loc lang thanh thieu khoa gia', () => {
    const badRows: unknown[] = [
      [{}],
      [good, {}],
      [null],
      ['rac'],
      [{ ...good, code: undefined }],
      [{ ...good, code: '   ' }],
      [{ ...good, code: 101 }],
      [{ ...good, name: null }],
      [{ ...good, name: '' }],
      [{ ...good, organizeId: null }],
      [{ ...good, organizeId: '  ' }],
      [{ ...good, zt: undefined }],
      [{ ...good, zt: '' }],
      [{ ...good, zt: true }],
      [{ ...good, zt: 1 }],
      [{ ...good, id: '   ' }],
      [{ ...good, mzzybz: '0' }],
      [{ ...good, yjbz: 1 }],
      [{ ...good, py: 5 }],
    ];
    for (const bad of badRows) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('source-lock: getDepartmentDictionary dung SysDepartmentRowsSchema, route 502 san co', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    const start = src.indexOf('export async function getDepartmentDictionary');
    const end = src.indexOf('async function fetchItemDetailsGroups');
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const fn = src.slice(start, end);
    expect(fn).toContain('SysDepartmentRowsSchema,');
    expect(fn).not.toContain('BaseApiRowsSchema,');
    expect(fn).toContain('extractDepartmentItems(rows, orgs)');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/dictionary/department/route.ts'),
      'utf8',
    );
    expect(route).toContain('status: 502');
  });
});
