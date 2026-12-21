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
      [MedicineSchema, { ypCode: '00001904-1', ypmc: 'Aspirin' }],
      [StockRowSchema, { ypCode: 'A', lyyf: '00000018', kscl: 10, djsl: 0, kysl: 10 }],
      [PharmacyDeptSchema, { yfbmCode: '00000018', yfbmmc: 'Kho', zt: '1' }],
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
  it('field nullable/guard dot-2075 giữ nguyên, không siết danh tính', () => {
    // Residual đã ghi: object rỗng/all-null vẫn qua vì rowSchema
    // hiện có mọi field optional/nullable (khóa bởi dot-2075 +
    // pds-pharmacy-dept); siết danh tính là round field-level
    // riêng. Sai kiểu field thành null như cũ, không vỡ danh sách.
    expect(typedRows(MedicineSchema).parse([{}])).toHaveLength(1);
    expect(typedRows(PharmacyDeptSchema).parse([{
      yfbmId: null, yfbmmc: null, yfbmCode: null, mzzybz: null,
      yjbmjb: null, ksCode: null, zt: null,
    }])).toHaveLength(1);
    expect(typedRows(StockRowSchema).parse([
      { ypCode: true, kscl: Infinity },
    ])).toEqual([expect.objectContaining({ ypCode: null, kscl: null })]);
  });
});
