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

// dot-2117 (partial-fix72) từng lọc dòng rác lặng; dot-2296
// (verify288 partial-fix248) đảo sang strict fail-closed theo
// spec .NET trực tiếp (List<DrugUsageEntity>/
// List<DrugFormulationUsageVO> SystemController.cs:162,174;
// List<SysOrgVo>/List<SysDepartmentEntity>
// OrgServiceController.cs:41,75 — SUCCESS vô điều kiện, phần tử
// luôn object entity/VO, không nhánh Data null). Chi tiết khóa ở
// dot2296-partial-fix248.test.ts; file này giữ guard field cũ +
// SysUserVO strict dot-2285.
describe('dot-2117 web-sample baseapi typed rows guard (partial-fix72, strict từ dot-2296)', () => {
  it('DrugUsage: dòng thật giữ guard field cũ, dòng rác/thiếu yfId fail-closed', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const junk of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([rows[0], junk]).success).toBe(false);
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
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: 'a' }, null]).success).toBe(false);
    expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, 5]).success).toBe(false);
  });
  it('SysDepartment thiếu id fail; SysUserVO strict từ dot-2285 (không lọc lặng/nullable)', () => {
    // dot-2313: fixture cũ {id:'d1', name:{}} pass thành
    // name:null lệch spec SysDepartmentEntity (Name String
    // non-nullable) — nay fixture đúng spec + name sai kiểu fail.
    const goodDept = { id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', parentId: null, py: 'KN', zt: '1', ybksbm: null, zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', lastModifyTime: null, lastModifierCode: null, px: null, iscz: null, ybksbm2: null };
    expect(SysDepartmentRowsSchema.parse([
      goodDept,
      { ...goodDept, id: 'd2', name: 'Khoa nhi', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: 'Khoa noi', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...goodDept, name: {} }]).success).toBe(false);
    for (const junk of [{ name: 'Thieu id' }, { id: 2 }, null]) {
      expect(SysDepartmentRowsSchema.safeParse([goodDept, junk]).success).toBe(false);
    }
    // dot-2285: rows SysUserVO luôn List đúng slice theo spec
    // SysUserController — dòng thiếu danh tính/dòng rác/null
    // fail-closed thay lọc lặng, guard field nullable giữ nguyên.
    expect(SysUserVORowsSchema.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
    ])).toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
    for (const bad of [
      null,
      undefined,
      [
        { id: 'u1', topOrganizeId: 'o1', account: '000000' },
        { id: 'u2', account: 'thieu-org' },
      ],
      [{ id: 'u1', topOrganizeId: 'o1', account: '000000' }, 'x'],
    ]) {
      expect(SysUserVORowsSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
      // Toàn dòng rác: fail-closed, không rỗng giả.
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('baseapi không còn lọc lặng/passthrough trần của BaseAPI', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    for (const raw of [
      'rows.filter(', 'flatMap', 'z.array(z.object({}).passthrough())',
      'z.array(z.unknown())',
    ]) {
      expect(src).not.toContain(raw);
    }
    expect(src).toContain('return z.array(rowSchema);');
  });
});
