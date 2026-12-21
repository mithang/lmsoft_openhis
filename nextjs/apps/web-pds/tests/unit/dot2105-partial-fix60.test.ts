import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { medicinePageState } from '@/components/MedicineSearch';

// dot-2105 (partial-fix60): MedicineSearch total/page/totalPages trần
// — totalPages Infinity vòng gom jx fetch vô hạn, âm/lẻ/chuỗi/1e21
// phân trang giả, dòng không-object crash render/dedupe.
describe('dot-2105 medicinePageState (web-pds)', () => {
  it('lọc dòng không-object, totalPages suy từ total thật (20/trang)', () => {
    const st = medicinePageState(
      [{ ypCode: 'a' }, null, 5, 'x', [{ ypCode: 'b' }], { ypCode: 'b' }],
      300,
      2,
      999,
      2,
    );
    expect(st.rows).toHaveLength(2);
    expect(st).toMatchObject({ total: 300, page: 2, totalPages: 15 });
    expect(medicinePageState([{ ypCode: 'a' }], 0, 1, 1, 1).total).toBe(1);
  });

  it('total Infinity/NaN/âm/lẻ/chuỗi/1e21 lùi số dòng, tin totalPages thật', () => {
    const rows = [{ ypCode: 'a' }, { ypCode: 'b' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '300', 1e21, null]) {
      expect(medicinePageState(rows, bad, 1, 1, 1).total).toBe(2);
    }
    expect(medicinePageState(rows, '300', 3, 15, 3)).toMatchObject({
      total: 2, page: 3, totalPages: 15,
    });
  });

  it('vòng gom jx (100/trang): totalPages Infinity không còn fetch vô hạn', () => {
    const rows = [{ ypCode: 'a' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 1.5, '3', 0, null]) {
      expect(medicinePageState(rows, bad, 1, bad, 1, 100).totalPages).toBe(1);
    }
    expect(medicinePageState(rows, 300, 1, Number.POSITIVE_INFINITY, 1, 100).totalPages).toBe(3);
    // page vượt totalPages thật bị kẹp, không hiện trang giả.
    expect(medicinePageState(rows, 300, 99, 99, 99).page).toBe(15);
    expect(medicinePageState(null, 300, 1, 15, 1)).toEqual({
      rows: [], total: 300, page: 1, totalPages: 15,
    });
  });

  it('error object không thành [object Object] (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/MedicineSearch.tsx'), 'utf8');
    expect(src).toContain("typeof json.error === 'string' && json.error.trim()");
    expect(src).not.toContain('json.error ??');
    expect(src).not.toContain('pages = json.totalPages');
  });
});
