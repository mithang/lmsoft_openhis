import { describe, expect, it } from 'vitest';
import {
  PRINT_BUTTON_LABEL,
  PRINT_CLINICAL_LIMIT,
  PRINT_DISCLAIMER,
  PRINT_EMPTY_NOTE,
  PRINT_EMPTY_SECTION_LABEL,
  emptySectionPrintNote,
  hasPrintableData,
  printNow,
  printSectionClassName,
  shouldShowPrintButton,
} from '@/lib/print';

/**
 * Tính năng #18 (dot-16) — logic in/tải hồ sơ, tách khỏi component để test
 * được ở môi trường node (không có window). Quy tắc: nút in chỉ BẬT khi có
 * dữ liệu thật đang hiển thị; khối rỗng ẩn khỏi bản in; disclaimer + giới
 * hạn lâm sàng phải có mặt đầy đủ, đúng câu chữ.
 */
describe('print.ts — in/tải hồ sơ (tính năng #18)', () => {
  it('nút in chỉ bật khi có dữ liệu, không loading, không lỗi', () => {
    expect(shouldShowPrintButton({ hasData: true, loading: false, error: false })).toBe(true);
    expect(shouldShowPrintButton({ hasData: false, loading: false, error: false })).toBe(false);
    expect(shouldShowPrintButton({ hasData: true, loading: true, error: false })).toBe(false);
    expect(shouldShowPrintButton({ hasData: true, loading: false, error: true })).toBe(false);
    expect(shouldShowPrintButton({ hasData: false, loading: true, error: true })).toBe(false);
  });

  it('hasPrintableData: chỉ cần một khối có dòng là có dữ liệu để in', () => {
    expect(hasPrintableData([])).toBe(false);
    expect(hasPrintableData([0, 0, 0])).toBe(false);
    expect(hasPrintableData([0, 1, 0])).toBe(true);
    expect(hasPrintableData([4])).toBe(true);
    // Trường hợp demo /tra-cuu-benh-nhan mzh 2410120860003: registration 1,
    // reg-record 4, còn lại 0 — vẫn in được.
    expect(hasPrintableData([1, 4, 0, 0, 0, 0])).toBe(true);
    // Trường hợp demo /tra-cuu-xet-nghiem: mọi khối 0 dòng — không in.
    expect(hasPrintableData([0, 0])).toBe(false);
  });

  it('khối 0 dòng mang class print-empty-section (ẩn khỏi bản in), khối có dòng không mang', () => {
    expect(printSectionClassName(0)).toBe('print-empty-section');
    expect(printSectionClassName(1)).toBe('');
    expect(printSectionClassName(4)).toBe('');
  });

  it('khối rỗng có nhãn "chưa có dữ liệu", khối có dòng không có nhãn', () => {
    expect(emptySectionPrintNote(0)).toBe(PRINT_EMPTY_SECTION_LABEL);
    expect(PRINT_EMPTY_SECTION_LABEL).toBe('chưa có dữ liệu');
    expect(emptySectionPrintNote(3)).toBeNull();
  });

  it('disclaimer đầy đủ: bản sao tra cứu, KHÔNG phải bản chính thức có đóng dấu, liên hệ quầy hồ sơ', () => {
    expect(PRINT_DISCLAIMER).toContain('Bản in sao dữ liệu tra cứu');
    expect(PRINT_DISCLAIMER).toContain('KHÔNG phải bản sao hồ sơ chính thức có đóng dấu');
    expect(PRINT_DISCLAIMER).toContain('quầy hồ sơ');
    expect(PRINT_DISCLAIMER).not.toContain('Release of Information');
  });

  it('giới hạn lâm sàng nêu rõ không in được nội dung lâm sàng (không endpoint)', () => {
    expect(PRINT_CLINICAL_LIMIT).toContain('Không in được nội dung lâm sàng');
    expect(PRINT_CLINICAL_LIMIT).toContain('không có điểm cuối API lâm sàng');
  });

  it('nhãn nút + ghi chú rỗng đúng câu chữ, không bịa', () => {
    expect(PRINT_BUTTON_LABEL).toBe('In / Lưu PDF');
    expect(PRINT_EMPTY_NOTE).toContain('Chưa có dữ liệu để in');
  });

  it('printNow trả false khi không có window (môi trường node), không ném lỗi', () => {
    expect(printNow()).toBe(false);
  });
});
