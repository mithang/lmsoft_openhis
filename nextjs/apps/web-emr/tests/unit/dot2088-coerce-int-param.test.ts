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

import { parseCatalogQuery } from '@/lib/common-catalog';
import { emrPage, emrRows } from '@/lib/emr-bff';
describe('dot-2088 catalog + emrPage/emrRows hanh vi', () => {
  it('thap phan/so JSON qua, hex/exponent/rong/bool fail', () => {
    expect(parseCatalogQuery(new URLSearchParams('kind=chan-doan&page=2'))?.page).toBe(2);
    expect(parseCatalogQuery(new URLSearchParams('kind=chan-doan&page=0x10'))).toBeNull();
    expect(parseCatalogQuery(new URLSearchParams('kind=chan-doan&pageSize=1e2'))).toBeNull();
    expect(emrPage.parse('3')).toBe(3);
    expect(emrPage.parse(3)).toBe(3);
    expect(emrPage.parse(undefined)).toBe(1);
    expect(emrRows.parse(undefined)).toBe(50);
    for (const bad of ['0x10','1e2','','1.5',true,['2'],{v:2}])
      expect(emrPage.safeParse(bad).success).toBe(false);
  });
});

describe('dot-2088 khoa nguon web-emr', () => {
  it('src khong con z.coerce.number() tran', () => {
    const bad = srcFiles().filter((f) => /z\.coerce\.number\(\)/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
