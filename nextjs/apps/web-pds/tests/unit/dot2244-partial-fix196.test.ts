import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MedicineSchema, PharmacyDeptSchema, StockRowSchema, typedRows,
} from '@/lib/pds-api';

// dot-2244 (partial-fix196): web-pds typedRows (Medicine/Stock/
// PharmacyDept ngoài BaseAPI) fail-closed thay lọc lặng dot-2119.
// Đối chiếu spec .NET trực tiếp: GetMedicineList
// BusResult<List<SysMedicineVVO>> (BaseDataController.cs:52,
// SysMedicineService.cs:20,41; null -> FAIL cs:60-63),
// GetMedicinePage PageResponseRow<List<SysMedicineVVO>>
// (cs:73, service cs:48,69; rows T? nullable
// PageResponse.cs:15), Stock/query (StockController.cs:46,52)
// drugStockInfos List<DrugStockInfo>
// (StockQueryResponseDTO.cs:13; List khởi tạo + AddRange
// DrugStorageApp.cs:168-182, yplist rỗng -> data null cs:170),
// EmpowermentPharmacyDepartmentQuery
// (PharmacyDepartmentController.cs:174,180)
// List<SysPharmacyDepartmentVEntity> FindList
// (SysPharmacyDepartmentDmnService.cs:27,44).
describe('dot-2244 web-pds typedRows fail-closed (partial-fix196)', () => {
  it('caller wiring: 4 chỗ gọi typedRows, field mảng strict từ dot-2291', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    // dot-2291: drugStockInfos/rows bỏ nullable/optional theo spec
    // service gán List (xem dot2291-partial-fix243.test.ts).
    expect(src).toContain('drugStockInfos: typedRows(StockRowSchema)');
    expect(src).toContain('typedRows(MedicineSchema),');
    expect(src).toContain('rows: typedRows(MedicineSchema),');
    expect(src).toContain('typedRows(PharmacyDeptSchema),');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
  });
  it('rỗng thật [] giữ nguyên, dòng rác lẫn dòng thật fail cả 3 schema', () => {
    const cases = [
      [MedicineSchema, {
      ypId: 822, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
      zxdw: 'vien', lsj: 6.968, djdw: 'hop', bzs: 30, bzdw: 'hop',
      zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
    }],
      [StockRowSchema, { ypCode: 'A', lyyf: '00000018', kscl: 10, djsl: 0, kysl: 10 }],
      [PharmacyDeptSchema, {
      yfbmId: 9, yfbmmc: 'Kho', yfbmCode: '00000018',
      OrganizeId: 'org-1', mzzybz: '3', yjbmjb: 1, ksCode: '01', zt: '1',
    }],
    ] as const;
    for (const [schema, row] of cases) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([row])).toEqual([expect.objectContaining(row)]);
      for (const bad of [null, 5, 'x', [1], true]) {
        expect(rows.safeParse([row, bad]).success, String(bad)).toBe(false);
        expect(rows.safeParse([bad]).success, String(bad)).toBe(false);
      }
    }
  });
  it('tầng mảng strict từ dot-2291: null/thiếu fail, [] thật giữ (Stock/Page rows)', () => {
    for (const schema of [MedicineSchema, StockRowSchema]) {
      const rows = typedRows(schema);
      expect(rows.safeParse(null).success).toBe(false);
      expect(rows.safeParse(undefined).success).toBe(false);
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse([null]).success).toBe(false);
    }
  });
  it('field-level dot-2302: {}/all-null Medicine/PharmacyDept fail, Stock giữ lỏng', () => {
    // dot-2302 đóng residual field-level theo spec+probe (khóa
    // đầy đủ ở dot2302-partial-fix254); StockRow vẫn guard lỏng
    // dot-2075 (residual riêng).
    expect(typedRows(MedicineSchema).safeParse([{}]).success).toBe(false);
    expect(typedRows(PharmacyDeptSchema).safeParse([{
      yfbmId: null, yfbmmc: null, yfbmCode: null, mzzybz: null,
      yjbmjb: null, ksCode: null, zt: null,
    }]).success).toBe(false);
    expect(typedRows(StockRowSchema).parse([
      { ypCode: true, kscl: Infinity },
    ])).toEqual([expect.objectContaining({ ypCode: null, kscl: null })]);
  });
});
