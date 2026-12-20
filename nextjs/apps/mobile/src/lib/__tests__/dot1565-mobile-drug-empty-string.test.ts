/**
 * dot-1565 — màn tiếp theo sau dot-1559 (lịch trực/lịch hẹn): thẻ tra
 * cứu thuốc (thuoc) render thô field chuỗi của DrugUsage (yfmc/yfCode
 * khai z.string() bắt buộc, py z.string().nullable().optional()) và
 * `field ?? '—'` cho DrugFormulationUsage (jxCode/yfCode khai
 * z.string().nullable().optional() trong shared-types org.ts) nên
 * chuỗi rỗng/toàn khoảng trắng lọt qua zod và hiện trống sau nhãn;
 * đoạn phụ mã vần guard `py !== ''` nên py toàn khoảng trắng vẫn
 * hiện "Mã vần    ". Dùng lại formatTextValue dot-1536 fail-closed
 * '—' (py -> '' để ẩn đoạn), giữ chuỗi/mã thật (yfCode/jxCode giữ số
 * 0 đầu, không format thành số). Không import schema từ
 * @his-next/shared-types ở đây vì package đó trỏ dist/ (có thể chưa
 * build trong worktree); thay vào đó assert khai báo schema trong
 * nguồn org.ts + mô phỏng dòng đã parse.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { formatTextValue } from '../sett-api';

describe('dot-1565 formatTextValue (thẻ tra cứu thuốc chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback ẩn đoạn mã vần (py) cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', '')).toBe('');
    expect(formatTextValue('  ', '')).toBe('');
    expect(formatTextValue(null, '')).toBe('');
    expect(formatTextValue(undefined, '')).toBe('');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi/mã thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue('  Uống sau ăn  ')).toBe('Uống sau ăn');
    // yfCode/jxCode là mã: giữ số 0 đầu, không format thành số
    expect(formatTextValue('00001')).toBe('00001');
    expect(formatTextValue(' 00001 ')).toBe('00001');
    expect(formatTextValue('US', '')).toBe('US');
  });

  it('object/mảng/bool/vô cực -> —/ẩn đoạn, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { yfmc: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
      expect(formatTextValue(v, '')).toBe('');
    }
  });

  it('gốc schema: org.ts khai yfmc/yfCode z.string(), py/jxCode nullable optional', () => {
    const org = readFileSync(
      join(__dirname, '../../../../../packages/shared-types/src/org.ts'),
      'utf8',
    );
    const usageStart = org.indexOf('export const DrugUsageSchema');
    const usage = org.slice(usageStart, org.indexOf('export type DrugUsage', usageStart));
    expect(usage).toContain('yfCode: zod.string(),');
    expect(usage).toContain('yfmc: zod.string(),');
    expect(usage).toContain('py: zod.string().nullable().optional(),');
    const formulationStart = org.indexOf('export const DrugFormulationUsageSchema');
    const formulation = org.slice(
      formulationStart,
      org.indexOf('export type DrugFormulationUsage', formulationStart),
    );
    expect(formulation).toContain('jxCode: zod.string().nullable().optional(),');
    expect(formulation).toContain('yfCode: zod.string().nullable().optional(),');
  });

  it('chuỗi hợp đồng: dòng đã parse chuỗi rỗng hiển thị —/ẩn đoạn mã vần', () => {
    const usage = { yfId: '1', yfCode: '', yfmc: '   ', py: ' ' };
    expect(formatTextValue(usage.yfmc)).toBe('—');
    expect(formatTextValue(usage.yfCode)).toBe('—');
    expect(formatTextValue(usage.py, '')).toBe('');

    const formulation = { jxCode: '', yfCode: '  ' };
    expect(formatTextValue(formulation.jxCode)).toBe('—');
    expect(formatTextValue(formulation.yfCode)).toBe('—');
  });

  it('dòng thật giữ nguyên tên/mã/mã vần/dạng bào chế', () => {
    const usage = { yfId: '1', yfCode: '00001', yfmc: 'Uống sau ăn', py: 'US' };
    expect(formatTextValue(usage.yfmc)).toBe('Uống sau ăn');
    expect(formatTextValue(usage.yfCode)).toBe('00001');
    expect(formatTextValue(usage.py, '')).toBe('US');

    const formulation = { jxCode: '00002', yfCode: '00001' };
    expect(formatTextValue(formulation.jxCode)).toBe('00002');
    expect(formatTextValue(formulation.yfCode)).toBe('00001');
  });

  it('thuoc dùng helper cho mọi field thẻ, không còn ??/thô lọt chuỗi rỗng', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/thuoc.tsx'), 'utf8');
    const cards = src.slice(src.indexOf('function UsageRow'), src.indexOf('export default'));
    const count = (s: string) => cards.split(s).length - 1;
    expect(count('formatTextValue(item.yfmc)')).toBe(1);
    // yfCode xuất hiện ở cả UsageRow lẫn FormulationRow
    expect(count('formatTextValue(item.yfCode)')).toBe(2);
    expect(count("formatTextValue(item.py, '')")).toBe(1);
    expect(count('formatTextValue(item.jxCode)')).toBe(1);
    expect(cards).toContain('{py ? ` · Mã vần ${py}` : \'\'}');
    expect(cards).not.toContain("?? '—'");
    expect(cards).not.toContain('{item.yfmc}');
    expect(cards).not.toContain('item.py !==');
  });
});
