/**
 * dot-1544 — màn tiếp theo sau dot-1539 (bệnh nhân): thẻ nội trú
 * (noi-tru) render `field ?? '—'` cho field chuỗi của InHosPatientRow
 * (xm/zyh/kh/bqmc/cw/brxzmc, khai z.string().nullable().optional()) và
 * zyts (z.number().nullable().optional()), nên chuỗi rỗng/toàn khoảng
 * trắng lọt qua zod và hiện trống sau nhãn "Số nội trú/Thẻ/Số ngày
 * nằm/Đối tượng"; `zyh || '—'` ở 2 dòng danh sách bắt chuỗi rỗng nhưng
 * không bắt toàn khoảng trắng; đoạn giường `row.cw ? ' · Giường …'`
 * với cw toàn khoảng trắng còn truthy -> "Giường    ". Dùng lại
 * formatTextValue dot-1536 fail-closed '—' (cw -> '' để ẩn đoạn),
 * giữ 0 thật (zyts) và chuỗi/mã thật (zyh/kh/cw giữ số 0 đầu).
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { InHosPatientRowSchema, formatTextValue } from '../sett-api';

describe('dot-1544 formatTextValue (thẻ nội trú chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback ẩn đoạn giường (cw) cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', '')).toBe('');
    expect(formatTextValue('  ', '')).toBe('');
    expect(formatTextValue(null, '')).toBe('');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi/mã thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue(8)).toBe('8');
    expect(formatTextValue('A Binh')).toBe('A Binh');
    expect(formatTextValue('  Khu 1 Khoa Noi  ')).toBe('Khu 1 Khoa Noi');
    // zyh/kh/cw là mã: giữ số 0 đầu, không format thành số
    expect(formatTextValue('01000')).toBe('01000');
    expect(formatTextValue('10000')).toBe('10000');
    expect(formatTextValue('01')).toBe('01');
  });

  it('object/mảng/bool/vô cực -> —, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { xm: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
      expect(formatTextValue(v, '')).toBe('');
    }
  });

  it('chuỗi hợp đồng: schema nội trú nhận chuỗi rỗng rồi hiển thị —/ẩn giường, zyts 0 giữ 0', () => {
    const row = InHosPatientRowSchema.parse({
      zyh: '  ',
      xm: '',
      kh: '',
      bqmc: ' ',
      cw: '   ',
      zyts: 0,
      brxzmc: '',
    });
    expect(formatTextValue(row.xm)).toBe('—');
    expect(formatTextValue(row.zyh)).toBe('—');
    expect(formatTextValue(row.kh)).toBe('—');
    expect(formatTextValue(row.bqmc)).toBe('—');
    expect(formatTextValue(row.brxzmc)).toBe('—');
    expect(formatTextValue(row.cw, '')).toBe('');
    expect(formatTextValue(row.zyts)).toBe('0');
    const row2 = InHosPatientRowSchema.parse({
      zyh: '01000',
      xm: 'A Binh',
      kh: '10000',
      bqmc: 'Khu 1 Khoa Noi',
      cw: '01',
      zyts: 8,
      brxzmc: 'Tu chi tra',
    });
    expect(formatTextValue(row2.xm)).toBe('A Binh');
    expect(formatTextValue(row2.zyh)).toBe('01000');
    expect(formatTextValue(row2.kh)).toBe('10000');
    expect(formatTextValue(row2.bqmc)).toBe('Khu 1 Khoa Noi');
    expect(formatTextValue(row2.cw, '')).toBe('01');
    expect(formatTextValue(row2.zyts)).toBe('8');
    expect(formatTextValue(row2.brxzmc)).toBe('Tu chi tra');
  });

  it('noi-tru dùng helper cho mọi field thẻ, không còn ??/||/truthy lọt chuỗi rỗng', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/noi-tru.tsx'), 'utf8');
    const cards = src.slice(src.indexOf('function InHosSummaryCard'), src.indexOf('export default'));
    const count = (s: string) => cards.split(s).length - 1;
    expect(count('formatTextValue(row.xm)')).toBe(3);
    expect(count('formatTextValue(row.bqmc)')).toBe(3);
    expect(count('formatTextValue(row.zyts)')).toBe(3);
    expect(count('formatTextValue(row.brxzmc)')).toBe(3);
    expect(count("formatTextValue(row.cw, '')")).toBe(3);
    expect(count('formatTextValue(zyh)')).toBe(2);
    expect(cards).toContain('formatTextValue(row.zyh)');
    expect(cards).toContain('formatTextValue(row.kh)');
    expect(cards).not.toContain("?? '—'");
    expect(cards).not.toContain("zyh || '—'");
    expect(cards).not.toMatch(/row\.cw \?/);
  });
});
