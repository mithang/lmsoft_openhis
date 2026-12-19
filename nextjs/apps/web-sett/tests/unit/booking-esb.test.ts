import { describe, expect, it } from 'vitest';
import {
  addDaysStr,
  billItemsTotal,
  buildBillItemsParadata,
  buildBillUnpaidParadata,
  buildBookRecordParadata,
  buildScheduleParadata,
  formatBookingMoney,
  formatDateVi,
  isUpcomingBookRecord,
  outDateOf,
  parseSchedulePagination,
  partitionBookRecords,
  presIdOf,
  todayStr,
  unpaidTotal,
  type BookingRow,
} from '@/lib/booking-esb';

/**
 * Unit test logic thuần BookingESB chỉ-đọc (lib/booking-esb.ts, dot-34).
 * Không gọi Sett.API thật, không gọi BFF.
 *
 * Giá trị thật lấy đúng probe live 2026-12-12 (booking-esb-probe-report.md):
 * - Y029 PresId=100000 -> 1 dòng: cfnm 100000, yp "00001899", dj 6.50,
 *   sl 1.00, je 6.50, dw "盒", cfh "R20241016N000002", cflxmc "Tay y Don thuoc".
 * - Y028 mzh=2410120860003 -> 40004 "Không tìm thấy hóa đơn chưa thanh toán
 *   liên quan" (demo 4 đơn đều cfzt='1'); field khi có dòng: cfnm/cfh/cflx/
 *   cflxmc/zje/ksmc/ysmc/klsj.
 * - Y009 -> 40004 (206 dòng lịch trực toàn 2024-10-12 → 2024-11-21).
 * - Y021 -> 40004 (mz_gh_book 0 dòng).
 */

const Y029_ROW: BookingRow = {
  cfmxId: 100000,
  cfnm: 100000,
  yp: '00001899',
  dl: '01',
  dj: 6.5,
  sl: 1.0,
  je: 6.5,
  dw: '盒',
  cfh: 'R20241016N000002',
  cflx: 1,
  cflxmc: 'Tay y Don thuoc',
};

const Y028_ROW: BookingRow = {
  cfnm: '100001',
  cfh: 'R20241016N000001',
  cflx: '1',
  cflxmc: 'Tay y Don thuoc',
  zje: 25.5,
  ksmc: 'Khoa Noi',
  ysmc: 'BS A',
  klsj: '2024-10-16 10:13:56',
};

describe('buildBillUnpaidParadata (Y028)', () => {
  it('chỉ có mzh, cắt khoảng trắng', () => {
    expect(buildBillUnpaidParadata(' 2410120860003 ')).toEqual({ mzh: '2410120860003' });
  });
});

describe('buildBillItemsParadata (Y029)', () => {
  it('PresId bắt buộc, mzh tùy chọn', () => {
    expect(buildBillItemsParadata('100000')).toEqual({ PresId: '100000' });
    expect(buildBillItemsParadata('100001,100002', '2410221410001')).toEqual({
      PresId: '100001,100002',
      mzh: '2410221410001',
    });
  });
});

describe('buildScheduleParadata (Y009)', () => {
  it('mặc định page=1 rows=20, pagination là chuỗi JSON', () => {
    const p = buildScheduleParadata({ fromDate: '2026-12-12', toDate: '2027-01-11' });
    expect(p.ksrq).toBe('2026-12-12');
    expect(p.jsrq).toBe('2027-01-11');
    expect(JSON.parse(String(p.pagination))).toEqual({ page: 1, rows: 20, sidx: '', sord: '' });
  });

  it('chỉ gửi filter đã nhập', () => {
    const p = buildScheduleParadata({ ks: '01', ysgh: 'BS01', page: 2, rows: 10 });
    expect(p.ks).toBe('01');
    expect(p.ysgh).toBe('BS01');
    expect(JSON.parse(String(p.pagination))).toEqual({ page: 2, rows: 10, sidx: '', sord: '' });
    expect(p.ksrq).toBeUndefined();
  });
});

describe('buildBookRecordParadata (Y021)', () => {
  it('chỉ gửi key đã nhập, không gửi key rỗng', () => {
    expect(buildBookRecordParadata({ kh: '10000' })).toEqual({ kh: '10000' });
    expect(buildBookRecordParadata({ kh: '10000', yyzt: '1', ks: '01' })).toEqual({
      kh: '10000',
      yyzt: '1',
      ks: '01',
    });
    expect(buildBookRecordParadata({})).toEqual({});
  });
});

