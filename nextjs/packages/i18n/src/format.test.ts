import { describe, expect, it } from 'vitest';
import { formatCurrencyVND, formatDate, formatDateTime, formatNumber, formatNumber2, parseViNumber } from './format.js';

describe('format vi-VN — bài học 37.5 thành 375 nếu sai culture', () => {
  it('37.5 phải ra "37,5" (dấu phẩy thập phân), không phải "375"', () => {
    expect(formatNumber(37.5)).toBe('37,5');
    expect(formatNumber2(37.5)).toBe('37,50');
  });
  it('số lớn dùng dấu chấm phân tách hàng nghìn', () => {
    expect(formatNumber(1234567.89)).toBe('1.234.567,89');
    expect(formatCurrencyVND(1234567)).toBe('1.234.567 ₫');
  });
  it('ngày/giờ theo múi giờ Asia/Ho_Chi_Minh, định dạng dd/MM/yyyy', () => {
    expect(formatDate('2026-12-11T03:00:00Z')).toBe('11/12/2026');
    // Intl vi-VN (CLDR) đặt giờ TRƯỚC ngày: '10:00:00 11/12/2026' — theo chuẩn Intl, không tự đảo thứ tự.
    expect(formatDateTime('2026-12-11T03:00:00Z')).toBe('10:00:00 11/12/2026');
  });
  it('parse số nhập theo vi-VN', () => {
    expect(parseViNumber('37,5')).toBe(37.5);
    expect(parseViNumber('1.234.567,89')).toBe(1234567.89);
    expect(parseViNumber('abc')).toBeNull();
  });
  it('giá trị rỗng trả về gạch ngang', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatDate('không-phải-ngày')).toBe('—');
  });
});
