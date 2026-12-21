import { describe, expect, it } from 'vitest';
import { catalogListState } from '@/components/CommonCatalog';

// dot-2162 (partial-fix116, verify156): CommonCatalog.catalogListState
// payload lạ bị nuốt thành rỗng/tổng giả. Spec BFF GET /api/danh-muc:
// ok:true luôn kèm data mảng object + total nguyên >= data.length +
// count = data.length (paginateRows); upstreamTotal (khoa) >= total,
// treeTotal (loại bệnh án) nguyên >= 0; lỗi là {ok:false, error}.
describe('dot-2162 emr catalog fail-closed (partial-fix116)', () => {
  const ERR = 'Không tải được danh mục';

  it('[] thật + total 0 giữ nguyên rỗng, không lỗi', () => {
    const st = catalogListState({ ok: true, data: [], total: 0, count: 0 });
    expect(st).toMatchObject({ rows: [], total: 0, error: null });
  });

  it('trang vượt cuối: data [] nhưng total > 0 vẫn hợp lệ', () => {
    const st = catalogListState({ ok: true, data: [], total: 42, count: 0 });
    expect(st).toMatchObject({ rows: [], total: 42, error: null });
  });

  it('payload đúng spec giữ nguyên rows/total/số phụ', () => {
    const st = catalogListState({
      ok: true, data: [{ code: 'K01' }, { code: 'K02' }],
      total: 30, count: 2, upstreamTotal: 55,
    });
    expect(st.rows).toHaveLength(2);
    expect(st.total).toBe(30);
    expect(st.upstreamTotal).toBe(55);
    expect(st.error).toBeNull();
    const tree = catalogListState({
      ok: true, data: [{ Bllx: 'A' }], total: 1, count: 1, treeTotal: 9,
    });
    expect(tree.treeTotal).toBe(9);
    expect(tree.error).toBeNull();
  });

  it('ok:true mà data thiếu/không phải mảng → lỗi, không rỗng giả', () => {
    for (const bad of [undefined, null, {}, 'x', 5, { rows: [] }]) {
      const st = catalogListState({ ok: true, data: bad, total: 0 });
      expect(st.error).toBe(ERR);
      expect(st.rows).toEqual([]);
    }
    expect(catalogListState({ ok: true, total: 0 }).error).toBe(ERR);
  });

  it('dòng không phải object → lỗi, không lọc lặng lẽ thành thiếu/rỗng giả', () => {
    for (const data of [[null], [5], ['x'], [[{ id: 1 }]], [{ id: 1 }, null]]) {
      const st = catalogListState({ ok: true, data, total: data.length });
      expect(st.error).toBe(ERR);
      expect(st.rows).toEqual([]);
    }
  });

  it('total thiếu/hỏng/nhỏ hơn số dòng trang → lỗi, không tổng giả', () => {
    expect(catalogListState({ ok: true, data: [] }).error).toBe(ERR);
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 1e21, 2.5, -1, '9', null, {}]) {
      expect(catalogListState({ ok: true, data: [{ id: 1 }], total: bad }).error).toBe(ERR);
    }
    // paginateRows: total là cả danh sách đã lọc, không bao giờ < trang.
    expect(
      catalogListState({ ok: true, data: [{ id: 1 }, { id: 2 }], total: 1 }).error,
    ).toBe(ERR);
  });

  it('count có mặt mà lệch data.length → lỗi', () => {
    for (const bad of [0, 2, '1', 1.5, null]) {
      expect(
        catalogListState({ ok: true, data: [{ id: 1 }], total: 1, count: bad }).error,
      ).toBe(ERR);
    }
  });

  it('số phụ có mặt mà hỏng/mâu thuẫn → lỗi, không bỏ lặng lẽ', () => {
    expect(
      catalogListState({ ok: true, data: [], total: 0, upstreamTotal: 1e21 }).error,
    ).toBe(ERR);
    // upstreamTotal là trước lọc org/keyword nên không nhỏ hơn total.
    expect(
      catalogListState({ ok: true, data: [{ id: 1 }], total: 5, upstreamTotal: 3 }).error,
    ).toBe(ERR);
    expect(
      catalogListState({ ok: true, data: [], total: 0, treeTotal: {} }).error,
    ).toBe(ERR);
  });

  it('ok:true kèm error thật/mâu thuẫn → hiện lỗi đó', () => {
    expect(
      catalogListState({ ok: true, data: [], total: 0, error: ' Lỗi thật ' }).error,
    ).toBe('Lỗi thật');
    expect(
      catalogListState({ ok: true, data: [], total: 0, error: {} }).error,
    ).toBe(ERR);
  });

  it('envelope lỗi giữ nguyên: ok:false hiện error, payload không phải object → fallback', () => {
    expect(catalogListState({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }).error)
      .toBe('Phiên đăng nhập không hợp lệ');
    for (const bad of [null, undefined, [], 'x', 5]) {
      expect(catalogListState(bad).error).toBe(ERR);
    }
  });
});
