import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugDictPageState, paginate } from '@/lib/drug-usage-dict';

/**
 * dot-2185 partial-fix138 (verify178) — DrugUsageDictionary web-cis
 * fail-closed theo spec BFF thật của chính portal này:
 * GET /api/drug-usage + /api/drug-formulations trả
 * `{ok:true, pagedByBff:true, data:{rows,total,page,records:total,
 * totalPages}}`; paginate total=filtered.length,
 * totalPages=max(1,ceil(total/rows)), page=clamp(requested,1,
 * totalPages), rows=slice trang đã kẹp; dòng là object
 * (DrugUsageSchema/JoinedFormulation).
 * Trước: objectRows lọc lặng dòng rác + safeCount(total,
 * rows.length) lùi/nâng total.
 */
const ROWS = Array.from({ length: 43 }, (_, i) => ({
  yfCode: String(i + 1),
  yfmc: `Cách dùng ${i + 1}`,
}));
const okPayload = (page: number, rowsPerPage = 10, rows = ROWS) => {
  const { pageRows, total, page: safePage, totalPages } = paginate(rows, page, rowsPerPage);
  return {
    ok: true,
    pagedByBff: true,
    data: { rows: pageRows, total, page: safePage, records: total, totalPages },
  };
};
const mutate = (page: number, patch: Record<string, unknown>) => {
  const p = okPayload(page);
  return { ...p, data: { ...p.data, ...patch } };
};

describe('dot-2185 DrugUsageDictionary drugDictPageState (partial-fix138)', () => {
  it('payload đúng spec paginate giữ nguyên: trang đầu/giữa/cuối lẻ', () => {
    expect(drugDictPageState(okPayload(1), 1, 10)).toMatchObject({
      total: 43, page: 1, records: 43, totalPages: 5,
    });
    expect(drugDictPageState(okPayload(1), 1, 10)?.rows).toHaveLength(10);
    expect(drugDictPageState(okPayload(5), 5, 10)?.rows).toHaveLength(3);
    expect(drugDictPageState(okPayload(5), 5, 10)?.rows[0]).toEqual(ROWS[40]);
  });

  it('rỗng thật và trang vượt cuối (kẹp về trang cuối) vẫn hợp lệ', () => {
    expect(drugDictPageState(okPayload(1, 10, []), 1, 10)).toEqual({
      rows: [], total: 0, page: 1, records: 0, totalPages: 1,
    });
    // Yêu cầu trang 99, BFF trả trang 5 với 3 dòng cuối.
    const beyond = drugDictPageState(okPayload(99), 99, 10);
    expect(beyond).toMatchObject({ total: 43, page: 5, totalPages: 5 });
    expect(beyond?.rows).toHaveLength(3);
    // Rỗng thật mà yêu cầu trang vượt: kẹp về 1.
    expect(drugDictPageState(okPayload(7, 10, []), 7, 10)).toMatchObject({
      total: 0, page: 1, totalPages: 1,
    });
  });

  it('dòng rác không còn lọc lặng -> null', () => {
    for (const bad of [null, 5, 'x', [{ yfCode: '1' }], undefined, true]) {
      const rows = [...ROWS.slice(0, 9), bad];
      expect(drugDictPageState(mutate(1, { rows }), 1, 10)).toBeNull();
    }
    // rows không phải mảng / data không phải object / ok,pagedByBff sai.
    expect(drugDictPageState(mutate(1, { rows: {} }), 1, 10)).toBeNull();
    expect(drugDictPageState({ ok: true, pagedByBff: true, data: [] }, 1, 10)).toBeNull();
    expect(drugDictPageState({ ...okPayload(1), ok: false }, 1, 10)).toBeNull();
    expect(drugDictPageState({ ...okPayload(1), pagedByBff: false }, 1, 10)).toBeNull();
    expect(drugDictPageState(null, 1, 10)).toBeNull();
    expect(drugDictPageState('ok', 1, 10)).toBeNull();
  });

  it('total/records/page/totalPages hỏng -> null, không lùi/nâng/trunc', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 43.5, '43', 1e21, null, undefined, true]) {
      expect(drugDictPageState(mutate(1, { total: bad }), 1, 10)).toBeNull();
      expect(drugDictPageState(mutate(1, { records: bad }), 1, 10)).toBeNull();
      expect(drugDictPageState(mutate(1, { page: bad }), 1, 10)).toBeNull();
      expect(drugDictPageState(mutate(1, { totalPages: bad }), 1, 10)).toBeNull();
    }
    // total nhỏ hơn số dòng (trước Math.max nâng thành 10) -> null.
    expect(drugDictPageState(mutate(1, { total: 5, records: 5, totalPages: 1 }), 1, 10)).toBeNull();
    // records lệch total, totalPages lệch ceil, page lệch clamp.
    expect(drugDictPageState(mutate(1, { records: 42 }), 1, 10)).toBeNull();
    expect(drugDictPageState(mutate(1, { totalPages: 4 }), 1, 10)).toBeNull();
    expect(drugDictPageState(mutate(1, { totalPages: 6 }), 1, 10)).toBeNull();
    expect(drugDictPageState(okPayload(2), 1, 10)).toBeNull();
    expect(drugDictPageState(mutate(99, { page: 99 }), 99, 10)).toBeNull();
  });

  it('rows.length lệch slice -> null (thiếu dòng, thừa dòng, rỗng giả)', () => {
    expect(drugDictPageState(mutate(1, { rows: ROWS.slice(0, 9) }), 1, 10)).toBeNull();
    expect(drugDictPageState(mutate(1, { rows: ROWS.slice(0, 11) }), 1, 10)).toBeNull();
    // total>0 mà rows=[] từng hiện "không tìm thấy" giả.
    expect(drugDictPageState(mutate(1, { rows: [] }), 1, 10)).toBeNull();
    // Trang cuối lẻ phải đúng 3 dòng.
    expect(drugDictPageState(mutate(5, { rows: ROWS.slice(40, 42) }), 5, 10)).toBeNull();
    // total=0 mà còn dòng.
    const empty = okPayload(1, 10, []);
    expect(
      drugDictPageState({ ...empty, data: { ...empty.data, rows: [ROWS[0]] } }, 1, 10),
    ).toBeNull();
  });

  it('tham số yêu cầu ngoài spec BFF -> null', () => {
    expect(drugDictPageState(okPayload(1), 0, 10)).toBeNull();
    expect(drugDictPageState(okPayload(1), 1.5, 10)).toBeNull();
    expect(drugDictPageState(okPayload(1), 1, 0)).toBeNull();
    expect(drugDictPageState(okPayload(1), 1, 51)).toBeNull();
  });

  it('component dùng drugDictPageState cả hai bảng, bỏ objectRows/safeCount', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/DrugUsageDictionary.tsx'),
      'utf8',
    );
    expect(src).toContain('drugDictPageState<DrugUsage>(json, up, ROWS_PER_PAGE)');
    expect(src).toContain('drugDictPageState<JoinedFormulation>(json, fp, ROWS_PER_PAGE)');
    expect(src).not.toContain('objectRows<');
    expect(src).not.toContain('safeCount(');
  });
});
