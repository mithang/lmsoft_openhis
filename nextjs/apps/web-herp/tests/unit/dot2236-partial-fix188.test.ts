import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  BaseApiRegAppRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';

// dot-2236 (partial-fix188): web-herp BaseAPI rows bỏ lọc lặng
// dot-2116/2118, fail-closed theo spec .NET trực tiếp HIS.BaseAPI:
// - GetMenuList List<SysModuleVO> (SystemController.cs:45),
//   GetRegAppList List<AuthAppVO> (cs:148), GetMediUsageList
//   List<DrugUsageEntity> (cs:162), GetDrugFormulationUsageList
//   List<DrugFormulationUsageVO> (cs:174), OrgList List<SysOrgVo>
//   (OrgServiceController.cs:41), GetsysDepartList
//   List<SysDepartmentEntity> (cs:75), GetSysUserPage rows
//   List<SysUserVO> (SysUserController.cs:28) — phần tử luôn object
//   entity/VO, không null/vô hướng/mảng lồng.
// - Riêng menu Data=null + SUCCESS khi service trả null/default
//   (SystemController.cs:52 + SysConfigDmnService.cs:180,189,207,237)
//   = rỗng thật -> []. GetRegAppList không nhánh null nên strict.
// - Field danh tính bắt buộc theo rowSchema hiện có; field nullable
//   hợp lệ (guard cũ) giữ nguyên, [] rỗng thật giữ nguyên,
//   .nullable()/.optional() ở caller GetSysUserPage giữ nguyên.
describe('dot-2236 web-herp baseapi rows fail-closed (partial-fix188)', () => {
  it('menu: null rỗng thật -> [], dòng thật giữ nguyên, dòng rác fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2340: dòng 2 cũ thiếu name/zt [Required] theo spec
    // SysModuleVO -> bổ sung, parentId null giữ nguyên.
    const rows = [
      { id: 'm1', name: 'Menu', zt: '1' },
      { id: 'm2', name: 'Menu con', zt: '1', parentId: null },
    ];
    expect(BaseApiMenuRowsSchema.parse(rows)).toEqual(rows);
    for (const bad of [undefined, {}, 'x', 5, [null], [{ id: 'm1' }, 5], [[1]], [true]]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('ứng dụng (GetRegAppList): mảng object strict, null/dòng rác fail, [] giữ', () => {
    // dot-2350: fixture cũ {appId} thiếu authId/appName/
    // domain [Required] theo spec AuthAppVO -> bổ sung
    // (domain trắng hợp lệ thật, probe 8/12); {appId} nay
    // fail-closed (chi tiết dot2350-partial-fix302.test.ts).
    const app = { authId: 'a1', appId: 'Herp', appName: 'Vat tu', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([app])).toEqual([app]);
    for (const bad of [null, undefined, {}, 'x', [null], [{ appId: 'Herp' }], [app, 'x'], [[1]]]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('typed rows: dòng thật + guard nullable cũ giữ, 1 dòng rác/thiếu danh tính fail cả danh sách', () => {
    const drug = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(drug).toHaveLength(2);
    expect(drug[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(drug[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    for (const bad of [
      [{ yfId: '1', yfCode: 'a', yfmc: 'b' }, null],
      [{ yfCode: '2', yfmc: 'Thieu id' }],
      [{ yfId: 2, yfCode: '2', yfmc: 'Id so' }],
    ]) {
      expect(DrugUsageRowsSchema.safeParse(bad).success).toBe(false);
    }

    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: 'a' }, 'x']).success).toBe(false);

    expect(SysOrgVoRowsSchema.parse([{ organizeId: 'o1', name: 'Benh vien' }, {}])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
      {},
    ]);
    expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, 5]).success).toBe(false);

    // dot-2308 (partial-fix260): SysDepartmentRowsSchema siết
    // field-level (mẫu web-mrms dot-2300..web-emr dot-2307) —
    // fixture phải đủ field NOT NULL, name sai kiểu fail thay
    // nuốt null như guard shared-types cũ (chi tiết ở
    // dot2308-partial-fix260.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      // dot-2324: creatorCode/createTime NOT NULL theo spec entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      parentId: null,
    };
    expect(SysDepartmentRowsSchema.parse([
      dept, { ...dept, id: 'd2', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', name: 'Khoa nhi', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    expect(SysDepartmentRowsSchema.safeParse([{ ...dept, name: {} }]).success).toBe(false);
    for (const bad of [[{ name: 'Thieu id' }], [dept, { id: 2 }], [dept, null]]) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success).toBe(false);
    }

    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    expect(users.parse([{ id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 }]))
      .toEqual([expect.objectContaining({ account: '000000', gh: '123' })]);
    expect(users.safeParse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000' },
      { id: 'u2', account: 'thieu-org' },
    ]).success).toBe(false);
  });

  it('data không phải mảng fail-closed, [] rỗng thật giữ nguyên mọi schema typed', () => {
    for (const schema of [DrugUsageRowsSchema, SysOrgVoRowsSchema, SysDepartmentRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x']]) {
        expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    }
  });

  it('caller: menu dùng schema nullable-rỗng, ứng dụng strict, không còn lọc lặng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain("'/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema");
    expect(src).toContain("'/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema");
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
  });
});
