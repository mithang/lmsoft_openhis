import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { roundingListState } from '@/lib/rounding-page';
import { toRoundingRow } from '@/lib/rounding-list';

/**
 * dot-2193 partial-fix146 (verify186) — RoundingList web-cis
 * fail-closed theo spec BFF thật: GET /api/cis/danh-sach-noi-tru
 * trả `{ok:true, data:rows}` (40004 -> `{ok:true, data:[], note}`),
 * mỗi dòng toRoundingRow(...) là object với cqCount =
 * advice.length (nguyên >= 0) hoặc null. Trước: objectRows lọc
 * lặng dòng rác (tổng giả/rỗng giả) + safeCount(cqCount) biến số
 * hỏng/thiếu thành 0 giả.
 */
const CENSUS = {
  zyh: '01000',
  xm: 'A Binh',
  xb: '1',
  zybz: '3',
  brxzmc: 'Tu chi tra',
  nl: '25',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  bqmc: 'Khu 1 Khoa Noi',
  zyts: 8,
};
const ROW_CQ4 = toRoundingRow(CENSUS, 4);
const ROW_CQ0 = toRoundingRow({ ...CENSUS, zyh: '01001' }, 0);
const ROW_CQ_NULL = toRoundingRow({ ...CENSUS, zyh: '01002' }, null);
const ok = (data: unknown) => ({ ok: true, data });

describe('dot-2193 RoundingList roundingListState (partial-fix146)', () => {
  it('payload đúng spec giữ nguyên: cqCount 4/0/null, rỗng thật 40004', () => {
    expect(roundingListState(ok([ROW_CQ4, ROW_CQ0, ROW_CQ_NULL]))).toEqual([
      ROW_CQ4,
      ROW_CQ0,
      ROW_CQ_NULL,
    ]);
    expect(roundingListState({ ok: true, data: [], note: 'Không tìm thấy' })).toEqual([]);
    expect(roundingListState(ok([]))).toEqual([]);
  });

  it('ok sai kiểu/thiếu, data không phải mảng -> null', () => {
    for (const bad of [
      null,
      undefined,
      [],
      'ok',
      { ok: false, error: 'x', data: [ROW_CQ4] },
      { ok: 'true', data: [ROW_CQ4] },
      { ok: 1, data: [ROW_CQ4] },
      { data: [ROW_CQ4] },
      { ok: true },
      { ok: true, data: null },
      { ok: true, data: { rows: [ROW_CQ4] } },
      { ok: true, data: 'rows' },
    ]) {
      expect(roundingListState(bad)).toBeNull();
    }
  });

  it('dòng không phải object -> null, không lọc lặng thành rỗng/tổng giả', () => {
    for (const badRow of [null, undefined, 0, '01000', true, [ROW_CQ4]]) {
      expect(roundingListState(ok([badRow]))).toBeNull();
      expect(roundingListState(ok([ROW_CQ4, badRow]))).toBeNull();
    }
  });

  it('cqCount lệch spec -> null, không safeCount thành 0 giả', () => {
    const { cqCount: _drop, ...noCq } = ROW_CQ4;
    void _drop;
    for (const cqCount of [
      undefined,
      -1,
      1.5,
      NaN,
      Infinity,
      '4',
      '0',
      true,
      false,
      {},
      [],
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      expect(roundingListState(ok([{ ...ROW_CQ4, cqCount }]))).toBeNull();
    }
    expect(roundingListState(ok([noCq]))).toBeNull();
    // Một dòng hỏng giữa danh sách thật cũng fail-closed cả payload.
    expect(
      roundingListState(ok([ROW_CQ4, { ...ROW_CQ0, cqCount: -2 }])),
    ).toBeNull();
  });

  it('component dùng roundingListState, bỏ objectRows/safeCount', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/RoundingList.tsx'),
      'utf8',
    );
    expect(src).toContain('roundingListState(json)');
    expect(src).not.toContain('objectRows<');
    expect(src).not.toContain('safeCount(');
  });
});
