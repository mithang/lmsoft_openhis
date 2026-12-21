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

// dot-2117 (partial-fix72) đảo dot-2242 (partial-fix194): backend
// HIS.BaseAPI List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController), List<SysOrgVo>/List<SysDepartmentEntity>
// (OrgServiceController), rows List<SysUserVO> (SysUserController)
// — phần tử luôn object entity/VO, dòng rác/thiếu danh tính
// fail-closed thay vì lọc lặng; guard field cũ giữ nguyên.
describe('dot-2117/2242 web-sett baseapi typed rows fail-closed (partial-fix194)', () => {
  it('DrugUsage: dòng thật + guard field cũ, rác/thiếu yfId/yfCode/yfmc fail', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const bad of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([{ yfId: '1', yfCode: 'a', yfmc: 'b' }, bad]).success).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object thật giữ guard nullable cũ, non-object fail', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([null]).success).toBe(false);
    expect(SysOrgVoRowsSchema.safeParse([5]).success).toBe(false);
    expect(SysOrgVoRowsSchema.safeParse([[1]]).success).toBe(false);
  });
  it('SysDepartment/SysUserVO: thiếu id/danh tính fail, nullable/optional giữ nguyên', () => {
    // dot-2303 (partial-fix255): SysDepartmentRowsSchema siết
    // field-level cùng bằng chứng admin-ops DepartmentSchema
    // dot-2301 — fixture phải đủ field NOT NULL, name sai kiểu
    // fail thay nuốt null như guard shared-types cũ (chi tiết ở
    // dot2303-partial-fix255.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      parentId: null,
      // dot-2330 (partial-fix282): creatorCode/createTime NOT
      // NULL bắt buộc đủ 20/20 field entity.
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
    expect(SysDepartmentRowsSchema.safeParse([{ name: 'Thieu id' }]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([{ id: 2 }]).success).toBe(false);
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
    expect(src).not.toContain('flatMap');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
