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

// dot-2117 (partial-fix72) lọc lặng dòng rác — dot-2240
// (partial-fix192) đảo sang fail-closed theo spec .NET
// HIS.BaseAPI: List<DrugUsageEntity>/
// List<DrugFormulationUsageVO> (SystemController.cs:162,174),
// List<SysOrgVo>/List<SysDepartmentEntity>
// (OrgServiceController.cs:41,75), rows List<SysUserVO>
// (SysUserController.cs:28). Field nullable/guard cũ giữ nguyên.
describe('dot-2117/2240 web-cis baseapi typed rows fail-closed', () => {
  it('DrugUsage: dòng rác/thiếu yfId/yfCode/yfmc fail, dòng thật + guard field cũ giữ', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const bad of [
      [null], [5], ['x'], [[1]], [true],
      [{ yfCode: '2', yfmc: 'Thieu id' }],
      [{ yfId: 2, yfCode: '2', yfmc: 'Id so' }],
      [{ yfId: '1', yfCode: '00001', yfmc: 'ok' }, null],
    ]) {
      expect(DrugUsageRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: non-object fail, object thật giữ guard nullable cũ', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([null]).success).toBe(false);
    expect(DrugFormulationUsageRowsSchema.safeParse(['x']).success).toBe(false);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
    expect(SysOrgVoRowsSchema.safeParse([5]).success).toBe(false);
    expect(SysOrgVoRowsSchema.safeParse([[1]]).success).toBe(false);
  });
  it('SysDepartment/SysUserVO: thiếu id/danh tính fail, không bịa, nullable giữ null', () => {
    // dot-2306 (partial-fix258): SysDepartmentRowsSchema siết
    // field-level (mẫu web-mrms dot-2300/web-sett dot-2303/
    // web-base-hosp dot-2304/web-base-web dot-2305) — fixture
    // phải đủ field NOT NULL, name sai kiểu fail thay nuốt null
    // như guard shared-types cũ (chi tiết ở
    // dot2306-partial-fix258.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      parentId: null,
      // dot-2322 (partial-fix274): creatorCode/createTime bat
      // buoc theo spec (dot2322-partial-fix274.test.ts).
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    };
    expect(SysDepartmentRowsSchema.parse([
      dept,
      { ...dept, id: 'd2', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: 'Khoa nhi', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...dept, name: {} }]).success).toBe(false);
    for (const bad of [[{ name: 'Thieu id' }], [{ id: 2 }], [null]]) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success).toBe(false);
    }
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
    expect(users.safeParse([{ id: 'u2', account: 'thieu-org' }]).success).toBe(false);
    expect(users.safeParse(['x']).success).toBe(false);
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('baseapi dùng baseApiTypedRows strict, không lọc lặng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
