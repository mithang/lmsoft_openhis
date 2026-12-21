import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  baseApiTypedRows,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';
import {
  DepartSchema, NationSchema, NationalitySchema, PatiAreaSchema, StaffDutySchema,
} from '@/lib/catalog';

// dot-2224 (partial-fix176): baseApiTypedRows (BaseAPI/catalog) đảo
// lọc lặng dot-2118 -> fail-closed, mẫu typedRows dot-2222. Spec
// .NET HIS.BaseAPI: BusResult<List<Entity/VO>> — SystemController
// .cs:162,174,115,126; OrgServiceController.cs:41,59,75,91;
// SysUserController.cs:28. Field danh tính PK/[Required]:
// DrugUsageEntity.cs:13-22, SysDepartmentEntity.cs:15-16,
// SysUserVEntity.cs:19-32; field nullable đã qua guard cũ nên
// dòng hợp lệ không trượt rowSchema.
const ALL_SCHEMAS = [
  DrugUsageRowsSchema, DrugFormulationUsageRowsSchema, SysOrgVoRowsSchema,
  SysDepartmentRowsSchema, SysUserVORowsSchema,
  baseApiTypedRows(DepartSchema), baseApiTypedRows(NationSchema),
  baseApiTypedRows(NationalitySchema), baseApiTypedRows(StaffDutySchema),
  baseApiTypedRows(PatiAreaSchema),
];
describe('dot-2224 web-emr baseApiTypedRows fail-closed (partial-fix176)', () => {
  it('rỗng thật giữ rỗng; không phải mảng fail-closed mọi schema', () => {
    for (const schema of ALL_SCHEMAS) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, true]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('bất kỳ dòng rác nào lẫn dòng thật cũng fail-closed (không thiếu dòng giả)', () => {
    const valid: Array<[typeof ALL_SCHEMAS[number], unknown]> = [
      [DrugUsageRowsSchema, { yfId: '1', yfCode: '00001', yfmc: 'Uong' }],
      [DrugFormulationUsageRowsSchema, { jxCode: '33', yfCode: '008' }],
      [SysOrgVoRowsSchema, { organizeId: 'o1', name: 'Benh vien' }],
      // dot-2307 (partial-fix259) + dot-2323 (creatorCode/
      // createTime): fixture đủ field NOT NULL theo spec.
      [SysDepartmentRowsSchema, {
        id: 'd1', code: 'KS01', name: 'Khoa nhi', organizeId: 'o1',
        topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
        parentId: null,
        creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      }],
      [SysUserVORowsSchema, { id: 'u1', topOrganizeId: 'o1', account: '000000' }],
      // dot-2317: fixture khoa du field NOT NULL theo spec.
      [baseApiTypedRows(DepartSchema), {
        id: 'd1', code: 'KS01', name: 'Khoa', organizeId: 'o1',
        topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
        creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      }],
      [baseApiTypedRows(NationSchema), { mzCode: '01', mzmc: 'Kinh' }],
      [baseApiTypedRows(NationalitySchema), { gjCode: 'VN', gjmc: 'Viet Nam' }],
      [baseApiTypedRows(StaffDutySchema), { staffGh: '000000', dutyCode: 'BS' }],
      [baseApiTypedRows(PatiAreaSchema), { bqCode: 'B1', bqmc: 'Khu 1' }],
    ];
    for (const [schema, row] of valid) {
      expect(schema.parse([row])).toHaveLength(1);
      for (const badRow of [null, 5, 'x', [1], true]) {
        expect(schema.safeParse([row, badRow]).success).toBe(false);
        expect(schema.safeParse([badRow, row]).success).toBe(false);
      }
    }
  });
  it('nullable/optional ở caller giữ nguyên; field nullable hợp lệ không vỡ', () => {
    expect(baseApiTypedRows(DepartSchema).nullable().parse(null)).toBeNull();
    expect(SysUserVORowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(SysOrgVoRowsSchema.parse([{ organizeId: null, name: null }]))
      .toEqual([expect.objectContaining({ organizeId: null, name: null })]);
    expect(DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Uong', py: null, px: null, zt: null },
    ])).toHaveLength(1);
    expect(baseApiTypedRows(NationSchema).parse([{ mzId: null, mzCode: null, zt: null }]))
      .toHaveLength(1);
  });
  it('thiếu/sai kiểu field danh tính bắt buộc fail-closed, không lọc lặng', () => {
    expect(DrugUsageRowsSchema.safeParse([{ yfCode: '1', yfmc: 'Uong' }]).success).toBe(false);
    expect(DrugUsageRowsSchema.safeParse([{ yfId: '1', yfmc: 'Uong' }]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([{ name: 'Khoa' }]).success).toBe(false);
    expect(SysUserVORowsSchema.safeParse([{ id: 'u1', account: '000000' }]).success).toBe(false);
    expect(SysUserVORowsSchema.safeParse([{ id: 'u1', topOrganizeId: 'o1' }]).success).toBe(false);
  });
  it('source lock: không còn lọc lặng trong baseapi; catalog hết nullable dot-2264', () => {
    const baseapi = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(baseapi).toContain('return z.array(rowSchema);');
    expect(baseapi).not.toContain('rows.flatMap(');
    expect(baseapi).not.toContain('Không có dòng dữ liệu hợp lệ');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    // dot-2264: Data=null kèm SUCCESS lệch spec 5 endpoint List
    // (xem dot2264-partial-fix216.test.ts), không còn nullable→[].
    expect(catalog).toContain('baseApiTypedRows(rowSchema),');
    expect(catalog).not.toContain('baseApiTypedRows(rowSchema).nullable()');
  });
});
