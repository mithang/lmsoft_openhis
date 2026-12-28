import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateMedicineSupplierRead } from '../../src/lib/medicine-supplier-submit';

/**
 * dot-3052 pilot live vòng 26-50 (vòng 41): MedicineSupplier_GetFormJson
 * với keyValue không phải số trả 502 từ upstream ("Tham số keyValue
 * không đúng định dạng số") thay vì 400 fail-closed như các GetFormJson
 * họ khác. Validator đọc phía BFF phải chặn trước upstream.
 */
describe('dot3052 pilot live 26-50: MedicineSupplier read fail-closed', () => {
  it('GetFormJson keyValue rác -> lỗi tiếng Việt, không lọt upstream', () => {
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetFormJson', {
        keyValue: 'ZZFAKE-PILOT3052-KHONG-TON-TAI',
      }),
    ).toBe('Bản ghi nhà cung cấp thuốc không hợp lệ');
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetFormJson', {}),
    ).toBe('Bản ghi nhà cung cấp thuốc không hợp lệ');
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetFormJson', {
        keyValue: '12',
        id: '13',
      }),
    ).toBe('Bản ghi nhà cung cấp thuốc không hợp lệ');
  });

  it('GetFormJson khóa số nguyên dương hợp lệ -> qua, chuẩn hóa chuỗi', () => {
    const payload: Record<string, unknown> = { keyValue: ' 12 ' };
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetFormJson', payload),
    ).toBeNull();
    expect(payload.keyValue).toBe('12');
  });

  it('GetGridJson keyword/page/rows lệch dạng -> chặn, hợp lệ -> qua', () => {
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetGridJson', {
        keyword: '',
        page: '1',
        rows: '5',
      }),
    ).toBeNull();
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetGridJson', {
        keyword: 123,
      }),
    ).not.toBeNull();
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetGridJson', {
        page: '0',
      }),
    ).not.toBeNull();
    expect(
      validateMedicineSupplierRead('MedicineSupplier_GetGridJson', {
        rows: 'abc',
      }),
    ).not.toBeNull();
  });

  it('dispatch base-bff nối validator đọc nhà cung cấp thuốc', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(src).toContain('validateMedicineSupplierRead');
    expect(src).toContain("'MedicineSupplier_GetFormJson'");
    expect(src).toContain("'MedicineSupplier_GetGridJson'");
  });
});
