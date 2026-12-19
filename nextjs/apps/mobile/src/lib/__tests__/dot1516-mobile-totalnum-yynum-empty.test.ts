/**
 * dot-1516 — residual dot-1510: TotalNum/YYNum (Y009) khai schema
 * union string|number nhưng thẻ lịch trực render `?? '—'` nên chuỗi
 * rỗng/toàn khoảng trắng hiện trống sau nhãn "Số khám tối đa:"/"Đã
 * đặt hẹn:". Helper formatCountValue fail-closed '—' cho rỗng/chữ/
 * object/vô cực (nhãn chính nên hiện '—' như null, không ẩn đoạn như
 * PayFee), giữ 0 thật và chuỗi số hợp lệ hiện đúng đếm vi-VN.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { ScheduleRowSchema, formatCountValue } from '../sett-api';

describe('dot-1516 formatCountValue (TotalNum/YYNum chuỗi rỗng)', () => {
  it('chuỗi rỗng/toàn khoảng trắng -> — (trước đây hiện trống)', () => {
    expect(formatCountValue('')).toBe('—');
    expect(formatCountValue('   ')).toBe('—');
    expect(formatCountValue(null)).toBe('—');
    expect(formatCountValue(undefined)).toBe('—');
  });

  it('0 thật giữ nguyên 0, cả số lẫn chuỗi', () => {
    expect(formatCountValue(0)).toBe('0');
    expect(formatCountValue('0')).toBe('0');
    expect(formatCountValue(' 0 ')).toBe('0');
  });

  it('số và chuỗi số hợp lệ hiện đúng đếm vi-VN', () => {
    expect(formatCountValue(20)).toBe('20');
    expect(formatCountValue('20')).toBe('20');
    expect(formatCountValue(' 3 ')).toBe('3');
    expect(formatCountValue(1000)).toBe('1.000');
    expect(formatCountValue('1000')).toBe('1.000');
  });

  it('chữ/object/bool/vô cực -> —, không hiện chuỗi thô', () => {
    for (const v of ['không phải số', '20 người', NaN, Infinity, 'Infinity', '1e999', {}, [], true]) {
      expect(formatCountValue(v)).toBe('—');
    }
  });

  it('chuỗi hợp đồng: schema Y009 nhận TotalNum/YYNum chuỗi rồi hiển thị đúng', () => {
    const row = ScheduleRowSchema.parse({ ScheduId: 1, TotalNum: '', YYNum: '0' });
    expect(formatCountValue(row.TotalNum)).toBe('—');
    expect(formatCountValue(row.YYNum)).toBe('0');
    const row2 = ScheduleRowSchema.parse({ ScheduId: 2, TotalNum: '20', YYNum: 3 });
    expect(formatCountValue(row2.TotalNum)).toBe('20');
    expect(formatCountValue(row2.YYNum)).toBe('3');
  });

  it('lich-truc dùng helper mới, không còn ?? để chuỗi rỗng lọt qua', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/lich-truc.tsx'), 'utf8');
    expect(src).toContain('formatCountValue(row.TotalNum)');
    expect(src).toContain('formatCountValue(row.YYNum)');
    expect(src).not.toContain("row.TotalNum ?? '—'");
    expect(src).not.toContain("row.YYNum ?? '—'");
  });
});
