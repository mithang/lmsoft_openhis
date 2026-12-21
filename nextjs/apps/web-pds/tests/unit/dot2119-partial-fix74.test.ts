import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MedicineSchema, PharmacyDeptSchema, StockRowSchema, typedRows,
} from '@/lib/pds-api';
import { SysItemDetailSchema, SysItemGroupSchema } from '@/lib/catalog';
import { baseApiTypedRows } from '@/lib/baseapi';

// dot-2119 (partial-fix74) lọc lặng dòng rác — dot-2244
// (partial-fix196) đảo sang fail-closed theo spec .NET:
// BaseDataController.cs:52 List<SysMedicineVVO> + cs:73
// PageResponseRow<List<SysMedicineVVO>> (rows nullable
// PageResponse.cs:15), StockQueryResponseDTO.cs:13
// drugStockInfos List<DrugStockInfo> (data null khi yplist
// rỗng DrugStorageApp.cs:170), PharmacyDepartmentController
// cs:174,180 List<SysPharmacyDepartmentVEntity> qua FindList
// (SysPharmacyDepartmentDmnService.cs:27,44). Phần SysItem qua
// baseApiTypedRows đã đảo fail-closed dot-2241. Field
// nullable/guard dot-2075 giữ nguyên, không siết danh tính.
describe('dot-2119/2244 web-pds typed rows fail-closed ngoai BaseAPI', () => {
  it('Medicine/Stock/PharmacyDept: dòng rác fail, dòng thật + nullable giữ nguyên', () => {
    expect(typedRows(MedicineSchema).parse([
      { ypCode: '00001904-1', ypmc: 'Aspirin' },
    ])).toEqual([expect.objectContaining({ ypCode: '00001904-1', ypmc: 'Aspirin' })]);
    for (const bad of [null, 5, 'x', [1], true]) {
      expect(typedRows(MedicineSchema).safeParse([
        { ypCode: '00001904-1' }, bad,
      ]).success, String(bad)).toBe(false);
    }
    const stock = typedRows(StockRowSchema).nullable().optional();
    expect(stock.parse(null)).toBeNull();
    expect(stock.parse(undefined)).toBeUndefined();
    expect(stock.parse([{ ypCode: 'A', kscl: 10 }]))
      .toEqual([expect.objectContaining({ ypCode: 'A', kscl: 10 })]);
    expect(stock.safeParse([{ ypCode: 'A' }, null]).success).toBe(false);
    expect(typedRows(PharmacyDeptSchema).parse([
      { yfbmCode: '00000018', yfbmmc: 'Kho' },
    ])).toEqual([expect.objectContaining({ yfbmCode: '00000018' })]);
    expect(typedRows(PharmacyDeptSchema).safeParse([
      { yfbmCode: '00000018' }, [1],
    ]).success).toBe(false);
    expect(typedRows(PharmacyDeptSchema).safeParse([
      { yfbmCode: '00000018' }, true,
    ]).success).toBe(false);
  });
  it('SysItem group/items: thieu type/items rac fail-closed dot-2241, nullable giu null', () => {
    const groups = baseApiTypedRows(SysItemGroupSchema).nullable();
    expect(groups.parse(null)).toBeNull();
    expect(groups.parse([
      { type: 'DoctorTitle', items: [{ name: 'BS', code: '1' }] },
      { type: 'OrganizeType', items: null },
    ])).toEqual([
      expect.objectContaining({
        type: 'DoctorTitle',
        items: [expect.objectContaining({ name: 'BS', code: '1' })],
      }),
      expect.objectContaining({ type: 'OrganizeType', items: null }),
    ]);
    for (const bad of [
      [{ type: 'DoctorTitle', items: [{ name: 'BS' }, null] }],
      [{ items: [] }], [null], [5],
    ]) {
      expect(groups.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(baseApiTypedRows(SysItemDetailSchema).parse([{ name: 'x' }]))
      .toHaveLength(1);
    expect(baseApiTypedRows(SysItemDetailSchema).safeParse([{ name: 'x' }, null]).success)
      .toBe(false);
  });
  it('rong giu rong, khong phai mang / dong rac fail-closed', () => {
    for (const schema of [MedicineSchema, StockRowSchema, PharmacyDeptSchema]) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('pds-api dùng typedRows strict, không lọc lặng; catalog giữ baseApiTypedRows', () => {
    const pds = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    expect(pds).toContain('return z.array(rowSchema);');
    expect(pds).not.toContain('rows.flatMap(');
    expect(pds).not.toContain('Không có dòng dữ liệu hợp lệ');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).not.toContain('z.array(SysItemDetailSchema)');
    expect(catalog).not.toContain('z.array(SysItemGroupSchema)');
  });
});
