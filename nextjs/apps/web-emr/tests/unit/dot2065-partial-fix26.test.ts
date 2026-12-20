import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { settlementRowKey } from '@/lib/patient-fee';

/** dot-2065 (verify60 residual): PatientFeeViews jsnm key. */
describe('dot-2065 EMR settlement jsnm key', () => {
  it('jsnm thật giữ + index tách trùng, rác thành row-index', () => {
    expect(settlementRowKey({ jsnm: 'JS001' }, 0)).toBe('JS001-0');
    expect(settlementRowKey({ jsnm: ' JS001 ' }, 1)).toBe('JS001-1');
    expect(settlementRowKey({ jsnm: 123 }, 2)).toBe('123-2');
    for (const jsnm of [['JS001'], { x: 1 }, true, Infinity, NaN, 'Infinity', null, '']) {
      expect(settlementRowKey({ jsnm }, 4)).toBe('row-4');
    }
    expect(settlementRowKey(null, 5)).toBe('row-5');
  });

  it('component dùng settlementRowKey, không String(r.jsnm) thô', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/PatientFeeViews.tsx'), 'utf8');
    expect(src).toContain('settlementRowKey(r, i)');
    expect(src).not.toContain('String(r.jsnm');
  });
});
