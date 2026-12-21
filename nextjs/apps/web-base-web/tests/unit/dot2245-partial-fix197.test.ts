import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ChargeCategorySchema, ChargeItemPageSchema, ChargeItemSchema, HisDiagnoseSchema,
  MedicinePageSchema, MedicineSchema, SysOrgSchema, typedRows,
} from '@/lib/manage-api';

// dot-2245 (partial-fix197, verify237): manage-api typedRows đảo lọc
// lặng dot-2120 sang strict fail-closed (mẫu dot-2190 web-base-hosp,
// dot-2239 BaseAPI portal này). Spec .NET trực tiếp WebAPI.Manage:
// - BaseDataController.cs:31 BusResult<List<SysChargeCategoryVO>>,
//   cs:52 List<SysMedicineVVO>, cs:73 PageResponseRow<List<
//   SysMedicineVVO>>, cs:116 PageResponseRow<List<SysChargeItemVO>>;
//   service null -> FAIL (cs:40/61/82/125), không SUCCESS+null.
// - LISController.cs:97 List<HisDiagnoseEntity> (null -> FAIL cs:101;
//   service FindAll LisHisDiagnoseDmnService.cs:14-17).
// - SysOrgController.cs:31 List<SysOrgIndexVo> Adapt cs:38
//   (null -> FAIL cs:34).
// Phần tử luôn object entity/VO từ query/Adapt; mọi field rowSchema
// nullable/optional qua guard nên dòng hợp lệ (kể cả field sai kiểu
// -> null) không trượt, không siết tầng field.
const ROWS = [
  { schema: MedicineSchema, good: { ypCode: 'A1', ypmc: 'Thuoc', lsj: 1000 } },
  { schema: ChargeCategorySchema, good: { dlCode: '01', dlmc: 'Nhom' } },
  { schema: ChargeItemSchema, good: { sfxmCode: 'B1', dj: 1000 } },
  { schema: HisDiagnoseSchema, good: { ZDDM: 'A00', ZDMC: 'Benh' } },
  { schema: SysOrgSchema, good: { OrganizeId: null, Name: 'BV' } },
] as const;

describe('dot-2245 web-base-web manage typedRows fail-closed', () => {
  it('rong that + dong that giu nguyen moi schema', () => {
    for (const { schema, good } of ROWS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([good])).toEqual([expect.objectContaining(good)]);
      expect(rows.parse([{}])).toHaveLength(1);
    }
  });
  it('mot dong rac bat ky fail-closed thay danh sach thieu dong gia', () => {
    for (const { schema, good } of ROWS) {
      const rows = typedRows(schema);
      for (const junk of [null, 5, 'x', [1], true]) {
        expect(rows.safeParse([good, junk]).success).toBe(false);
        expect(rows.safeParse([junk]).success).toBe(false);
      }
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(rows.safeParse(bad).success).toBe(false);
      }
    }
  });
  it('page rows strict, total giu nguyen, rong that giu', () => {
    expect(MedicinePageSchema.parse({ rows: [], total: 0 })).toMatchObject({ rows: [], total: 0 });
    expect(ChargeItemPageSchema.parse({ rows: [], total: 23949 }).total).toBe(23949);
    expect(MedicinePageSchema.safeParse({ rows: [{ ypCode: 'A1' }, null], total: 300 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: [5], total: 1 }).success).toBe(false);
    expect(MedicinePageSchema.safeParse({ rows: null, total: 0 }).success).toBe(false);
  });
  it('field sai kieu van thanh null qua guard cu, khong siet field', () => {
    const [row] = typedRows(MedicineSchema).parse([{ ypCode: { x: 1 }, lsj: 'rac', lsbz: 'rac' }]);
    expect(row.ypCode).toBeNull();
    expect(row.lsj).toBeNull();
    expect(row.lsbz).toBeNull();
  });
  it('source: strict z.array(rowSchema), khong loc lang, khong ?? [] che null', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('flatMap');
    expect(src).not.toContain('rows ?? []');
  });
});
