import { describe, expect, it } from 'vitest';
import { diagnosePageState } from '@/lib/diagnose-page';
import { sysDictionaryPageState } from '@/lib/sys-dictionary-page';
import { normalizeRows } from '@/components/BaseCrudClient';

// dot-2107 (partial-fix62): DiagnoseLookup/SysDictionary total/page
// trần + normalizeRows semantics (lẻ/1e21/chuỗi cực dài không trunc).
describe('dot-2107 base-hosp total/page (partial-fix62)', () => {
  // dot-2184: diagnosePageState fail-closed (chi tiết ở
  // dot2184-partial-fix137.test.ts) — không còn lọc dòng rác/lùi
  // total/kẹp count như dot-2107.
  it('diagnosePageState payload đúng spec giữ, dòng rác/count lệch -> null', () => {
    const st = diagnosePageState(
      { ok: true, data: [{ ZDDM: 'A00' }], total: 37781, count: 1 },
      1,
      15,
    );
    // Trang 1 pageSize 15 mà total 37781 chỉ có 1 dòng = lệch slice.
    expect(st).toBeNull();
    expect(
      diagnosePageState({ ok: true, data: [{ ZDDM: 'A' }, { ZDDM: 'B' }], total: 2, count: 2 }, 1, 15),
    ).toMatchObject({ total: 2, count: 2 });
    expect(
      diagnosePageState({ ok: true, data: [{ ZDDM: 'A00' }, null], total: 2, count: 2 }, 1, 15),
    ).toBeNull();
  });

  it('diagnose total/count Infinity/âm/lẻ/chuỗi/1e21 -> null, không lùi', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '42', 1e21, null]) {
      expect(
        diagnosePageState({ ok: true, data: [{ ZDDM: 'A' }], total: bad, count: 1 }, 1, 15),
      ).toBeNull();
      expect(
        diagnosePageState({ ok: true, data: [{ ZDDM: 'A' }], total: 1, count: bad }, 1, 15),
      ).toBeNull();
    }
  });

  // dot-2186: sysDictionaryPageState fail-closed (chi tiết ở
  // dot2186-partial-fix139.test.ts) — không còn lọc dòng rác/lùi
  // total/suy lại totalPages/ẩn count như dot-2107.
  it('sysDictionaryPageState payload đúng spec giữ, dòng rác/totalPages lệch -> null', () => {
    const ok = {
      ok: true,
      data: [{ type: 'XT_YP_TSSX', itemCount: 5 }],
      total: 61,
      count: 1,
      totalPages: 5,
      page: 5,
      pageSize: 15,
      typeCount: 72,
      itemCount: 388,
    };
    expect(sysDictionaryPageState(ok, 5, 15, null)).toMatchObject({ total: 61, totalPages: 5 });
    expect(
      sysDictionaryPageState({ ...ok, data: [{ type: 'XT_YP_TSSX', itemCount: 5 }, null], count: 2 }, 5, 15, null),
    ).toBeNull();
    expect(sysDictionaryPageState({ ...ok, totalPages: 999 }, 5, 15, null)).toBeNull();
  });

  it('sysDictionary total/count hỏng -> null, không lùi về số dòng', () => {
    const ok = {
      ok: true,
      data: [{ type: 'A', itemCount: 1 }],
      total: 1,
      count: 1,
      totalPages: 1,
      page: 1,
      pageSize: 15,
      typeCount: 1,
      itemCount: 1,
    };
    for (const bad of [Number.POSITIVE_INFINITY, -3, 1.5, '72', 1e21]) {
      expect(sysDictionaryPageState({ ...ok, total: bad }, 1, 15, null)).toBeNull();
      expect(sysDictionaryPageState({ ...ok, typeCount: bad }, 1, 15, null)).toBeNull();
      expect(sysDictionaryPageState({ ...ok, itemCount: bad }, 1, 15, null)).toBeNull();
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
