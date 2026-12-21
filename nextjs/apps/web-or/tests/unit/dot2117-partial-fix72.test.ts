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

// dot-2117 (partial-fix72) đã đảo ở dot-2216 (partial-fix168):
// backend HIS.BaseAPI trả List<DrugUsageEntity>/
// List<DrugFormulationUsageVO> (SystemController),
// List<SysOrgVo>/List<SysDepartmentEntity>
// (OrgServiceController), rows List<SysUserVO>
// (SysUserController) — dòng rác/thiếu field bắt buộc là payload
// lệch spec, fail-closed thay vì lọc lặng. Dòng thật giữ nguyên
// output + guard field nullable cũ, rỗng thật [] giữ nguyên.
describe('dot-2117 web-or baseapi typed rows guard (partial-fix72, đảo dot-2216)', () => {
  it('DrugUsage: dòng thật giữ guard field cũ, dòng rác/thiếu yfId/yfCode/yfmc fail-closed', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: null, px: null },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: '1' },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    const good = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' };
    for (const badRow of [
      null, 5, 'x', [1], true,
      { yfCode: '2', yfmc: 'Thieu id' },
      { yfId: '2', yfmc: 'Thieu code' },
      { yfId: '2', yfCode: '2' },
      { yfId: 2, yfCode: '2', yfmc: 'Id so' },
      { yfId: '2', yfCode: null, yfmc: 'Code null' },
    ]) {
      expect(DrugUsageRowsSchema.safeParse([good, badRow]).success, JSON.stringify(badRow)).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object thật giữ guard nullable cũ, non-object fail-closed', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: '33', yfCode: '008', zt: null },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008', zt: null }),
    ]);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      expect.objectContaining({}),
    ]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '33' }, badRow]).success).toBe(false);
      expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, badRow]).success).toBe(false);
    }
  });
  it('SysDepartment/SysUserVO: thiếu id/danh tính fail-closed, nullable giữ null', () => {
    // dot-2310: fixture đủ field NOT NULL theo spec entity
    // (trước {id,name:null} qua nhờ nullableStr nuốt — nay
    // name null/thiếu field bắt buộc phải fail tường minh).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi',
      organizeId: 'o1', topOrganizeId: 'o1', zt: '1',
      mzzybz: 0, yjbz: true, parentId: null,
      // dot-2328 (partial-fix280): creatorCode/createTime NOT
      // NULL bắt buộc đủ 20/20 field entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    };
    expect(SysDepartmentRowsSchema.parse([
      dept,
      { ...dept, id: 'd2', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...dept, name: null }]).success).toBe(false);
    for (const badRow of [{ name: 'Thieu id' }, { id: 2 }, { id: null }, null, 'x']) {
      expect(SysDepartmentRowsSchema.safeParse([dept, badRow]).success).toBe(false);
    }
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: '123', zt: null },
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123', zt: null })]);
    for (const badRow of [
      { id: 'u2', account: 'thieu-org' },
      { id: 'u2', topOrganizeId: 'o1' },
      { topOrganizeId: 'o1', account: 'thieu-id' },
      'x', null,
    ]) {
      expect(users.safeParse([
        { id: 'u1', topOrganizeId: 'o1', account: '000000' }, badRow,
      ]).success).toBe(false);
    }
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng', () => {
    for (const schema of [
      DrugUsageRowsSchema, DrugFormulationUsageRowsSchema,
      SysOrgVoRowsSchema, SysDepartmentRowsSchema, SysUserVORowsSchema,
    ]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('baseapi typed rows là z.array(rowSchema) fail-closed, không lọc lặng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('flatMap');
  });
});
