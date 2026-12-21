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

// dot-2118 (partial-fix73) lọc dòng rác typed — dot-2237
// (partial-fix189) ĐẢO fail-closed: backend HIS.BaseAPI
// List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75), rows
// List<SysUserVO> (SysUserController.cs:28); phần tử luôn object
// entity/VO, field danh tính bắt buộc theo rowSchema hiện có,
// field nullable/optional qua guard cũ giữ nguyên.
describe('dot-2118/2237 web-mrqc baseapi typed rows fail-closed', () => {
  it('DrugUsage: dòng thật + guard field cũ giữ nguyên, rác/thiếu danh tính fail', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const junk of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([{ yfId: '1', yfCode: '00001', yfmc: 'A' }, junk]).success).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object thật giữ guard nullable cũ, non-object fail', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: 33 }, null]).success).toBe(false);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', name: 'Benh vien' }, {},
    ])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
    expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, 5]).success).toBe(false);
    expect(SysOrgVoRowsSchema.safeParse([[1]]).success).toBe(false);
  });
  it('SysDepartment/SysUserVO: dòng thật giữ nguyên, thiếu danh tính fail, nullable giữ null', () => {
    // dot-2309 (partial-fix261): fixture cập nhật đủ field NOT
    // NULL theo spec GetsysDepartList (id/code/name/organizeId/
    // topOrganizeId/zt/mzzybz/yjbz) — trước đây {id,name:{}}
    // qua nhờ guard nullableStr nuốt sai kiểu thành null; nay
    // name sai kiểu/thiếu field bắt buộc fail-closed (xem
    // dot2309-partial-fix261.test.ts). Nullable thật
    // (parentId/py/ybksbm/zxks/zlks) null giữ nguyên.
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: true,
      // dot-2327 (partial-fix279): creatorCode/createTime NOT
      // NULL bắt buộc đủ 20/20 field entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      parentId: null, py: null, ybksbm: null, zxks: null, zlks: null,
    };
    expect(SysDepartmentRowsSchema.parse([
      dept,
      { ...dept, id: 'd2', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: 'Khoa nhi', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...dept, name: {} }]).success).toBe(false);
    for (const junk of [{ name: 'Thieu id' }, { id: 2 }, null]) {
      expect(SysDepartmentRowsSchema.safeParse([dept, junk]).success).toBe(false);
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
    expect(users.safeParse(['x']).success).toBe(false);
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng thật', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('baseapi không còn lọc lặng typed/passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).toContain('return z.array(rowSchema);');
  });
});
