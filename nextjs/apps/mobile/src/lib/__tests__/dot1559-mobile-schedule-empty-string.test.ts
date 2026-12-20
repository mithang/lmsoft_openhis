/**
 * dot-1559 — màn tiếp theo sau dot-1553 (thu phí): thẻ lịch trực/lịch
 * hẹn (lich-truc) render `field ?? '—'` cho field chuỗi của
 * ScheduleRow (ysxm/czksmc/ghxmmc) và BookRecordRow (xm/yyzt/kh/ks/ys,
 * khai z.string().nullable().optional()) nên chuỗi rỗng/toàn khoảng
 * trắng lọt qua zod và hiện trống sau nhãn; đoạn phụ
 * `row.ghxmmc ? …` / `row.ys ? ' · BS …'` với chuỗi toàn khoảng trắng
 * còn truthy -> hiện đoạn trống. Dùng lại formatTextValue dot-1536
 * fail-closed '—' (ghxmmc/ys -> '' để ẩn đoạn), giữ chuỗi/mã thật
 * (kh giữ số 0 đầu). QueueNo/PayFee (union string|number) trước đây
 * guard bằng String(...).trim() nên object lọt thành
 * '[object Object]'/'Đã trả: —'; nay guard qua formatTextValue(…, '')
 * để rỗng/object/vô cực ẩn đoạn, giữ 0 thật, tiền vẫn qua
 * formatMoneyVndValue.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  BookRecordRowSchema,
  ScheduleRowSchema,
  formatMoneyVndValue,
  formatTextValue,
} from '../sett-api';

describe('dot-1559 formatTextValue (thẻ lịch trực/lịch hẹn chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback ẩn đoạn phụ (ghxmmc/ys/QueueNo/PayFee) cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', '')).toBe('');
    expect(formatTextValue('  ', '')).toBe('');
    expect(formatTextValue(null, '')).toBe('');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi/mã thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue(5)).toBe('5');
    expect(formatTextValue(' 5 ')).toBe('5');
    expect(formatTextValue('  Khoa Nội  ')).toBe('Khoa Nội');
    // kh là số thẻ: giữ số 0 đầu, không format thành số
    expect(formatTextValue('00010000')).toBe('00010000');
    expect(formatTextValue('Đã đặt hẹn')).toBe('Đã đặt hẹn');
  });

  it('object/mảng/bool/vô cực -> —/ẩn đoạn, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { xm: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
      expect(formatTextValue(v, '')).toBe('');
    }
  });

  it('chuỗi hợp đồng: schema lịch trực nhận chuỗi rỗng rồi hiển thị —/ẩn đoạn', () => {
    const row = ScheduleRowSchema.parse({
      ysxm: '',
      czksmc: '   ',
      ghxmmc: ' ',
    });
    expect(formatTextValue(row.ysxm)).toBe('—');
    expect(formatTextValue(row.czksmc)).toBe('—');
    expect(formatTextValue(row.ghxmmc, '')).toBe('');
  });

  it('chuỗi hợp đồng: schema lịch hẹn nhận chuỗi rỗng rồi hiển thị —/ẩn đoạn, 0 giữ 0', () => {
    const row = BookRecordRowSchema.parse({
      xm: '',
      yyzt: '  ',
      kh: '',
      ks: '   ',
      ys: ' ',
      QueueNo: '',
      PayFee: '   ',
    });
    expect(formatTextValue(row.xm)).toBe('—');
    expect(formatTextValue(row.yyzt)).toBe('—');
    expect(formatTextValue(row.kh)).toBe('—');
    expect(formatTextValue(row.ks)).toBe('—');
    expect(formatTextValue(row.ys, '')).toBe('');
    expect(formatTextValue(row.QueueNo, '')).toBe('');
    expect(formatTextValue(row.PayFee, '')).toBe('');

    const zero = BookRecordRowSchema.parse({ QueueNo: 0, PayFee: 0 });
    expect(formatTextValue(zero.QueueNo, '')).toBe('0');
    expect(formatTextValue(zero.PayFee, '')).toBe('0');
    expect(formatMoneyVndValue(zero.PayFee)).toBe('0 ₫');
  });

  it('dòng thật giữ nguyên tên/khoa/mã/trạng thái/số thứ tự/tiền', () => {
    const sched = ScheduleRowSchema.parse({
      ysxm: 'A Binh',
      czksmc: 'Khoa Nội',
      ghxmmc: 'Khám thường',
    });
    expect(formatTextValue(sched.ysxm)).toBe('A Binh');
    expect(formatTextValue(sched.czksmc)).toBe('Khoa Nội');
    expect(formatTextValue(sched.ghxmmc, '')).toBe('Khám thường');

    const book = BookRecordRowSchema.parse({
      xm: 'Nguyen Van A',
      yyzt: 'Đã đặt hẹn',
      kh: '00010000',
      ks: 'Khoa Nội',
      ys: 'A Binh',
      QueueNo: ' 5 ',
      PayFee: '15000',
    });
    expect(formatTextValue(book.xm)).toBe('Nguyen Van A');
    expect(formatTextValue(book.yyzt)).toBe('Đã đặt hẹn');
    expect(formatTextValue(book.kh)).toBe('00010000');
    expect(formatTextValue(book.ks)).toBe('Khoa Nội');
    expect(formatTextValue(book.ys, '')).toBe('A Binh');
    expect(formatTextValue(book.QueueNo, '')).toBe('5');
    expect(formatTextValue(book.PayFee, '')).toBe('15000');
    expect(formatMoneyVndValue(book.PayFee)).toBe('15.000 ₫');
  });

  it('lich-truc dùng helper cho mọi field thẻ, không còn ??/truthy/String lọt chuỗi rỗng', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/lich-truc.tsx'), 'utf8');
    const cards = src.slice(src.indexOf('function ScheduleCard'), src.indexOf('export default'));
    const count = (s: string) => cards.split(s).length - 1;
    expect(count('formatTextValue(row.ysxm)')).toBe(1);
    expect(count('formatTextValue(row.czksmc)')).toBe(1);
    expect(count("formatTextValue(row.ghxmmc, '')")).toBe(1);
    expect(count('formatTextValue(row.xm)')).toBe(1);
    expect(count('formatTextValue(row.yyzt)')).toBe(1);
    expect(count('formatTextValue(row.kh)')).toBe(1);
    expect(count('formatTextValue(row.ks)')).toBe(1);
    expect(count("formatTextValue(row.ys, '')")).toBe(1);
    expect(count("formatTextValue(row.QueueNo, '')")).toBe(1);
    expect(count("formatTextValue(row.PayFee, '')")).toBe(1);
    expect(cards).toContain('formatMoneyVndValue(row.PayFee)');
    expect(cards).not.toContain("?? '—'");
    expect(cards).not.toMatch(/row\.ghxmmc \?/);
    expect(cards).not.toMatch(/row\.ys \?/);
    expect(cards).not.toContain('String(row.QueueNo)');
    expect(cards).not.toContain('String(row.PayFee)');
  });
});
