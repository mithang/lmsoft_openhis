import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { orRowKey } from '@/lib/or-lookup';

/** dot-2065 (verify60 residual): OrParity DataTable key. */
describe('dot-2065 OR OrParity row key', () => {
  it('Id/id thật giữ + index, Id rác lùi id thật, cả hai rác row-index, Id=0 thật', () => {
    expect(orRowKey({ Id: 'A1' }, 0)).toBe('A1-0');
    expect(orRowKey({ Id: 0 }, 1)).toBe('0-1');
    expect(orRowKey({ id: 7 }, 2)).toBe('7-2');
    expect(orRowKey({ Id: ['A1'], id: 'B2' }, 3)).toBe('B2-3');
    expect(orRowKey({ Id: true, id: Infinity }, 4)).toBe('row-4');
    expect(orRowKey({ Id: { x: 1 } }, 5)).toBe('row-5');
    expect(orRowKey({ Id: 'Infinity', id: 'NaN' }, 6)).toBe('row-6');
    expect(orRowKey(null, 7)).toBe('row-7');
  });

  it('OrParity dùng orRowKey, không String(r.Id) thô', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/OrParity.tsx'), 'utf8');
    expect(src).toContain('orRowKey(r, i)');
    expect(src).not.toContain('String(r.Id');
  });
});
