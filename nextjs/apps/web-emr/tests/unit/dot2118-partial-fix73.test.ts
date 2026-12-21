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

// dot-2118 (partial-fix73) đã đảo ở dot-2224 (partial-fix176):
// baseApiTypedRows fail-closed thay lọc lặng dòng rác. Backend
// HIS.BaseAPI: List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75), rows
// List<SysUserVO> (SysUserController.cs:28).
describe('dot-2118/2224 web-emr baseapi typed rows guard (partial-fix73/176)', () => {
  it('DrugUsage: dòng thật + guard field cũ giữ nguyên; dòng rác/thiếu yfId/yfCode/yfmc fail-closed', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const badRow of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([{ yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' }, badRow]).success).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object thật giữ guard nullable cũ; non-object fail-closed', () => {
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
    for (const badRow of [null, 'x', 5, [1], true]) {
      expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '33' }, badRow]).success).toBe(false);
      expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, badRow]).success).toBe(false);
    }
  });
  it('SysDepartment/SysUserVO: thiếu id/danh tính fail-closed, không bịa, nullable giữ null', () => {
    // dot-2307 (partial-fix259): SysDepartmentRowsSchema siết
    // field-level (mẫu web-mrms dot-2300/web-sett dot-2303/
    // web-base-hosp dot-2304/web-base-web dot-2305/web-cis
    // dot-2306) — fixture phải đủ field NOT NULL, name sai kiểu
    // fail thay nuốt null như guard shared-types cũ (chi tiết ở
    // dot2307-partial-fix259.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      parentId: null,
      // dot-2323: creatorCode/createTime NOT NULL theo spec.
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
    for (const badRow of [{ name: 'Thieu id' }, { id: 2 }, null]) {
      expect(SysDepartmentRowsSchema.safeParse([dept, badRow]).success).toBe(false);
    }
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
    for (const badRow of [{ id: 'u2', account: 'thieu-org' }, 'x', null]) {
      expect(users.safeParse([{ id: 'u1', topOrganizeId: 'o1', account: '000000' }, badRow]).success).toBe(false);
    }
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng, 0 dòng hợp lệ fail-closed', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('baseapi không còn lọc lặng typed rows / passthrough trần của BaseAPI', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