describe('parseSchedulePagination (Y009 sub_msg)', () => {
  it('parse đúng Pagination JSON', () => {
    expect(parseSchedulePagination('{"page":1,"rows":20,"sidx":"","sord":"","records":206}')).toEqual({
      page: 1,
      rows: 20,
      records: 206,
    });
  });

  it('null / chuỗi hỏng / thiếu records -> null', () => {
    expect(parseSchedulePagination(null)).toBeNull();
    expect(parseSchedulePagination('')).toBeNull();
    expect(parseSchedulePagination('not json')).toBeNull();
    expect(parseSchedulePagination('{"page":1,"rows":20}')).toBeNull();
  });
});

describe('presIdOf / unpaidTotal / billItemsTotal', () => {
  it('presIdOf đọc cfnm không phân biệt hoa/thường', () => {
    expect(presIdOf(Y028_ROW)).toBe('100001');
    expect(presIdOf({ CFNM: 100000 })).toBe('100000');
    expect(presIdOf({})).toBeNull();
  });

  it('unpaidTotal cộng zje (số + chuỗi số + null)', () => {
    expect(unpaidTotal([Y028_ROW, { zje: '10.25' }, { zje: null }, {}])).toBeCloseTo(35.75);
    expect(unpaidTotal([])).toBe(0);
  });

  it('billItemsTotal cộng je — dòng thật PresId=100000 là 6.50', () => {
    expect(billItemsTotal([Y029_ROW])).toBeCloseTo(6.5);
    expect(billItemsTotal([Y029_ROW, { je: 3.5 }])).toBeCloseTo(10);
  });
});

describe('formatBookingMoney', () => {
  it('số -> vi-VN + ₫; chuỗi số parse được; null/rỗng -> —', () => {
    expect(formatBookingMoney(6.5)).toBe('6,50 ₫');
    expect(formatBookingMoney('25.5')).toBe('25,50 ₫');
    expect(formatBookingMoney(null)).toBe('—');
    expect(formatBookingMoney('')).toBe('—');
    expect(formatBookingMoney('không phải số')).toBe('—'); // dot-1526 fail-closed, không chuỗi thô
  });
});

describe('todayStr / addDaysStr / formatDateVi', () => {
  it('todayStr dạng yyyy-MM-dd', () => {
    expect(todayStr(new Date(2026, 11, 12))).toBe('2026-12-12');
  });

  it('addDaysStr cộng đúng ngày, qua tháng/năm', () => {
    expect(addDaysStr('2026-12-12', 30)).toBe('2027-01-11');
    expect(addDaysStr('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysStr('không phải ngày', 5)).toBeNull();
  });

  it('formatDateVi đổi yyyy-MM-dd -> dd/MM/yyyy, không parse Date', () => {
    expect(formatDateVi('2024-10-12')).toBe('12/10/2024');
    expect(formatDateVi('2024-10-12T00:00:00')).toBe('12/10/2024');
    expect(formatDateVi('')).toBe('—');
    expect(formatDateVi(null)).toBe('—');
  });
});

describe('outDateOf / isUpcomingBookRecord / partitionBookRecords (Y021)', () => {
  const rows: BookingRow[] = [
    { BookId: 1, OutDate: '2024-10-12', yyzt: 'Đã hết hạn' },
    { BookId: 2, OutDate: '2030-01-15', yyzt: 'Đã đặt hẹn' },
    { BookId: 3, OutDate: '2026-12-20', yyzt: 'Đã đặt hẹn' },
    { BookId: 4, OutDate: null, yyzt: 'Đã đăng ký' },
  ];

  it('outDateOf chỉ lấy phần ngày yyyy-MM-dd', () => {
    expect(outDateOf({ OutDate: '2030-01-15T08:00:00' })).toBe('2030-01-15');
    expect(outDateOf({ OutDate: null })).toBeNull();
    expect(outDateOf({})).toBeNull();
  });

  it('isUpcomingBookRecord so sánh chuỗi ngày với hôm nay', () => {
    expect(isUpcomingBookRecord(rows[1], '2026-12-12')).toBe(true);
    expect(isUpcomingBookRecord(rows[2], '2026-12-12')).toBe(true);
    expect(isUpcomingBookRecord(rows[0], '2026-12-12')).toBe(false);
    expect(isUpcomingBookRecord(rows[3], '2026-12-12')).toBe(false);
  });

  it('partitionBookRecords: sắp tới tăng dần, đã qua giảm dần', () => {
    const { upcoming, past } = partitionBookRecords(rows, '2026-12-12');
    expect(upcoming.map((r) => r.BookId)).toEqual([3, 2]);
    expect(past.map((r) => r.BookId)).toEqual([1, 4]);
  });
});
