import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiItemDetailsRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
  baseApiTypedRows,
} from '@/lib/baseapi';
import { z } from 'zod';

// dot-2216 (partial-fix168): đảo lọc lặng dot-2115/2117 ở tầng
// BFF BaseAPI web-or. Spec .NET trực tiếp (HIS.BaseAPI):
// SystemController GetMenuList/GetMenuListbyAppId
// BusResult<List<SysModuleVO>> (Data=null khi list null),
// GetRegAppList List<AuthAppVO>, GetItemDetailsList
// List<SysItemExtendVO>, GetMediUsageList List<DrugUsageEntity>
// (yfId/yfCode/yfmc string không nullable, py string?, px int?),
// GetDrugFormulationUsageList List<DrugFormulationUsageVO>;
// OrgServiceController OrgList List<SysOrgVo>, GetsysDepartList
// List<SysDepartmentEntity>; SysUserController GetSysUserPage
// PageResponseRow<List<SysUserVO>> (id/topOrganizeId/account
// [Required]). Dòng lệch spec phải lỗi tường minh; rỗng thật [],
// Data=null ở bản nullable và field nullable hợp lệ giữ nguyên.
describe('dot-2216 web-or baseapi fail-closed rows (partial-fix168)', () => {
  it('mọi schema dòng: 1 dòng rác lẫn dòng thật là fail, không thiếu dòng giả', () => {
    const cases: Array<[string, { safeParse: (v: unknown) => { success: boolean } }, unknown]> = [
      // dot-2349: record long da go; GetItemDetailsList typed thay the.
      ['BaseApiItemDetails', BaseApiItemDetailsRowsSchema, { type: 'cqfs', items: [{ name: 'Ra khu', code: '1', zt: '1' }] }],
      ['DrugUsage', DrugUsageRowsSchema, { yfId: '1', yfCode: '00001', yfmc: 'Uong' }],
      ['DrugFormulation', DrugFormulationUsageRowsSchema, { jxCode: '33', yfCode: '008' }],
      ['SysOrgVo', SysOrgVoRowsSchema, { organizeId: 'o1', name: 'Benh vien' }],
      // dot-2310: fixture đủ field NOT NULL theo spec entity.
      ['SysDepartment', SysDepartmentRowsSchema, {
        id: 'd1', code: 'KS01', name: 'Khoa nhi',
        organizeId: 'o1', topOrganizeId: 'o1', zt: '1',
        mzzybz: 0, yjbz: true, parentId: null,
        // dot-2328 (partial-fix280): creatorCode/createTime NOT
        // NULL bắt buộc đủ 20/20 field entity.
        creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      }],
      ['SysUserVO', SysUserVORowsSchema, { id: 'u1', topOrganizeId: 'o1', account: '000000' }],
    ];
    for (const [name, schema, good] of cases) {
      expect(schema.safeParse([good]).success, name).toBe(true);
      expect(schema.safeParse([]).success, name).toBe(true);
      for (const badRow of [null, 0, 'x', [good], true]) {
        expect(schema.safeParse([good, badRow]).success, `${name}:${String(badRow)}`).toBe(false);
        expect(schema.safeParse([badRow, good]).success, `${name}:${String(badRow)}`).toBe(false);
      }
    }
  });
  it('baseApiTypedRows generic: thiếu field bắt buộc fail, nullable hợp lệ giữ nguyên', () => {
    const schema = baseApiTypedRows(
      z.object({ id: z.string(), note: z.string().nullable().optional() }),
    );
    expect(schema.parse([{ id: '1', note: null }, { id: '2' }]))
      .toEqual([{ id: '1', note: null }, { id: '2' }]);
    expect(schema.safeParse([{ id: '1' }, { note: 'thieu id' }]).success).toBe(false);
    expect(schema.nullable().parse(null)).toBeNull();
    expect(schema.nullable().safeParse([{ id: '1' }, null]).success).toBe(false);
  });
  it('chỗ gọi giữ nullable/optional hợp lệ, không còn transform lọc ở baseapi', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    // dot-2275: GetsysDepartList + GetItemDetailsList service luon
    // tra List (ToList/ToListAsync) nen Data=null+SUCCESS lech spec
    // -> bo nullable o ca hai cho goi dictionary, fail-closed.
    expect(src.match(/BaseApiRowsSchema\.nullable\(\)/g)).toBeNull();
    expect(src).not.toContain('export const BaseApiRowsSchema');
    // dot-2261: GetSysUserPage đường svc siết rows bắt buộc mảng
    // đúng slice (SysUserSvcPageSchema), bỏ nullable/optional cũ
    // — spec ToPageListAsync luôn trả List, null là upstream hỏng.
    expect(src).toContain('SysUserSvcPageSchema((safePage - 1) * safeRows, safeRows)');
    expect(src).not.toContain('SysUserVORowsSchema.nullable()');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
  });
});
