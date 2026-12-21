import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MedicineSchema, PharmacyDeptSchema, StockRowSchema, typedRows,
} from '@/lib/pds-api';
import { SysItemDetailSchema, SysItemGroupSchema } from '@/lib/catalog';
import { baseApiTypedRows } from '@/lib/baseapi';

// dot-2119 (partial-fix74): spec .NET BaseDataController
// List<SysMedicineVVO> + PageResponseRow<List<SysMedicineVVO>> (rows),
// StockQueryResponseDTO.drugStockInfos List<DrugStockInfo>,
// ISysPharmacyDepartmentDmnService List<SysPharmacyDepartmentVEntity>,
// SystemController List<SysItemExtendVO> + Items List<SysItemDetailVO>
// (phần SysItem qua baseApiTypedRows đã đảo fail-closed dot-2241;
// typedRows pds-api ngoài BaseAPI giữ lọc, residual riêng).
describe('dot-2119 web-pds typed rows guard ngoai BaseAPI (partial-fix74)', () => {
  it('Medicine/Stock/PharmacyDept: loc dong rac, giu dong that', () => {
    expect(typedRows(MedicineSchema).parse([
      { ypCode: '00001904-1', ypmc: 'Aspirin' }, null, 5, 'x',
    ])).toEqual([expect.objectContaining({ ypCode: '00001904-1', ypmc: 'Aspirin' })]);
    const stock = typedRows(StockRowSchema).nullable().optional();
    expect(stock.parse(null)).toBeNull();
    expect(stock.parse([{ ypCode: 'A', kscl: 10 }, null]))
      .toEqual([expect.objectContaining({ ypCode: 'A', kscl: 10 })]);
    expect(typedRows(PharmacyDeptSchema).parse([
      { yfbmCode: '00000018', yfbmmc: 'Kho' }, [1], true,
    ])).toEqual([expect.objectContaining({ yfbmCode: '00000018' })]);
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
  it('rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of [MedicineSchema, StockRowSchema, PharmacyDeptSchema]) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('pds-api/catalog khong con z.array strict da guard', () => {
    const pds = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    for (const raw of [
      'z.array(StockRowSchema)', 'z.array(MedicineSchema)',
      'z.array(PharmacyDeptSchema)',
    ]) expect(pds).not.toContain(raw);
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).not.toContain('z.array(SysItemDetailSchema)');
    expect(catalog).not.toContain('z.array(SysItemGroupSchema)');
  });
});
