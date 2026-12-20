import { describe, expect, it } from 'vitest';
import { drugUsageZtCellText, joinFormulationUsage } from '@/lib/drug-usage-dict';

// dot-2064 (verify60, residual verify59): drug-usage zt còn
// String(zt ?? '') — mảng ['1'] thành Hiệu lực giả, object thành
// 'Mã [object Object]', join zt .trim() vỡ khi zt không phải chuỗi.
describe('dot-2064 OR drug-usage zt identity', () => {
  it('zt rác -> —, zt thật/bool .NET/số hữu hạn giữ nhãn', () => {
    for (const v of [['1'], {}, NaN, Infinity, 'Infinity', 'NaN', '  ']) {
      expect(drugUsageZtCellText(v as never)).toBe('—');
    }
    expect(drugUsageZtCellText('1')).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText(true)).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText(1 as never)).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText('0')).toBe('Ngừng dùng');
    expect(drugUsageZtCellText(false)).toBe('Ngừng dùng');
    expect(drugUsageZtCellText('2')).toBe('Mã 2 (chưa xác minh ý nghĩa)');
  });
  it('joinFormulationUsage: zt rác -> null không vỡ, zt đệm trim giữ', () => {
    const out = joinFormulationUsage(
      [
        { jxCode: '1', yfCode: '5', zt: ['1'] },
        { jxCode: '2', yfCode: '5', zt: ' 1 ' },
        { jxCode: '3', yfCode: '5', zt: 'Infinity' },
      ] as never[],
      [{ yfCode: '5', yfmc: 'Uong', yplx: '1' }] as never[],
    );
    expect(out.map((r) => r.zt)).toEqual([null, '1', null]);
  });
});
