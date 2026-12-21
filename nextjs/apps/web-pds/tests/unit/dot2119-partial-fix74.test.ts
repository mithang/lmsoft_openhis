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
    // dot-2302: dòng thật đủ field bắt buộc (field-level spec+probe).
    const med = {
      ypId: 822, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
      zxdw: 'vien', lsj: 6.968, djdw: 'hop', bzs: 30, bzdw: 'hop',
      zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
    };
    expect(typedRows(MedicineSchema).parse([med]))
      .toEqual([expect.objectContaining({ ypCode: '00001904-1', ypmc: 'Aspirin' })]);
    for (const bad of [null, 5, 'x', [1], true]) {
      expect(typedRows(MedicineSchema).safeParse([med, bad]).success, String(bad)).toBe(false);
    }
    // dot-2291: field drugStockInfos strict (data null toàn phần
    // mới là rỗng thật — khóa ở dot2291-partial-fix243.test.ts).
    const stock = typedRows(StockRowSchema);
    expect(stock.safeParse(null).success).toBe(false);
    expect(stock.safeParse(undefined).success).toBe(false);
    // dot-2319: dòng thật đủ 6 field bắt buộc + lyyfmc nullable.
    expect(stock.parse([{
      ypCode: 'A', ypmc: 'Thuoc A', lyyf: '00000018',
      lyyfmc: 'Kho 18', kscl: 0, djsl: 0, kysl: 10,
    }])).toEqual([expect.objectContaining({ ypCode: 'A', kysl: 10 })]);
    expect(stock.safeParse([{ ypCode: 'A' }, null]).success).toBe(false);
    const dept = {
      yfbmId: 9, yfbmmc: 'Kho', yfbmCode: '00000018',
      OrganizeId: 'org-1', mzzybz: '3', yjbmjb: 1, ksCode: '01', zt: '1',
    };
    expect(typedRows(PharmacyDeptSchema).parse([dept]))
      .toEqual([expect.objectContaining({ yfbmCode: '00000018' })]);
    expect(typedRows(PharmacyDeptSchema).safeParse([dept, [1]]).success).toBe(false);
    expect(typedRows(PharmacyDeptSchema).safeParse([dept, true]).success).toBe(false);
  });
  it('SysItem group/items: thieu type/items rac fail-closed dot-2241, Data/items null fail dot-2291', () => {
    const groups = baseApiTypedRows(SysItemGroupSchema);
    expect(groups.safeParse(null).success).toBe(false);
    expect(groups.parse([
      { type: 'DoctorTitle', items: [{ name: 'BS', code: '1' }] },
      { type: 'OrganizeType', items: [] },
    ])).toEqual([
      expect.objectContaining({
        type: 'DoctorTitle',
        items: [expect.objectContaining({ name: 'BS', code: '1' })],
      }),
      expect.objectContaining({ type: 'OrganizeType', items: [] }),
    ]);
    for (const bad of [
      [{ type: 'DoctorTitle', items: [{ name: 'BS' }, null] }],
      [{ type: 'OrganizeType', items: null }],
      [{ type: 'OrganizeType' }],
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
