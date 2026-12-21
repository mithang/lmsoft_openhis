import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lisPacsPageState } from '@/lib/lis-pacs-page';
import { paginateRows } from '@/lib/manage-api';

/**
 * dot-2187 partial-fix140 (verify180) — DictionaryLookup +
 * LisPacsBrowser web-cis fail-closed theo spec BFF thật của chính
 * portal này: cả 11 route GET /api/lis-pacs/* trả
 * `{ok:true, ...paginateRows(filtered, page, pageSize)}`;
 * paginateRows total=rows.length, data=slice trang KHÔNG kẹp,
 * count=data.length; dòng là object (typedRows EntitySchema +
 * stripCisSensitive). Trước: objectRows lọc lặng dòng rác +
 * safeCount(total/count, rows.length) lùi/nâng số hỏng.
 */
const ROWS = Array.from({ length: 43 }, (_, i) => ({
  code: String(i + 1),
  name: `Dòng ${i + 1}`,
}));
const okPayload = (page: number, pageSize = 15, rows = ROWS) => ({
  ok: true,
  ...paginateRows(rows, page, pageSize),
});
const mutate = (page: number, patch: Record<string, unknown>) => ({
  ...okPayload(page),
  ...patch,
});

describe('dot-2187 DictionaryLookup/LisPacsBrowser lisPacsPageState (partial-fix140)', () => {
  it('payload đúng spec paginateRows giữ nguyên: trang đầu/giữa/cuối lẻ', () => {
    expect(lisPacsPageState(okPayload(1), 1, 15)).toMatchObject({
      total: 43,
      count: 15,
    });
    expect(lisPacsPageState(okPayload(1), 1, 15)?.data).toHaveLength(15);
    expect(lisPacsPageState(okPayload(3), 3, 15)?.data).toHaveLength(13);
    expect(lisPacsPageState(okPayload(3), 3, 15)?.data[0]).toEqual(ROWS[30]);
    // pageSize khác (DictionaryLookup prop, trần BFF 100) vẫn đúng.
    expect(lisPacsPageState(okPayload(5, 10), 5, 10)?.data).toHaveLength(3);
    expect(lisPacsPageState(okPayload(1, 100), 1, 100)?.data).toHaveLength(43);
  });

  it('rỗng thật và trang vượt cuối (không kẹp) vẫn hợp lệ', () => {
    expect(lisPacsPageState(okPayload(1, 15, []), 1, 15)).toEqual({
      data: [],
      total: 0,
      count: 0,
    });
    // Trang vượt cuối: data=[]/count=0 nhưng total>0 giữ nguyên
    // (component kẹp về trang cuối rồi tải lại, không báo lỗi).
    expect(lisPacsPageState(okPayload(99), 99, 15)).toEqual({
      data: [],
      total: 43,
      count: 0,
    });
    expect(lisPacsPageState(okPayload(7, 15, []), 7, 15)).toMatchObject({
      total: 0,
      count: 0,
    });
    // Ngay sau trang cuối lẻ cũng rỗng hợp lệ.
    expect(lisPacsPageState(okPayload(4), 4, 15)).toMatchObject({
      total: 43,
      count: 0,
    });
  });

  it('dòng rác không còn lọc lặng -> null', () => {
    for (const bad of [null, 5, 'x', [{ code: '1' }], undefined, true]) {
      const data = [...ROWS.slice(0, 14), bad];
      expect(lisPacsPageState(mutate(1, { data }), 1, 15)).toBeNull();
    }
    // data không phải mảng / ok sai / json không phải object.
    expect(lisPacsPageState(mutate(1, { data: {} }), 1, 15)).toBeNull();
    expect(lisPacsPageState({ ...okPayload(1), ok: false }, 1, 15)).toBeNull();
    expect(lisPacsPageState(null, 1, 15)).toBeNull();
    expect(lisPacsPageState('ok', 1, 15)).toBeNull();
    expect(lisPacsPageState([], 1, 15)).toBeNull();
  });

  it('total/count hỏng -> null, không lùi/nâng/trunc', () => {
    for (const bad of [
      Number.POSITIVE_INFINITY,
      Number.NaN,
      -1,
      43.5,
      '43',
      1e21,
      null,
      undefined,
      true,
    ]) {
      expect(lisPacsPageState(mutate(1, { total: bad }), 1, 15)).toBeNull();
      expect(lisPacsPageState(mutate(1, { count: bad }), 1, 15)).toBeNull();
    }
    // total nhỏ hơn số dòng (trước safeCount nâng thành 15) -> null.
    expect(lisPacsPageState(mutate(1, { total: 5 }), 1, 15)).toBeNull();
    // count lệch data.length hai chiều -> null.
    expect(lisPacsPageState(mutate(1, { count: 14 }), 1, 15)).toBeNull();
    expect(lisPacsPageState(mutate(1, { count: 16 }), 1, 15)).toBeNull();
    expect(lisPacsPageState(mutate(3, { count: 15 }), 3, 15)).toBeNull();
  });

  it('data.length lệch slice -> null (thiếu/thừa dòng, rỗng giả)', () => {
    expect(
      lisPacsPageState(mutate(1, { data: ROWS.slice(0, 14), count: 14 }), 1, 15),
    ).toBeNull();
    expect(
      lisPacsPageState(mutate(1, { data: ROWS.slice(0, 16), count: 16 }), 1, 15),
    ).toBeNull();
    // total>0 trang đầu mà data=[] từng hiện "không tìm thấy" giả.
    expect(lisPacsPageState(mutate(1, { data: [], count: 0 }), 1, 15)).toBeNull();
    // Trang cuối lẻ phải đúng 13 dòng.
    expect(
      lisPacsPageState(mutate(3, { data: ROWS.slice(30, 42), count: 12 }), 3, 15),
    ).toBeNull();
    // Trang vượt cuối mà còn dòng (BFF không kẹp) -> null.
    expect(
      lisPacsPageState(mutate(99, { data: ROWS.slice(0, 3), count: 3 }), 99, 15),
    ).toBeNull();
    // total=0 mà còn dòng.
    expect(
      lisPacsPageState(
        { ok: true, data: [ROWS[0]], total: 0, count: 1 },
        1,
        15,
      ),
    ).toBeNull();
    // Payload của trang khác đem cho trang đang yêu cầu -> null.
    expect(lisPacsPageState(okPayload(3), 1, 15)).toBeNull();
    expect(lisPacsPageState(okPayload(1), 3, 15)).toBeNull();
  });

  it('tham số yêu cầu ngoài spec BFF -> null', () => {
    expect(lisPacsPageState(okPayload(1), 0, 15)).toBeNull();
    expect(lisPacsPageState(okPayload(1), 1.5, 15)).toBeNull();
    expect(lisPacsPageState(okPayload(1), Number.NaN, 15)).toBeNull();
    expect(lisPacsPageState(okPayload(1), 1, 0)).toBeNull();
    expect(lisPacsPageState(okPayload(1), 1, 101)).toBeNull();
    expect(lisPacsPageState(okPayload(1), 1, 15.5)).toBeNull();
  });

  it('hai component dùng lisPacsPageState, bỏ objectRows/safeCount', () => {
    const dict = readFileSync(
      join(process.cwd(), 'src/components/DictionaryLookup.tsx'),
      'utf8',
    );
    const lis = readFileSync(
      join(process.cwd(), 'src/components/LisPacsBrowser.tsx'),
      'utf8',
    );
    expect(dict).toContain('lisPacsPageState(json, p, requestPageSize)');
    expect(lis).toContain('lisPacsPageState(json, p, PAGE_SIZE)');
    for (const src of [dict, lis]) {
      expect(src).not.toContain('objectRows<');
      expect(src).not.toContain('safeCount(');
    }
  });
});
