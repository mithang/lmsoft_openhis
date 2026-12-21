import { describe, expect, it } from 'vitest';
import { diagnosePageState } from '@/components/DiagnoseLookup';
import { sysDictionaryCount, sysDictionaryPageState } from '@/components/SysDictionary';
import { normalizeRows } from '@/components/BaseCrudClient';

// dot-2107 (partial-fix62): DiagnoseLookup/SysDictionary total/page
// trần + normalizeRows semantics (lẻ/1e21/chuỗi cực dài không trunc).
describe('dot-2107 base-hosp total/page (partial-fix62)', () => {
  it('diagnosePageState lọc dòng rác, total thật giữ, count kẹp', () => {
    const st = diagnosePageState([{ ZDDM: 'A00' }, null, 5, 'x', [{ ZDDM: 'B' }]], 37781, 99);
    expect(st.data).toHaveLength(1);
    expect(st).toMatchObject({ total: 37781, count: 1 });
    expect(diagnosePageState([{ ZDDM: 'A' }, { ZDDM: 'B' }], 1, 2).total).toBe(2);
  });

  it('diagnose total Infinity/âm/lẻ/chuỗi/1e21 lùi số dòng', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '42', 1e21, null]) {
      expect(diagnosePageState([{ ZDDM: 'A' }], bad, bad)).toMatchObject({ total: 1, count: 1 });
    }
  });

  it('sysDictionaryPageState: total thật suy totalPages, loại rác lọc', () => {
    const st = sysDictionaryPageState(
      [{ type: 'XT_YP_TSSX', itemCount: 5 }, null, { type: { x: 1 }, itemCount: 1 }, { name: 'Mục', code: '1' }],
      72,
      999,
    );
    expect(st.rows).toHaveLength(2);
    expect(st).toMatchObject({ total: 72, totalPages: 5 });
  });

  it('sysDictionary total hỏng lùi dòng, tin totalPages thật; count rác undefined', () => {
    for (const bad of [Number.POSITIVE_INFINITY, -3, 1.5, '72', 1e21]) {
      expect(sysDictionaryPageState([{ type: 'A', itemCount: 1 }], bad, 4)).toMatchObject({
        total: 1,
        totalPages: 4,
      });
    }
    expect(sysDictionaryCount(388)).toBe(388);
    for (const bad of [Number.POSITIVE_INFINITY, -1, 2.5, '388', 1e21, null]) {
      expect(sysDictionaryCount(bad)).toBeUndefined();
    }
  });

  it('normalizeRows: lẻ/1e21/chuỗi cực dài fail-closed (dot-2177), chuỗi nguyên giữ', () => {
    const rows = [{ Id: 1 }, { Id: 2 }];
    expect(normalizeRows({ rows, records: '42' }).total).toBe(42);
    expect(normalizeRows({ rows, records: 42 }).total).toBe(42);
    for (const bad of [2.5, 1e21, Number.POSITIVE_INFINITY, '9'.repeat(400), '9007199254740993']) {
      expect(() => normalizeRows({ rows, records: bad })).toThrow(
        'tổng số bản ghi không hợp lệ',
      );
    }
  });
});
