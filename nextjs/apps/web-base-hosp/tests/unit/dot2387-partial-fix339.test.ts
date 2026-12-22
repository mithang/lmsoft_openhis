import { describe, expect, it } from 'vitest';
import { SupplierSchema, paginateSuppliers } from '@/lib/hosp-api';
import { typedRows } from '@/lib/manage-api';

/**
 * dot-2387 (partial-fix339, verify384): SupplierSchema all-optional
 * (nullableStr = unknown().optional().transform) cho {} / thiếu key /
 * sai kiểu lọt thành dòng NCC giả, paginateSuppliers đếm vào total.
 * Spec .NET trực tiếp: HOSP.API MedicineSupplierController.Query
 * (Controllers/MedicineSupplierController.cs:26-38) ToList() rồi
 * FilterObjectProperty(includeProps gysId/gysCode/gysmc/py);
 * ApiControllerBase.FilterObjectProperty (Envelope/ApiControllerBase.cs
 * :225-252) luôn emit đủ 4 key cho mỗi dòng (BFF không gửi
 * ResponseColumns), CreateResponse Newtonsoft không bỏ null.
 * SysMedicineSupplierEntity (xt_ypgys): gysId int PK non-nullable,
 * gysCode/gysmc/py string (null thật khi cột NULL). Mẫu typed cùng
 * entity: MedicineSupplierFormSchema dot-2369 (entityInt +
 * z.string().nullable() bắt buộc key). Nay fail-closed theo spec;
 * dòng thật (kể cả gysId 0, string null/trắng) và [] rỗng thật giữ.
 */
describe('dot-2387 SupplierSchema fail-closed (partial-fix339)', () => {
  it('dòng thật giữ nguyên: gysId int→chuỗi (kể cả 0), null/trắng giữ', () => {
    expect(
      SupplierSchema.parse({ gysId: 3526, gysCode: '00000030', gysmc: 'NCC A', py: 'XX' }),
    ).toEqual({ gysId: '3526', gysCode: '00000030', gysmc: 'NCC A', py: 'XX' });
    expect(
      SupplierSchema.parse({ gysId: 0, gysCode: null, gysmc: ' ', py: null }),
    ).toEqual({ gysId: '0', gysCode: null, gysmc: ' ', py: null });
    expect(typedRows(SupplierSchema).parse([])).toEqual([]);
    expect(paginateSuppliers([], 1, 10)).toMatchObject({ total: 0, rows: [] });
  });

  it('{} / thiếu bất kỳ key nào trong 4 key spec fail, không thành dòng giả', () => {
    const full = { gysId: 3526, gysCode: '00000030', gysmc: 'NCC A', py: 'XX' };
    expect(SupplierSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(full)) {
      const row: Record<string, unknown> = { ...full };
      delete row[key];
      expect(SupplierSchema.safeParse(row).success, key).toBe(false);
    }
    expect(typedRows(SupplierSchema).safeParse([full, {}]).success).toBe(false);
  });

  it('gysId lệch spec int PK fail: null/chuỗi/thập phân/Infinity/bool/mảng', () => {
    const base = { gysCode: '00000030', gysmc: 'NCC A', py: 'XX' };
    for (const bad of [null, '3526', 3526.5, Infinity, -Infinity, NaN, true, ['3526'], {}]) {
      expect(SupplierSchema.safeParse({ ...base, gysId: bad }).success, String(bad)).toBe(false);
    }
  });

  it('gysCode/gysmc/py lệch spec string|null fail thay nuốt thành null', () => {
    const base = { gysId: 3526, gysCode: '00000030', gysmc: 'NCC A', py: 'XX' };
    for (const key of ['gysCode', 'gysmc', 'py'] as const) {
      for (const bad of [5, true, ['x'], { toString: () => 'x' }]) {
        expect(SupplierSchema.safeParse({ ...base, [key]: bad }).success, `${key}=${String(bad)}`).toBe(false);
      }
    }
  });
});
