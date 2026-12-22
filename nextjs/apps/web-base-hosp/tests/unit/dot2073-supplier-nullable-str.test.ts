import { describe, expect, it } from 'vitest';
import { SupplierSchema } from '@/lib/hosp-api';

/**
 * dot-2073 (verify68 residual): nullableStr nhà cung cấp từng
 * String(v) mọi bool/số — gysCode=true thành mã 'true' khớp giả
 * SupplierDetail, gysId=Infinity/NaN thành 'Infinity'/'NaN' hiện thô.
 * dot-2387 (partial-fix339): siết tiếp theo spec .NET
 * MedicineSupplierController.Query + FilterObjectProperty (luôn đủ
 * 4 key, gysId int PK, còn lại string|null) — sai kiểu/thiếu key
 * fail-closed thay nuốt thành null/thiếu; dòng thật kể cả gysId 0,
 * chuỗi 'Infinity'/'true' nguyên văn, null thật giữ nguyên.
 */
describe('dot-2073 SupplierSchema guard (siết dot-2387)', () => {
  it('dòng thật giữ nguyên: gysId int→chuỗi, mã/tên/py nguyên văn', () => {
    expect(
      SupplierSchema.parse({ gysId: 3526, gysCode: '00000030', gysmc: 'NCC A', py: 'XX' }),
    ).toMatchObject({ gysId: '3526', gysCode: '00000030', gysmc: 'NCC A', py: 'XX' });
    expect(SupplierSchema.parse({ gysId: 0, gysCode: 'Infinity', gysmc: 'true', py: ' 3 ' })).toMatchObject({
      gysId: '0',
      gysCode: 'Infinity',
      gysmc: 'true',
      py: ' 3 ',
    });
    expect(SupplierSchema.parse({ gysId: 3526, gysCode: null, gysmc: null, py: null })).toEqual({
      gysId: '3526',
      gysCode: null,
      gysmc: null,
      py: null,
    });
  });

  it('bool/Infinity/NaN/object/mảng fail-closed, không thành mã/tên giả hay null nuốt lỗi', () => {
    expect(SupplierSchema.safeParse({ gysId: Infinity, gysCode: true, gysmc: false, py: NaN }).success).toBe(false);
    expect(SupplierSchema.safeParse({ gysId: -Infinity, gysCode: 'x', gysmc: 'y', py: 'z' }).success).toBe(false);
    expect(
      SupplierSchema.safeParse({ gysId: ['3526'], gysCode: { toString: () => '00000030' }, gysmc: null, py: null })
        .success,
    ).toBe(false);
    expect(SupplierSchema.safeParse({}).success).toBe(false);
    expect(SupplierSchema.safeParse({ gysId: 3526, gysCode: 'x', gysmc: 'y' }).success).toBe(false);
  });
});
