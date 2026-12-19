/**
 * dot-1539 — màn tiếp theo sau dot-1536 (hàng đợi): thẻ bệnh nhân
 * (benh-nhan) render `field ?? '—'` cho field chuỗi của
 * RegRecordRow (xm/mzh/kh/blh/brxz) và RegistrationRow (brxm/mzh/
 * ksmc/ysxm), đều khai z.string().nullable().optional(), nên chuỗi
 * rỗng/toàn khoảng trắng lọt qua zod và hiện trống sau nhãn; đoạn
 * phụ queue.ksmc/ysxm toàn khoảng trắng còn truthy -> " ·    "/
 * "BS   ". Dùng lại formatTextValue dot-1536 fail-closed '—' (hoặc
 * fallback riêng của nhãn), giữ 0 thật (queno) và chuỗi/mã thật.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { RegRecordRowSchema, RegistrationRowSchema, formatTextValue } from '../sett-api';

describe('dot-1539 formatTextValue (thẻ bệnh nhân chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback riêng của nhãn (ksmc/ysxm/queue) cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', 'Chưa rõ khoa')).toBe('Chưa rõ khoa');
    expect(formatTextValue('  ', 'Chưa rõ khoa')).toBe('Chưa rõ khoa');
    expect(formatTextValue('  ', '')).toBe('');
    expect(formatTextValue(null, '')).toBe('');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi/mã thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue(3)).toBe('3');
    expect(formatTextValue('A Binh')).toBe('A Binh');
    expect(formatTextValue('  Khoa Nội  ')).toBe('Khoa Nội');
    // mzh/kh/blh là mã: giữ số 0 đầu, không format thành số
    expect(formatTextValue('000123')).toBe('000123');
    expect(formatTextValue('10000')).toBe('10000');
  });

  it('object/mảng/bool/vô cực -> —, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { xm: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
      expect(formatTextValue(v, '')).toBe('');
    }
  });

  it('chuỗi hợp đồng: schema hồ sơ nhận chuỗi rỗng rồi hiển thị —', () => {
    const record = RegRecordRowSchema.parse({ xm: '', mzh: '  ', kh: '', blh: ' ', brxz: '' });
    expect(formatTextValue(record.xm)).toBe('—');
    expect(formatTextValue(record.mzh)).toBe('—');
    expect(formatTextValue(record.kh)).toBe('—');
    expect(formatTextValue(record.blh)).toBe('—');
    expect(formatTextValue(record.brxz)).toBe('—');
    const record2 = RegRecordRowSchema.parse({
      xm: 'A Binh',
      mzh: '2410120860003',
      kh: '10000',
      blh: '000123',
      brxz: 'BHYT',
    });
    expect(formatTextValue(record2.xm)).toBe('A Binh');
    expect(formatTextValue(record2.mzh)).toBe('2410120860003');
    expect(formatTextValue(record2.kh)).toBe('10000');
    expect(formatTextValue(record2.blh)).toBe('000123');
    expect(formatTextValue(record2.brxz)).toBe('BHYT');
  });

  it('chuỗi hợp đồng: ca chờ/queue rỗng -> —/ẩn đoạn, queno 0 giữ 0', () => {
    const row = RegistrationRowSchema.parse({ queno: 0, brxm: '', mzh: '  ', ksmc: '', ysxm: ' ' });
    expect(formatTextValue(row.queno)).toBe('0');
    expect(formatTextValue(row.brxm)).toBe('—');
    expect(formatTextValue(row.mzh)).toBe('—');
    expect(formatTextValue(row.ksmc, 'Chưa rõ khoa')).toBe('Chưa rõ khoa');
    expect(formatTextValue(row.ysxm, '')).toBe('');
    const queue = { queno: 0, ksmc: '   ', ysxm: '' };
    expect(formatTextValue(queue.queno)).toBe('0');
    expect(formatTextValue(queue.ksmc, '')).toBe('');
    expect(formatTextValue(queue.ysxm, '')).toBe('');
  });

  it('benh-nhan dùng helper cho mọi field thẻ, không còn ?? lọt chuỗi rỗng', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/benh-nhan.tsx'), 'utf8');
    const cards = src.slice(src.indexOf('function RecordCard'), src.indexOf('export default'));
    for (const s of [
      'formatTextValue(record.xm)',
      'formatTextValue(record.mzh)',
      'formatTextValue(record.kh)',
      'formatTextValue(record.blh)',
      'formatTextValue(record.brxz)',
      'formatTextValue(record.queue.queno)',
      "formatTextValue(record.queue.ksmc, '')",
      "formatTextValue(record.queue.ysxm, '')",
      'formatTextValue(row.queno)',
      'formatTextValue(row.brxm)',
      "formatTextValue(row.ksmc, 'Chưa rõ khoa')",
      "formatTextValue(row.ysxm, '')",
      'formatTextValue(row.mzh)',
    ]) {
      expect(cards).toContain(s);
    }
    expect(cards).not.toContain("?? '—'");
    expect(cards).not.toContain("?? 'Chưa rõ khoa'");
    expect(cards).not.toMatch(/\.ysxm \?/);
    expect(cards).not.toMatch(/queue\.ksmc \?/);
  });
});
