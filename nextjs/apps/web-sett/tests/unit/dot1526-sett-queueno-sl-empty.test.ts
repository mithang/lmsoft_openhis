/**
 * dot-1526 — residual dot-1523: QueueNo (số thứ tự Y021) + cột sl Y029
 * qua formatStatementValue hiện rỗng/NaN/Infinity/object/bool thô.
 * Gốc: QueueNo ghi từ short spGetJZXH (BookingService BookApply,
 * SettDb.GetJzxh SmallInt), CIS OutpatientRegistVO khai int, Sett.Web
 * jqGrid cột thường, controller nhận string; Y021 select thẳng
 * mz_gh_book.QueueNo qua SettDb.Read (DBNull -> null). sl là mz_cfmx.sl
 * (MzCfmxEntity int, probe Y029 sl 1.00) select mx.* qua SettDb.Read.
 * Cả hai dùng formatCountValue dot-1523: 0 thật giữ 0, rỗng/chữ/object/
 * bool/NaN/Infinity -> '—'. formatBookingMoney cùng file, gốc decimal
 * (RegFee/PayFee SettDb.Dec, dj/je decimal) cũng fail-closed '—' thay
 * ô trống/chuỗi thô/"— ₫"/"∞ ₫". CSV giữ số thô cho Excel.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatBookingMoney, formatCountValue } from '@/lib/booking-esb';
import { billItemsToSection, bookRecordsToSection } from '@/lib/csv-export';

const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const BAD = ['', '   ', null, undefined, 'không phải số', NaN, Infinity, -Infinity, 'Infinity', {}, [], true, false];

describe('dot-1526 QueueNo/sl rỗng fail-closed', () => {
  it('rỗng/chữ/object/bool/NaN/Infinity -> — (trước đây trống/thô/Có)', () => {
    for (const v of BAD) expect(formatCountValue(v)).toBe('—');
  });

  it('0 thật giữ 0; số/chuỗi số hợp lệ đếm vi-VN, sl thập phân 2 chữ số', () => {
    expect(formatCountValue(0)).toBe('0');
    expect(formatCountValue('0')).toBe('0');
    expect(formatCountValue(5)).toBe('5');
    expect(formatCountValue(' 5 ')).toBe('5');
    expect(formatCountValue(1)).toBe('1');
    expect(formatCountValue(1.5)).toBe('1,50');
    expect(formatCountValue('2')).toBe('2');
  });

  it('UpcomingAppointments QueueNo qua helper, bỏ String thô', () => {
    const s = src('components/UpcomingAppointments.tsx');
    expect(s).toContain('formatCountValue(r.QueueNo)');
    expect(s).not.toContain('String(r.QueueNo)');
  });

  it('cột sl Y029 qua helper ở cả BillUnpaidLookup + ItemizedStatement', () => {
    expect(src('components/BillUnpaidLookup.tsx')).toContain("formatCountValue(cell(r, 'sl'))");
    expect(src('components/BillUnpaidLookup.tsx')).not.toContain("formatStatementValue(cell(r, 'sl'))");
    expect(src('components/ItemizedStatement.tsx')).toContain('formatCountValue(r.sl ?? r.SL)');
    expect(src('components/ItemizedStatement.tsx')).not.toContain('formatStatementValue(r.sl ?? r.SL)');
  });

  it('formatBookingMoney fail-closed, giữ 0 thật và tiền hợp lệ', () => {
    for (const v of BAD) expect(formatBookingMoney(v)).toBe('—');
    expect(formatBookingMoney(0)).toBe('0,00 ₫');
    expect(formatBookingMoney(6.5)).toBe('6,50 ₫');
    expect(formatBookingMoney('25.5')).toBe('25,50 ₫');
    expect(formatBookingMoney(' 25.5 ')).toBe('25,50 ₫');
  });

  it('CSV QueueNo/sl giữ số thô/null rỗng cho Excel, không đổi dữ liệu xuất', () => {
    const book = bookRecordsToSection([{ QueueNo: 3 }, { QueueNo: null }, { QueueNo: 0 }]);
    expect(book.rows[0][4]).toBe(3);
    expect(book.rows[1][4]).toBe('');
    expect(book.rows[2][4]).toBe(0);
    const items = billItemsToSection([{ sl: 2 }, { sl: null }, { sl: 0 }], '100000');
    expect(items.rows[0][2]).toBe(2);
    expect(items.rows[1][2]).toBe('');
    expect(items.rows[2][2]).toBe(0);
  });
});
