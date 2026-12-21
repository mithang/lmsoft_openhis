import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BaseApiMenuRowsSchema,
  BaseApiRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
} from '../base-api';

// dot-2286 (verify278 partial-fix238): đóng residual mobile
// BaseApiRowsSchema/baseApiTypedRows lọc lặng cho menu/org/depart/
// drug. Spec .NET trực tiếp:
// - GetMenuList SystemController.cs:45-52 SUCCESS Data=list!=null
//   ?Adapt:null; SysConfigDmnService.cs:180,189,207,237 trả
//   default/null khi 0 module/vai trò không có module -> null là
//   rỗng thật, chỉ menu được nullable->[].
// - OrgList OrgServiceController.cs:41-50 + SysOrgDmnService.cs:
//   11-27 Adapt<List> từ ToListAsync, không nhánh null -> strict.
// - GetsysDepartList OrgServiceController.cs:75-82 +
//   SysDepartmentDmnService.cs:22-25 FindAllWithAttr ToListAsync,
//   không nhánh null -> strict.
// - GetMediUsageList/GetDrugFormulationUsageList
//   SystemController.cs:162-165/174-177 SUCCESS vô điều kiện;
//   SysMedicineService.cs:77-84/120-123 luôn List -> strict.
describe('dot-2286 mobile base-api rows fail-closed (partial-fix238)', () => {
  it('menu: null/[] là rỗng thật, dòng thật giữ nguyên, dòng rác fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2335: menu typed SysModuleVO — id/name/zt bắt buộc.
    expect(BaseApiMenuRowsSchema.parse([{ id: 'm1', name: 'Menu', zt: '1' }]))
      .toEqual([{ id: 'm1', name: 'Menu', zt: '1' }]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(
        BaseApiMenuRowsSchema.safeParse([{ id: 'm1', name: 'Menu', zt: '1' }, junk]).success,
      ).toBe(false);
    }
    for (const bad of [undefined, {}, 'x', 5]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('org/depart (BaseApiRowsSchema): null fail, [] rỗng thật, dòng rác fail', () => {
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRowsSchema.parse([{ organizeId: 'o1' }, { id: 'd1' }]))
      .toEqual([{ organizeId: 'o1' }, { id: 'd1' }]);
    expect(BaseApiRowsSchema.safeParse(null).success).toBe(false);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(BaseApiRowsSchema.safeParse([{ id: '1' }, junk]).success).toBe(false);
    }
  });

  it('drug: null fail, [] rỗng thật, field nullable hợp lệ giữ nguyên', () => {
    expect(DrugUsageRowsSchema.parse([])).toEqual([]);
    expect(DrugFormulationUsageRowsSchema.parse([])).toEqual([]);
    expect(DrugUsageRowsSchema.safeParse(null).success).toBe(false);
    expect(DrugFormulationUsageRowsSchema.safeParse(null).success).toBe(false);
    const usage = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Uong', py: null, px: null, yplx: null, zt: '1' },
    ]);
    expect(usage[0]).toMatchObject({ yfId: '1', py: null, px: null, yplx: null });
    expect(DrugFormulationUsageRowsSchema.parse([{ jxCode: null, yfCode: null, zt: null }]))
      .toEqual([expect.objectContaining({ jxCode: null, yfCode: null, zt: null })]);
    // 1 dòng thật + 1 dòng rác/thiếu danh tính: trước đây lọc lặng
    // thành danh sách thiếu dòng, nay fail toàn bộ.
    const good = { yfId: '1', yfCode: '00001', yfmc: 'Uong' };
    for (const junk of [null, {}, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: '2', yfmc: 'Thieu code' }]) {
      expect(DrugUsageRowsSchema.safeParse([good, junk]).success).toBe(false);
    }
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '1' }, null]).success).toBe(false);
  });

  it('caller khóa đúng schema từng endpoint, không còn lọc lặng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    const menuFn = src.slice(
      src.indexOf('export async function probeMenuList'),
      src.indexOf('export async function probeOrgList'),
    );
    expect(menuFn).toContain('BaseApiMenuRowsSchema');
    const orgFn = src.slice(
      src.indexOf('export async function probeOrgList'),
      src.indexOf('export async function probeDepartList'),
    );
    // dot-2334: org/depart nay schema typed fail-closed riêng.
    expect(orgFn).toContain('SysOrgVoRowsSchema');
    expect(orgFn).not.toContain('Menu');
    const departFn = src.slice(
      src.indexOf('export async function probeDepartList'),
      src.indexOf('export async function probeSysUserPage'),
    );
    expect(departFn).toContain('SysDepartmentRowsSchema');
    expect(departFn).not.toContain('Menu');
    expect(src).toContain('export const BaseApiRowsSchema = z.array(z.record(z.string(), z.unknown()));');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
  });
});
