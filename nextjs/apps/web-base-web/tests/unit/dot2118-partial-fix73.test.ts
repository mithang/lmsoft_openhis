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

// dot-2118 (partial-fix73) lọc dòng rác typed — dot-2239
// (partial-fix191) ĐẢO fail-closed: backend HIS.BaseAPI
// List<DrugUsageEntity>/List<DrugFormulationUsageVO>
// (SystemController.cs:162,174), List<SysOrgVo>/
// List<SysDepartmentEntity> (OrgServiceController.cs:41,75), rows
// List<SysUserVO> (SysUserController.cs:28); phần tử luôn object
// entity/VO, field danh tính bắt buộc theo rowSchema hiện có,
// field nullable/optional qua guard cũ giữ nguyên.
describe('dot-2118/2239 web-base-web baseapi typed rows fail-closed', () => {
  it('DrugUsage: dòng thật giữ nguyên, rác/thiếu danh tính fail', () => {
    // Vòng 40 S2: DrugUsage typed từng trường tại baseapi —
    // fixture đủ trường spec gốc (yfId/yfCode/yfmc/yplx/audit
    // bắt buộc, zt '1' đúng lọc endpoint), py/px sai kiểu fail
    // thay nuốt null như guard dùng chung cũ (chi tiết ở
    // round40-s2-drugusage-typed.test.ts).
    const audit = {
      createTime: '2019-04-18T20:40:16.623',
      creatorCode: 'root',
      lastModifyTime: null,
      lastModifierCode: null,
      zt: '1',
    };
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: null, px: null, yplx: '2', ...audit },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: '1', ...audit },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    expect(
      DrugUsageRowsSchema.safeParse([
        { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity, yplx: '2', ...audit },
      ]).success,
    ).toBe(false);
    for (const junk of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, { yfId: 2, yfCode: '2', yfmc: 'Id so' }]) {
      expect(DrugUsageRowsSchema.safeParse([{ yfId: '1', yfCode: '00001', yfmc: 'A', yplx: '1', ...audit }, junk]).success).toBe(false);
    }
  });
  it('DrugFormulation/SysOrgVo: object thật giữ nguyên, non-object fail', () => {
    // Vòng 61 S4: hai họ này typed từng trường tại baseapi —
    // fixture đủ trường spec gốc (jxCode/yfCode/zt='1';
    // organizeId/topOrganizeId/name/zt='1'), mã số/object và
    // dòng {} fail thay guard nullable cũ nuốt thành null
    // (chi tiết ở round61-s4-typed.test.ts).
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: '33', yfCode: '008', zt: '1' },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008', zt: '1' }),
    ]);
    expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: 33 }, null]).success).toBe(false);
    const org = {
      topOrganizeId: 'top-1', organizeId: 'o1', name: 'Benh vien', zt: '1',
    };
    expect(SysOrgVoRowsSchema.parse([org])).toEqual([
      expect.objectContaining({ organizeId: 'o1', name: 'Benh vien' }),
    ]);
    expect(SysOrgVoRowsSchema.safeParse([org, 5]).success).toBe(false);
    expect(SysOrgVoRowsSchema.safeParse([[1]]).success).toBe(false);
  });
  it('SysDepartment/SysUserVO: dòng thật giữ nguyên, thiếu danh tính fail, nullable giữ null', () => {
    // dot-2305 (partial-fix257): SysDepartmentRowsSchema siết
    // field-level (mẫu web-mrms dot-2300/web-sett dot-2303/
    // web-base-hosp dot-2304) — fixture phải đủ field NOT NULL,
    // name sai kiểu fail thay nuốt null như guard shared-types
    // cũ (chi tiết ở dot2305-partial-fix257.test.ts).
    const dept = {
      id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
      topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
      parentId: null,
      // dot-2321 (partial-fix273): creatorCode/createTime bat
      // buoc theo spec (dot2321-partial-fix273.test.ts).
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
    for (const junk of [{ name: 'Thieu id' }, { id: 2 }, null]) {
      expect(SysDepartmentRowsSchema.safeParse([dept, junk]).success).toBe(false);
    }
    const users = SysUserVORowsSchema.nullable().optional();
    expect(users.parse(null)).toBeNull();
    expect(users.parse(undefined)).toBeUndefined();
    // Vòng 62 S4: gh số không còn ép thành chuỗi '123' qua guard
    // dùng chung — field phụ SysUserVO sai kiểu fail-closed.
    expect(users.safeParse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: 123 },
    ]).success).toBe(false);
    expect(users.parse([
      { id: 'u1', topOrganizeId: 'o1', account: '000000', gh: '123' },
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
  it('baseapi không còn lọc lặng typed rows', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
    expect(src).toContain('return z.array(rowSchema);');
  });
});
