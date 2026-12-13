import { describe, expect, it } from 'vitest';
import { formatCountVi, formatDateTimeVi, formatDecimalVi, formatVND, parseDecimalVi } from '@/lib/money';

describe('money.ts — tiền tệ / số thập phân vi-VN (bài học 37.5 -> 375)', () => {
  it('37.5 hiển thị thành "37,50", KHÔNG thành 375', () => {
    expect(formatDecimalVi(37.5)).toBe('37,50');
    expect(formatDecimalVi(37.5)).not.toBe('375');
    expect(formatDecimalVi(375)).toBe('375,00');
  });

  it('số tiền VND phân cách hàng nghìn bằng dấu chấm', () => {
    expect(formatVND(15000)).toContain('15.000');
    expect(formatVND(0)).toContain('0');
  });

  it('số đếm vi-VN: 1234567 -> "1.234.567"', () => {
    expect(formatCountVi(1234567)).toBe('1.234.567');
  });

  it('parse chuỗi vi-VN: "37,5" -> 37.5; "15.000" -> 15000; "37.5" -> 37.5 (không thành 375)', () => {
    expect(parseDecimalVi('37,5')).toBe(37.5);
    expect(parseDecimalVi('15.000')).toBe(15000);
    expect(parseDecimalVi('15.000,50')).toBe(15000.5);
    expect(parseDecimalVi('37.5')).toBe(37.5);
    expect(parseDecimalVi('')).toBeNull();
    expect(parseDecimalVi('abc')).toBeNull();
  });

  it('null/NaN hiển thị dấu gạch ngang, không crash', () => {
    expect(formatDecimalVi(null)).toBe('—');
    expect(formatVND(undefined)).toBe('—');
    expect(formatCountVi(Number.NaN)).toBe('—');
  });

  it('ngày giờ hiển thị dd/MM/yyyy HH:mm:ss múi giờ Asia/Ho_Chi_Minh', () => {
    // Đúng định dạng Sett.API trả về ("2024-10-12 17:08:11", giờ địa phương).
    const out = formatDateTimeVi('2024-10-12 17:08:11');
    expect(out).toContain('12/10/2024');
    expect(out).toContain('17:08:11');
    // ISO có múi giờ +07:00 cũng giữ nguyên ngày/giờ.
    expect(formatDateTimeVi('2024-10-12T17:08:11+07:00')).toContain('12/10/2024');
    expect(formatDateTimeVi(null)).toBe('—');
    expect(formatDateTimeVi('khong-phai-ngay')).toBe('khong-phai-ngay');
  });
});
