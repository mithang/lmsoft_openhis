/**
 * dot-1536 — residual dot-1522: thẻ hàng đợi (hang-doi) render
 * `field ?? '—'` cho field chuỗi của RegistrationRow (brxm/mzh/ksmc/
 * ysxm khai z.string().nullable().optional()) nên chuỗi rỗng/toàn
 * khoảng trắng lọt qua zod và hiện trống sau nhãn; ysxm toàn khoảng
 * trắng còn truthy nên hiện "BS   ". Helper formatTextValue
 * fail-closed '—' (hoặc fallback riêng của nhãn) cho rỗng/khoảng
 * trắng/object/bool/vô cực, giữ 0 thật (queno) và chuỗi thật nguyên
 * vẹn (mzh giữ số 0 đầu, không qua format số).
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { RegistrationRowSchema, formatTextValue } from '../sett-api';

describe('dot-1536 formatTextValue (thẻ hàng đợi chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback riêng của nhãn (ksmc/ysxm) cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', 'Chưa rõ khoa')).toBe('Chưa rõ khoa');
    expect(formatTextValue('  ', 'Chưa rõ khoa')).toBe('Chưa rõ khoa');
    expect(formatTextValue('  ', '')).toBe('');
    expect(formatTextValue(null, '')).toBe('');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue(3)).toBe('3');
    expect(formatTextValue('A Binh')).toBe('A Binh');
    expect(formatTextValue('  Khoa Nội  ')).toBe('Khoa Nội');
    // mzh là mã: giữ số 0 đầu, không format thành số
    expect(formatTextValue('000123')).toBe('000123');
  });

  it('object/mảng/bool/vô cực -> —, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { xm: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('chuỗi hợp đồng: schema hàng đợi nhận chuỗi rỗng rồi hiển thị —', () => {
    const row = RegistrationRowSchema.parse({ queno: 0, brxm: '', mzh: '  ', ksmc: '', ysxm: ' ' });
    expect(formatTextValue(row.queno)).toBe('0');
    expect(formatTextValue(row.brxm)).toBe('—');
    expect(formatTextValue(row.mzh)).toBe('—');
    expect(formatTextValue(row.ksmc, 'Chưa rõ khoa')).toBe('Chưa rõ khoa');
    expect(formatTextValue(row.ysxm, '')).toBe('');
    const row2 = RegistrationRowSchema.parse({ queno: 3, brxm: 'A Binh', mzh: '2410120860003' });
    expect(formatTextValue(row2.queno)).toBe('3');
    expect(formatTextValue(row2.brxm)).toBe('A Binh');
    expect(formatTextValue(row2.mzh)).toBe('2410120860003');
  });

  it('hang-doi dùng helper cho mọi field thẻ, không còn ?? lọt chuỗi rỗng', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/hang-doi.tsx'), 'utf8');
    const card = src.slice(src.indexOf('function QueueRow'), src.indexOf('export default'));
    expect(card).toContain('formatTextValue(row.queno)');
    expect(card).toContain('formatTextValue(row.brxm)');
    expect(card).toContain("formatTextValue(row.ksmc, 'Chưa rõ khoa')");
    expect(card).toContain("formatTextValue(row.ysxm, '')");
    expect(card).toContain('formatTextValue(row.mzh)');
    expect(card).not.toContain("?? '—'");
    expect(card).not.toContain("?? 'Chưa rõ khoa'");
    expect(card).not.toContain('row.ysxm ?');
  });
});
