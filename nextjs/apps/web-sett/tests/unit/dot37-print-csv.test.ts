import { describe, expect, it } from 'vitest';
import {
  billItemsToSection,
  bookRecordsToSection,
  buildCsvDocument,
  csvFileName,
  doctorScheduleToSection,
  escapeCsvCell,
} from '@/lib/csv-export';
import { shouldShowPrintButton } from '@/lib/print';

/**
 * Tính năng #42 (dot-37) — mở rộng in/PDF (#18) + CSV (#28) sang 4 bề mặt
 * dot-33/dot-34: chi tiết đơn Y029, lịch trực Y009, sổ đặt lịch Y021, kết
 * quả kiosk suy ra. Quy tắc giữ nguyên mẫu #18/#28: chỉ in/xuất dữ liệu
 * đang hiển thị; khối rỗng thì nút disabled, không in/xuất khối rỗng; CSV
 * chống công thức ẩn, tiêu đề ghi nguồn + ngày giờ xuất.
 */
describe('dot-37 — builder CSV cho 3 bề mặt dot-34', () => {
  it('billItemsToSection: đúng cột Y029 + giá trị thô (số giữ dạng số, null -> trống)', () => {
    const section = billItemsToSection(
      [
        {
          yp: '00001899',
          dj: 6.5,
          sl: 1,
          je: 6.5,
          dw: '盒',
          yl: '1 viên/ngày',
          yfCode: 'PO',
          cfh: 'R20241016N000002',
          cflxmc: 'Đơn thuốc',
        },
        { yp: null, dj: null, sl: null, je: null, dw: null, yl: null, yfCode: null, cfh: null, cflxmc: null },
      ],
      '100000',
    );
    expect(section.title).toContain('100000');
    expect(section.headers).toEqual([
      'Mã thuốc (yp)',
      'Đơn giá',
      'Số lượng',
      'Thành tiền',
      'Đơn vị',
      'Liều dùng',
      'Mã cách dùng',
      'Số đơn (cfh)',
      'Loại đơn',
    ]);
    expect(section.rows[0]).toEqual(['00001899', 6.5, 1, 6.5, '盒', '1 viên/ngày', 'PO', 'R20241016N000002', 'Đơn thuốc']);
    expect(section.rows[1]).toEqual(['', '', '', '', '', '', '', '', '']);
  });

  it('billItemsToSection: tra cứu ô không phân biệt hoa/thường (Y029 trả key lẫn lộn)', () => {
    const section = billItemsToSection([{ YP: 'A001', DJ: 10, SL: 2, JE: 20, DW: 'viên' }], '100001');
    expect(section.rows[0][0]).toBe('A001');
    expect(section.rows[0][1]).toBe(10);
    expect(section.rows[0][3]).toBe(20);
  });

  it('billItemsToSection: ô bắt đầu bằng = + - @ được escape khi dựng tài liệu CSV', () => {
    const doc = buildCsvDocument({
      source: 'Chi tiết đơn thuốc ngoại trú (/tra-cuu-thu-phi) — đơn 100000',
      exportedAt: new Date('2026-12-12T10:00:00+07:00'),
      sections: [
        billItemsToSection([{ yp: '=HYPERLINK("x")', dj: 1, sl: 1, je: 1, dw: 'viên' }], '100000'),
      ],
    });
    expect(doc).toContain(`"'=HYPERLINK(""x"")",1,1,1,viên`);
    expect(doc.charCodeAt(0)).toBe(0xfeff); // BOM UTF-8 — Excel mở đúng tiếng Việt
    expect(doc).toContain('# Xuất từ: Chi tiết đơn thuốc ngoại trú');
    expect(doc).toContain('# Ngày giờ xuất: 10:00:00 12/12/2026 (giờ Việt Nam)');
  });

  it('doctorScheduleToSection: đúng cột Y009 + buổi trực gộp mô tả và giờ', () => {
    const section = doctorScheduleToSection([
      {
        OutDate: '2024-10-12',
        ysxm: 'BS A',
        czksmc: 'Khoa Noi',
        ghxmmc: 'Khám thường',
        PeriodDesc: 'Buổi sáng',
        PeriodStart: '07:30',
        PeriodEnd: '11:30',
        RegFee: 15000,
        TotalNum: 30,
        YYNum: 5,
      },
      {
        OutDate: '2024-10-13',
        ysxm: 'BS B',
        czksmc: 'Khoa Ngoai',
        ghxmmc: 'Khám chuyên khoa',
        PeriodDesc: '',
        PeriodStart: '',
        PeriodEnd: '',
        RegFee: null,
        TotalNum: null,
        YYNum: null,
      },
    ]);
    expect(section.title).toContain('Lịch trực bác sĩ');
    expect(section.headers).toEqual([
      'Ngày trực',
      'Bác sĩ',
      'Khoa',
      'Hạng mục khám',
      'Buổi trực',
      'Phí khám',
      'Số khám tối đa',
      'Đã đặt hẹn',
    ]);
    expect(section.rows[0]).toEqual([
      '2024-10-12',
      'BS A',
      'Khoa Noi',
      'Khám thường',
      'Buổi sáng (07:30 – 11:30)',
      15000,
      30,
      5,
    ]);
    expect(section.rows[1][4]).toBe('—');
    expect(section.rows[1][5]).toBe('');
  });

  it('bookRecordsToSection: đúng cột Y021 + ngày hẹn định dạng vi-VN', () => {
    const section = bookRecordsToSection([
      {
        OutDate: '2026-12-20',
        yyzt: 'Đã đặt',
        ks: 'Khoa Noi',
        ys: 'BS C',
        QueueNo: 3,
        RegFee: 15000,
        PayFee: 15000,
        mzh: '2410120860003',
        BookId: 'B001',
      },
      { OutDate: null, yyzt: null, ks: null, ys: null, QueueNo: null, RegFee: null, PayFee: null, mzh: null, BookId: null },
    ]);
    expect(section.title).toContain('sổ đặt lịch');
    expect(section.headers).toEqual([
      'Ngày hẹn',
      'Trạng thái',
      'Khoa',
      'Bác sĩ',
      'Số thứ tự',
      'Phí khám',
      'Đã trả',
      'Số khám bệnh (mzh)',
      'Mã đặt lịch',
    ]);
    expect(section.rows[0]).toEqual(['20/12/2026', 'Đã đặt', 'Khoa Noi', 'BS C', 3, 15000, 15000, '2410120860003', 'B001']);
    // Ngày hẹn null -> formatDateVi trả '—' như trên bảng hiển thị; các ô khác null -> trống.
    expect(section.rows[1][0]).toBe('—');
    expect(section.rows[1][1]).toBe('');
  });

  it('buildCsvDocument: khối 0 dòng bị bỏ qua, chỉ còn tiêu đề khi mọi khối rỗng', () => {
    const doc = buildCsvDocument({
      source: 'Lịch trực bác sĩ (/dat-lich-kham)',
      exportedAt: new Date('2026-12-12T10:00:00+07:00'),
      sections: [doctorScheduleToSection([]), bookRecordsToSection([])],
    });
    expect(doc).not.toContain('Lịch trực bác sĩ (trang đang xem)');
    expect(doc).toContain('# Xuất từ: Lịch trực bác sĩ (/dat-lich-kham)');
    expect(doc).toContain('# Chỉ gồm các dòng đang hiển thị');
  });

  it('csvFileName: slug từng bề mặt + ngày giờ Việt Nam', () => {
    const d = new Date('2026-12-12T10:15:00+07:00');
    expect(csvFileName('tra-cuu-thu-phi-chi-tiet-don', d)).toBe('tra-cuu-thu-phi-chi-tiet-don_2026-12-12_1015.csv');
    expect(csvFileName('lich-kham-sap-toi-so-dat-lich', d)).toBe('lich-kham-sap-toi-so-dat-lich_2026-12-12_1015.csv');
    expect(escapeCsvCell('=2+5')).toBe("'=2+5");
  });

  it('nút in chỉ bật khi có dòng thật — rỗng/loading/lỗi đều tắt (mẫu #18)', () => {
    expect(shouldShowPrintButton({ hasData: true, loading: false, error: false })).toBe(true);
    expect(shouldShowPrintButton({ hasData: false, loading: false, error: false })).toBe(false);
    expect(shouldShowPrintButton({ hasData: true, loading: true, error: false })).toBe(false);
    expect(shouldShowPrintButton({ hasData: true, loading: false, error: true })).toBe(false);
  });
});
