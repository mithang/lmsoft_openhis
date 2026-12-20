import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockResultCellText, stockResultRows } from '@/lib/stock-result-cell';

// dot-2053 partial-fix17: ô kết quả kho object/mảng/bool/trắng/
// không hữu hạn không hiện '[object Object]'/'true'/nhãn giả.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2053 PDS stock result cell', () => {
  it('scalar + nhãn theo mã trim, rác -> —', () => {
    const labels = { '1': 'Hiệu lực', '0': 'Không hiệu lực' };
    expect(stockResultCellText(labels, ' 1 ')).toBe('Hiệu lực');
    expect(stockResultCellText(labels, 0)).toBe('Không hiệu lực');
    expect(stockResultCellText(labels, 'Tên kho')).toBe('Tên kho');
    expect(stockResultCellText(labels, '   ')).toBe('—');
    for (const v of [{}, ['1'], Infinity, NaN, null, undefined])
      expect(stockResultCellText(labels, v)).toBe('—');
  });

  it('bool nhãn khai riêng thắng, không thì Có/Không', () => {
    expect(stockResultCellText({ true: 'Đã phát' }, true)).toBe('Đã phát');
    expect(stockResultCellText(undefined, true)).toBe('Có');
    expect(stockResultCellText(undefined, false)).toBe('Không');
  });

  it('stockResultRows lọc phần tử không phải object', () => {
    expect(stockResultRows([{ a: 1 }, null, 'x', [1], 5])).toEqual([{ a: 1 }]);
    expect(stockResultRows({ a: 1 })).toEqual([{ a: 1 }]);
    expect(stockResultRows(null)).toEqual([]);
    const panel = read('src/components/StockActionPanel.tsx');
    expect(panel).toContain('stockResultCellText(c.labels, row[c.key])');
    expect(panel).not.toContain('c.labels?.[String(v)]');
  });
});
