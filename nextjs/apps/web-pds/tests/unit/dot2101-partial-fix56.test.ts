import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf } from '@/lib/int-param';

// dot-2101 partial-fix56: StockSearch ngưỡng sắp hết state số qua
// Number() trần — gõ 1e3 thành 1000 im lặng, 1.5/20000 nộp đi rồi
// BFF stock (intParamOf + zod int 0..10000) 400 chung chung. Nay
// state chữ + guard intParamOf/range tại client kèm nhãn.
describe('dot-2101 pds lowThreshold guard', () => {
  it('parse ngưỡng như BFF: thập phân thuần qua, hex/scientific/lẻ hỏng', () => {
    const parse = (v: string) => intParamOf(v, NaN);
    expect(parse('0')).toBe(0);
    expect(parse('10000')).toBe(10000);
    for (const bad of ['0x10', '1e3', '1.5', '+5', '5.0', '']) {
      expect(Number.isNaN(parse(bad))).toBe(true);
    }
    // Âm/vượt trần parse được nhưng range guard client chặn như BFF.
    expect(parse('-1')).toBe(-1);
    expect(parse('20000')).toBe(20000);
  });

  it('StockSearch không còn Number() trần cho ngưỡng, có guard 0..10000', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/StockSearch.tsx'), 'utf8');
    expect(src).not.toContain('Number(e.target.value)');
    expect(src).toContain("useState('10')");
    expect(src).toContain('th > 10000');
    expect(src).toContain('Ngưỡng sắp hết phải là số nguyên từ 0 đến 10000');
  });
});
