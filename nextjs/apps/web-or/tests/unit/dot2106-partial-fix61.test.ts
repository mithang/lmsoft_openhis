import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { chargeItemPageState } from '@/components/ChargeItemSearch';

// dot-2106 (partial-fix61): ChargeItemSearch total/page/totalPages
// trần mẫu dot-2104/2105 — Infinity/âm/lẻ/chuỗi/1e21 phân trang
// giả, dòng không-object + scopeLabel/categoryName object crash
// render / [object Object]. Error đã qua firstNonEmptyText (dot-1634).
describe('dot-2106 chargeItemPageState (web-or)', () => {
  it('lọc dòng rác, totalPages suy từ total thật (20/trang), page kẹp', () => {
    const st = chargeItemPageState(
      [{ code: 'a' }, null, 5, 'x', [{ code: 'b' }], { code: 'b' }],
      300,
      99,
      999,
      99,
    );
    expect(st.rows).toHaveLength(2);
    expect(st).toMatchObject({ total: 300, page: 15, totalPages: 15 });
    expect(chargeItemPageState([{ code: 'a' }], 0, 1, 1, 1).total).toBe(1);
  });

  it('total Infinity/NaN/âm/lẻ/chuỗi/1e21 lùi số dòng, tin totalPages thật', () => {
    const rows = [{ code: 'a' }, { code: 'b' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '300', 1e21, null]) {
      expect(chargeItemPageState(rows, bad, 1, 1, 1).total).toBe(2);
      expect(chargeItemPageState(rows, bad, 1, bad, 1).totalPages).toBe(1);
    }
    expect(chargeItemPageState(rows, '300', 3, 15, 3)).toMatchObject({
      total: 2,
      page: 3,
      totalPages: 15,
    });
    expect(chargeItemPageState(null, 300, 1, 15, 1)).toEqual({
      rows: [],
      total: 300,
      page: 1,
      totalPages: 15,
    });
  });

  it('hết trần total/page + render thô scopeLabel/categoryName (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/ChargeItemSearch.tsx'), 'utf8');
    expect(src).not.toContain('json.total ??');
    expect(src).not.toContain('json.totalPages ??');
    expect(src).not.toContain('setRows(json.data)');
    expect(src).not.toContain('{row.scopeLabel}');
    expect(src).toContain("typeof row.categoryName === 'string'");
    // error object vẫn qua firstNonEmptyText, không ?? thô.
    expect(src).toContain('firstNonEmptyText(json.error');
    expect(src).not.toContain('json.error ??');
  });
});
