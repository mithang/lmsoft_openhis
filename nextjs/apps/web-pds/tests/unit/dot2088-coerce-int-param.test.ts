import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2088 partial-fix43 — ho z.coerce.number con sot (sett da fix
 * dot-1683, cis dot-1756): offset/limit/page/pageSize/rows/lowThreshold
 * qua coerce nhan '0x10'->16/'1e2'->100/''->0 thanh phan trang gia.
 * Nay union string|number -> intParamOf (chi nguyen thap phan thuan)
 * -> pipe int/min/max cu; dang hong -> NaN -> 400 nhu am/0 cu, gia tri
 * thap phan that va so JSON (emrPage/emrRows) giu nguyen.
 */
function srcFiles(): string[] {
  const dir = join(process.cwd(), 'src');
  const out: string[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e)) out.push(p);
    }
  };
  walk(dir);
  return out;
}

import { parseDictionaryQuery } from '@/lib/sys-dictionary';
describe('dot-2088 parseDictionaryQuery hanh vi', () => {
  it('thap phan that qua, hex/exponent/rong throw (400)', () => {
    expect(parseDictionaryQuery(new URLSearchParams('page=2&pageSize=15')).page).toBe(2);
    for (const q of ['page=0x10','page=1e2','page=','pageSize=0x10','pageSize=1.5'])
      expect(() => parseDictionaryQuery(new URLSearchParams(q))).toThrow();
  });
});

describe('dot-2088 khoa nguon web-pds', () => {
  it('src khong con z.coerce.number() tran', () => {
    const bad = srcFiles().filter((f) => /z\.coerce\.number\(\)/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
