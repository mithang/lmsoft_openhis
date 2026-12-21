import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugDictPageState, paginate } from '@/lib/drug-usage-dict';

// dot-2213 (partial-fix166, verify206) web-or: drugDictPageState bo
// loc lang dong rac + lui total/records/page + Math.max nang tong
// cua dot-2129. Spec BFF /api/drug-usage + /api/drug-formulations:
// data dung bang paginate(filtered,page,10), records=total,
// totalPages=max(1,ceil(total/10)), page kep 1..totalPages, rows
// dung slice trang. Lech invariant -> null (error state san co).
const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ yfCode: String(i), py: null }));

describe('dot-2213 web-or drugDictPageState fail-closed (partial-fix166)', () => {
  it('rong that + trang thuong + trang cuoi le + nullable giu nguyen', () => {
    expect(drugDictPageState({ rows: [], total: 0, page: 1, records: 0, totalPages: 1 }, 1, 10))
      .toEqual({ rows: [], total: 0, page: 1, records: 0, totalPages: 1 });
    expect(drugDictPageState({ rows: rowsOf(10), total: 43, page: 2, records: 43, totalPages: 5 }, 2, 10))
      .toMatchObject({ total: 43, page: 2, records: 43, totalPages: 5 });
    // Yeu cau vuot cuoi: BFF kep ve trang cuoi co 3 dong, page khac requested hop le.
    expect(drugDictPageState({ rows: rowsOf(3), total: 43, page: 5, records: 43, totalPages: 5 }, 99, 10))
      .toMatchObject({ page: 5, total: 43 });
  });

  it('khop paginate() tren moi kich thuoc/trang yeu cau', () => {
    for (const total of [0, 1, 9, 10, 11, 43, 100]) {
      for (const req of [1, 2, 5, 99]) {
        const p = paginate(rowsOf(total), req, 10);
        const payload = { rows: p.pageRows, total: p.total, page: p.page, records: p.total, totalPages: p.totalPages };
        expect(drugDictPageState(payload, req, 10)).toEqual(payload);
      }
    }
  });

  it('dong rac khong loc lang -> null', () => {
    for (const bad of [null, 'x', 5, [1], true, undefined]) {
      expect(drugDictPageState(
        { rows: [{ yfCode: '1' }, bad], total: 2, page: 1, records: 2, totalPages: 1 }, 1, 10,
      )).toBeNull();
    }
  });

  it('counts thieu/hong khong lui rows.length/trang yeu cau -> null', () => {
    const base = { rows: rowsOf(1), total: 1, page: 1, records: 1, totalPages: 1 };
    for (const bad of [undefined, null, '1', 1.5, -1, Number.NaN, Number.POSITIVE_INFINITY, 1e21, true, {}, []]) {
      expect(drugDictPageState({ ...base, total: bad }, 1, 10)).toBeNull();
      expect(drugDictPageState({ ...base, records: bad }, 1, 10)).toBeNull();
      expect(drugDictPageState({ ...base, totalPages: bad }, 1, 10)).toBeNull();
    }
    for (const bad of [undefined, null, '1', 0, 1.5, -1, Number.NaN]) {
      expect(drugDictPageState({ ...base, page: bad }, 1, 10)).toBeNull();
    }
    expect(drugDictPageState(base, 1, 0)).toBeNull();
    expect(drugDictPageState(base, 1, 2.5)).toBeNull();
  });

  it('invariant cheo lech -> null (khong Math.max/tinh lai/kep lai)', () => {
    const badPayloads = [
      { rows: rowsOf(2), total: 1, page: 1, records: 1, totalPages: 1 }, // total < rows
      { rows: rowsOf(1), total: 5, page: 1, records: 4, totalPages: 1 }, // records != total
      { rows: rowsOf(1), total: 5, page: 1, records: 5, totalPages: 99 }, // totalPages la
      { rows: [], total: 25, page: 99, records: 25, totalPages: 3 }, // page vuot (BFF da kep)
      { rows: [], total: 25, page: 2, records: 25, totalPages: 3 }, // trang giua rong
      { rows: rowsOf(5), total: 25, page: 1, records: 25, totalPages: 3 }, // slice thieu
      { rows: rowsOf(11), total: 25, page: 1, records: 25, totalPages: 3 }, // slice thua size
      { rows: rowsOf(1), total: 0, page: 1, records: 0, totalPages: 1 }, // rong gia nguoc
      { rows: [], total: 0, page: 1, records: 0, totalPages: 0 },
    ];
    for (const bad of badPayloads) expect(drugDictPageState(bad, 1, 10)).toBeNull();
  });

  it('source: BFF dung paginate/records=total, client khong con fallback', () => {
    const root = process.cwd();
    for (const route of ['drug-usage', 'drug-formulations']) {
      const src = readFileSync(join(root, `src/app/api/${route}/route.ts`), 'utf8');
      expect(src).toContain('paginate(filtered, page, rows)');
      expect(src).toContain('records: total');
    }
    const lib = readFileSync(join(root, 'src/lib/drug-usage-dict.ts'), 'utf8');
    const fn = lib.slice(lib.indexOf('export function drugDictPageState'));
    expect(fn).not.toContain('.filter(');
    expect(fn).not.toContain('Math.max(valid');
    expect(fn).not.toContain('?? safeInt(requestedPage');
    const comp = readFileSync(join(root, 'src/components/DrugUsageDictionary.tsx'), 'utf8');
    expect(comp).toContain("if (!pageState) setUsageError");
    expect(comp).toContain("if (!pageState) setFormError");
  });
});
