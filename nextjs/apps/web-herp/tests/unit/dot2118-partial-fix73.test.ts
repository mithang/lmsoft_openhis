import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';

// dot-2118 (partial-fix73) loc lang dong rac typed rows da bi dao
// o dot-2236 (partial-fix188): spec .NET HIS.BaseAPI
// List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75), rows
// List<SysUserVO> (SysUserController.cs:28) — phan tu luon object,
// field danh tinh bat buoc, dong rac fail-closed.
describe('dot-2118 web-herp baseapi typed rows guard (partial-fix73, dao dot-2236)', () => {
  it('DrugUsage: dong that + guard field cu giu, dong rac/thieu danh tinh fail', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const bad of [
      [{ yfId: '1', yfCode: 'a', yfmc: 'b' }, null],
      [{ yfCode: '2', yfmc: 'Thieu id' }],
      [{ yfId: 2, yfCode: '2', yfmc: 'Id so' }],
    ]) {
      expect(DrugUsageRowsSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object that giu guard nullable cu, non-object fail', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: 'a' }, null]).success).toBe(false);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
    expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, 5]).success).toBe(false);
  });
  it('SysDepartment/SysUserVO: thieu danh tinh fail, nullable giu null', () => {
    // dot-2308 (partial-fix260): SysDepartmentRowsSchema siết
    // field-level (mẫu web-mrms dot-2300..web-emr dot-2307) —
    // fixture phải đủ field NOT NULL, name sai kiểu fail thay
    // nuốt null như guard shared-types cũ (chi tiết ở
    // dot2308-partial-fix260.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      // dot-2324: creatorCode/createTime NOT NULL theo spec entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      parentId: null,
    };
    expect(SysDepartmentRowsSchema.parse([
      dept, { ...dept, id: 'd2', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: 'Khoa nhi', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...dept, name: {} }]).success).toBe(false);
    for (const bad of [[{ name: 'Thieu id' }], [dept, { id: 2 }], [dept, null]]) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success).toBe(false);
    }
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
    expect(users.safeParse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000' },
      { id: 'u2', account: 'thieu-org' },
    ]).success).toBe(false);
  });
  it('data khong phai mang fail-closed, mang rong giu rong', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    }
  });
  it('baseapi khong con loc lang rows', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
    expect(src).toContain('return z.array(rowSchema);');
  });
});
