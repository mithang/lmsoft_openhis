import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
} from '@/lib/baseapi';

// dot-2118 (partial-fix73) loc dong rac lang; dot-2288
// (verify280 partial-fix240, mau mobile dot-2286) doi chieu spec
// .NET tung endpoint (SystemController.cs:162-165/174-177 SUCCESS
// vo dieu kien List tu ToListAsync/Adapt; OrgServiceController.
// cs:41-50/75-82 FAIL khi OrganizeId trang, con lai SUCCESS
// List, khong nhanh Data=null) -> strict fail-closed. Ky vong
// loc lang cu cap nhat tai day; chi tiet spec o
// dot2288-partial-fix240.test.ts.
describe('dot-2118/2288 web-sso baseapi typed rows strict (partial-fix73/240)', () => {
  it('DrugUsage: dong that + guard field cu pass, dong rac/thieu yfId/yfCode/yfmc fail (dot-2288)', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const bad of [null, 5, 'x', [1], true,
      { yfCode: '2', yfmc: 'Thieu id' },
      { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([rows[0], bad]).success).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object that giu guard nullable cu, non-object fail (dot-2288)', () => {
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
    for (const bad of [null, 'x', 5, [1], true]) {
      expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '33' }, bad]).success).toBe(false);
      expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, bad]).success).toBe(false);
    }
  });
  it('SysDepartment: thieu id fail tuong minh, khong bia danh tinh (dot-2288, fixture dung spec dot-2312)', () => {
    // dot-2331 (partial-fix283): creatorCode/createTime NOT
    // NULL bắt buộc đủ 20/20 field entity.
    const goodDept = { id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477' };
    expect(SysDepartmentRowsSchema.parse([
      { ...goodDept, parentId: null },
      { ...goodDept, id: 'd2', name: 'Khoa nhi', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    // dot-2312: name sai kieu/thieu field NOT NULL khong con nuot null.
    for (const bad of [{ name: 'Thieu id' }, { id: 2 }, { id: 'd1', name: {} }, null]) {
      expect(SysDepartmentRowsSchema.safeParse([goodDept, bad]).success).toBe(false);
    }
  });
  it('data khong phai mang/null fail-closed, mang rong that giu rong, dong rac fail', () => {
    for (const schema of [DrugUsageRowsSchema, DrugFormulationUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('baseapi strict z.array(rowSchema) dot-2288, khong loc lang/passthrough tran', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('rows.flatMap');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
