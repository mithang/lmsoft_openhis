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

// dot-2118 (partial-fix73): backend HIS.BaseAPI:
// List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75), rows
// List<SysUserVO> (SysUserController.cs:28). dot-2188 (verify181)
// bỏ lọc lặng của dot-2118: dòng rác/thiếu field bắt buộc
// fail-closed, guard field nullable cũ giữ nguyên.
describe('dot-2118 web-base-hosp baseapi typed rows guard (partial-fix73)', () => {
  it('DrugUsage: dòng rác/thiếu yfId/yfCode/yfmc fail-closed, giữ dòng thật + guard field cũ', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    const good = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' };
    for (const bad of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([good, bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: non-object fail-closed, object thật giữ guard nullable cũ', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '1' }, null]).success).toBe(false);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
    for (const bad of [5, [1], null]) {
      expect(SysOrgVoRowsSchema.safeParse([{}, bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('SysDepartment/SysUserVO: thiếu id/danh tính fail-closed, không bịa, nullable giữ null', () => {
    // dot-2304 (partial-fix256): SysDepartmentRowsSchema siết
    // field-level (mẫu web-mrms dot-2300/web-sett dot-2303) —
    // fixture phải đủ field NOT NULL, name sai kiểu fail thay
    // nuốt null như guard shared-types cũ (chi tiết ở
    // dot2304-partial-fix256.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      parentId: null,
      // dot-2320: creatorCode/createTime NOT NULL duong svc.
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
    for (const bad of [{ name: 'Thieu id' }, { id: 2 }, null]) {
      expect(SysDepartmentRowsSchema.safeParse([dept, bad]).success, JSON.stringify(bad)).toBe(false);
    }
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
    for (const bad of [{ id: 'u2', account: 'thieu-org' }, 'x']) {
      expect(users.safeParse([{ id: 'u1', topOrganizeId: 'o1', account: '000000' }, bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng, dòng rác fail-closed', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('baseapi không còn z.array strict/passthrough trần của BaseAPI', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    for (const raw of [
      'z.array(DrugUsageSchema)', 'z.array(DrugFormulationUsageSchema)',
      'z.array(SysOrgVoSchema)', 'z.array(SysDepartmentSchema)',
      'z.array(SysUserVOSchema)', 'z.array(z.object({}).passthrough())',
    ]) {
      expect(src).not.toContain(raw);
    }
  });
});
