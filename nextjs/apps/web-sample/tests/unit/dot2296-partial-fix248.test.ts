import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
} from '@/lib/baseapi';

// dot-2296 (verify288 partial-fix248): đảo lọc lặng dot-2117.
// Spec .NET: GetMediUsageList/GetDrugFormulationUsageList
// (SystemController.cs:162,174) + OrgList/GetsysDepartList
// (OrgServiceController.cs:41,75) SUCCESS vô điều kiện với
// List<...> từ ToListAsync/Adapt — không nhánh Data null, phần
// tử luôn object entity/VO. Riêng GetMenuList
// (SystemController.cs:45-52) Data=null+SUCCESS là rỗng thật
// (service SysConfigDmnService.cs:189,207,237 trả null/default).
// dot-2383: export record lỏng BaseApiRowsSchema đã gỡ hẳn
// (không caller production, menu typed dot-2346) — test này
// bỏ phần tự kiểm export đó, khóa gỡ ở dot2383-partial-fix335.
describe('dot-2296 web-sample baseapi strict rows (partial-fix248)', () => {
  it('typed rows: dòng hợp lệ + guard field cũ giữ nguyên, [] thật giữ []', () => {
    expect(DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ])).toEqual([
      expect.objectContaining({ yfId: '1', py: null, px: null }),
      expect.objectContaining({ yfId: '3', px: -2, yplx: '1' }),
    ]);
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
    // dot-2313: fixture cũ {id:'d1', name:{}} pass thành
    // name:null lệch spec SysDepartmentEntity (Name String
    // non-nullable) — nay fixture đúng spec + name sai kiểu fail.
    const goodDept = { id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', parentId: null, py: 'KN', zt: '1', ybksbm: null, zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', lastModifyTime: null, lastModifierCode: null, px: null, iscz: null, ybksbm2: null };
    expect(SysDepartmentRowsSchema.parse([
      goodDept, { ...goodDept, id: 'd2', name: 'Khoa nhi', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: 'Khoa noi', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...goodDept, name: {} }]).success).toBe(false);
    for (const schema of [
      DrugUsageRowsSchema, DrugFormulationUsageRowsSchema,
      SysOrgVoRowsSchema, SysDepartmentRowsSchema,
    ]) {
      expect(schema.parse([])).toEqual([]);
    }
  });

  it('typed rows: 1 dòng rác/thiếu danh tính fail-closed, không lọc lặng', () => {
    const validDrug = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' };
    for (const junk of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([validDrug, junk]).success).toBe(false);
    }
    const goodDept = { id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', parentId: null, py: 'KN', zt: '1', ybksbm: null, zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', lastModifyTime: null, lastModifierCode: null, px: null, iscz: null, ybksbm2: null };
    for (const junk of [null, 'x', 5, [1]]) {
      expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: 'a' }, junk]).success).toBe(false);
      expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, junk]).success).toBe(false);
      expect(SysDepartmentRowsSchema.safeParse([goodDept, junk]).success).toBe(false);
    }
    expect(SysDepartmentRowsSchema.safeParse([goodDept, { name: 'Thieu id' }]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([goodDept, { id: 2 }]).success).toBe(false);
  });

  it('typed rows: Data null/thiếu/không phải mảng fail-closed (không nhánh null theo spec)', () => {
    for (const schema of [
      DrugUsageRowsSchema, DrugFormulationUsageRowsSchema,
      SysOrgVoRowsSchema, SysDepartmentRowsSchema,
    ]) {
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });

  it('menu: Data=null+SUCCESS rỗng thật -> [], dòng object giữ nguyên, dòng rác fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2346: fixture cũ [{id,name},{}] lọt record lỏng lệch
    // spec SysModuleVO (zt [Required]) — nay dòng đủ danh
    // tính/zt giữ nguyên, {} fail-closed.
    expect(BaseApiMenuRowsSchema.parse([{ id: 'm1', name: 'Menu', zt: '1' }])).toEqual([
      { id: 'm1', name: 'Menu', zt: '1' },
    ]);
    expect(BaseApiMenuRowsSchema.safeParse([{}]).success).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse([{ id: 'm1', name: 'Menu' }]).success).toBe(false);
    for (const bad of [undefined, {}, 'x', 5, [{ id: 'm1' }, null], [{ id: 'm1' }, 'x'], [[1]]]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('source-lock: helper strict, getMenuList dùng menu schema nullable', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    // dot-2346 typed SysModuleRowSchema thay record lỏng.
    expect(src).toContain('.array(SysModuleRowSchema)');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    expect(src).toContain("'/api/system/GetMenuList', envelope(req), BaseApiMenuRowsSchema");
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
  });
});
