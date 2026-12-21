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

// dot-2118 (partial-fix73): BaseAPI z.array(XSchema) strict còn trần
// — 1 dòng rác/thiếu field bắt buộc vỡ cả danh sách. Backend
// HIS.BaseAPI: List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75), rows
// List<SysUserVO> (SysUserController.cs:28). Mẫu dot-2117.
describe('dot-2118 web-base-hosp baseapi typed rows guard (partial-fix73)', () => {
  it('DrugUsage: lọc dòng rác/thiếu yfId/yfCode/yfmc, giữ dòng thật + guard field cũ', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      null, 5, 'x', [1], true,
      { yfCode: '2', yfmc: 'Thieu id' },
      { yfId: 2, yfCode: '2', yfmc: 'Id so' },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
  });
  it('DrugFormulation/SysOrgVo: lọc non-object, object thật giữ guard nullable cũ', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, null, 'x', { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, 5, [1], {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
  });
  it('SysDepartment/SysUserVO: thiếu id/danh tính bị bỏ, không bịa, nullable giữ null', () => {
    expect(SysDepartmentRowsSchema.parse([
      { id: 'd1', name: {} }, { name: 'Thieu id' }, { id: 2 }, null,
      { id: 'd2', name: 'Khoa nhi', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
      { id: 'u2', account: 'thieu-org' },
      'x',
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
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
