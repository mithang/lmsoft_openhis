/**
 * dot-1510 — residual tiền chuỗi ở thẻ lịch hẹn (Y021): RegFee/PayFee
 * khai schema union string|number (sett-api) và web-sett
 * `formatBookingMoney` format cả chuỗi số, nhưng lich-truc chỉ nhận
 * number nên phí dạng chuỗi hiện thành '—'. Helper mới format chuỗi
 * số như số, còn lại fail-closed '—' (không trả chuỗi thô như web).
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { BookRecordRowSchema, formatMoneyVnd, formatMoneyVndValue } from '../sett-api';

describe('dot-1510 formatMoneyVndValue (RegFee/PayFee chuỗi số)', () => {
  it('chuỗi số -> tiền vi-VN như số (trước đây thành —)', () => {
    expect(formatMoneyVndValue('15000')).toBe('15.000 ₫');
    expect(formatMoneyVndValue('6.50')).toBe('6,5 ₫');
    expect(formatMoneyVndValue(' 25000.5 ')).toBe('25.000,5 ₫');
    expect(formatMoneyVndValue('0')).toBe('0 ₫');
  });

  it('số giữ nguyên formatMoneyVnd cũ, không đổi hành vi', () => {
    expect(formatMoneyVndValue(15000)).toBe(formatMoneyVnd(15000));
    expect(formatMoneyVndValue(6.5)).toBe('6,5 ₫');
    expect(formatMoneyVndValue(0)).toBe('0 ₫');
  });

  it('rỗng/chữ/object/vô cực -> —, không hiện chuỗi thô', () => {
    for (const v of ['', '   ', 'không phải số', '15.000 ₫', null, undefined, NaN, Infinity, 'Infinity', '1e999', {}, [], true]) {
      expect(formatMoneyVndValue(v)).toBe('—');
    }
  });

  it('chuỗi hợp đồng: schema Y021 nhận RegFee/PayFee chuỗi rồi hiển thị được tiền', () => {
    const row = BookRecordRowSchema.parse({ BookId: 1, RegFee: '15000', PayFee: '15000.00' });
    expect(formatMoneyVndValue(row.RegFee)).toBe('15.000 ₫');
    expect(formatMoneyVndValue(row.PayFee)).toBe('15.000 ₫');
  });

  it('lich-truc dùng helper mới, không còn ép number-rồi-null', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/lich-truc.tsx'), 'utf8');
    expect(src).toContain('formatMoneyVndValue(row.RegFee)');
    expect(src).toContain('formatMoneyVndValue(row.PayFee)');
    expect(src).not.toContain("typeof row.RegFee === 'number'");
    expect(src).not.toContain("typeof row.PayFee === 'number'");
  });
});
