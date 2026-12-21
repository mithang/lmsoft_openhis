import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1831 (xếp chồng dot-1824): HerpSystemViews load cấu hình +
 * PagedGrid (nhật ký/vai trò) chưa seq (residual dot-1824) — tìm
 * A chậm rồi tìm B nhanh/chuyển trang chồng nhau thì lần cũ về
 * muộn ghi đè lưới lần mới, lỗi cũ hiện ma kèm xóa lưới mới,
 * guard mã cấu hình trống/bắt đầu lưu khi load cũ đang chờ thì
 * response cũ ghi đè lỗi guard/kết quả lưu. Nay configSeq/
 * pagedSeq tăng đồng bộ khi dispatch, guard fulfilled/rejected;
 * guard mã trống + bắt đầu lưu vô hiệu pending cũ (tải lại sau
 * lưu thành công là dispatch mới nên vẫn áp). Không sửa mục 3
 * verify dot-1789, DeliveryOfReturn, productCode dot-1310,
 * Shell, HO71, payload/id case-fold; không revert loadSeq
 * dot-1824/detailSeq dot-1813/querySeq dot-1818.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1831 Herp residual race HerpSystemViews', () => {
  it('mô hình seq: stale lưới/lỗi/guard/lưu bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế configSeq/pagedSeq khóa wiring dưới.
    const make = () => {
      let seq = 0;
      let rows: string | string[] | null = null;
      let err = '';
      return {
        dispatch(id: string, ok = true) {
          const my = ++seq;
          err = '';
          return () => {
            if (my !== seq) return;
            if (ok) rows = id;
            else { err = `lỗi ${id}`; rows = []; }
          };
        },
        invalidate(msg?: string) {
          seq += 1;
          if (msg !== undefined) err = msg;
        },
        state: () => ({ rows, err }),
      };
    };
    // Tìm cấu hình A chậm, B xong trước: A không ghi đè B.
    const s1 = make();
    const a1 = s1.dispatch('A'); const b1 = s1.dispatch('B');
    b1(); a1();
    expect(s1.state()).toEqual({ rows: 'B', err: '' });
    // Lỗi A cũ về sau khi B có lưới: không hiện ma, không xóa B.
    const s2 = make();
    const a2 = s2.dispatch('A', false); const b2 = s2.dispatch('B');
    b2(); a2();
    expect(s2.state()).toEqual({ rows: 'B', err: '' });
    // PagedGrid chuyển trang chồng nhau: trang cũ không đè mới.
    const s3 = make();
    const a3 = s3.dispatch('trang2'); const b3 = s3.dispatch('trang3');
    b3(); a3();
    expect(s3.state().rows).toBe('trang3');
    // Guard mã trống là ý định mới nhất: lỗi guard giữ nguyên.
    const s4 = make();
    const a4 = s4.dispatch('A', false);
    s4.invalidate('Vui lòng nhập Mã cấu hình'); a4();
    expect(s4.state()).toEqual({
      rows: null, err: 'Vui lòng nhập Mã cấu hình',
    });
    // Bắt đầu lưu vô hiệu load cũ; tải lại sau lưu vẫn áp.
    const s5 = make();
    const a5 = s5.dispatch('A', false);
    s5.invalidate();
    const c5 = s5.dispatch('sau lưu');
    c5(); a5();
    expect(s5.state()).toEqual({ rows: 'sau lưu', err: '' });
    // Không lần nào chen vào: thành công/lỗi mới nhất như cũ.
    const s6 = make();
    s6.dispatch('S')();
    expect(s6.state()).toEqual({ rows: 'S', err: '' });
    const s7 = make();
    s7.dispatch('A', false)();
    expect(s7.state()).toEqual({ rows: [], err: 'lỗi A' });
  });

  it('wiring configSeq/pagedSeq dispatch đồng bộ + guard 2 nhánh mỗi load', () => {
    expect(sys).toContain(
      "import { useCallback, useEffect, useRef, useState } from 'react';",
    );
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const seq = \+\+configSeq\.current;/g)).toHaveLength(1);
    expect(sys.match(/const seq = \+\+pagedSeq\.current;/g)).toHaveLength(1);
    expect(sys.match(/if \(seq !== configSeq\.current\) return;/g)).toHaveLength(2);
    expect(sys.match(/if \(seq !== pagedSeq\.current\) return;/g)).toHaveLength(2);
    expect(sys.match(/configSeq\.current \+= 1;/g)).toHaveLength(2);
    // Dispatch đồng bộ đầu load, trước await fetchJson.
    const cfgLoad = sys.indexOf('const load = useCallback(async (kw: string) => {');
    const cfgDispatch = sys.indexOf('const seq = ++configSeq.current;', cfgLoad);
    const cfgAwait = sys.indexOf('const data = await fetchJson(', cfgLoad);
    expect(cfgLoad).toBeGreaterThan(-1);
    expect(cfgDispatch).toBeGreaterThan(cfgLoad);
    expect(cfgDispatch).toBeLessThan(cfgAwait);
    const pgLoad = sys.indexOf('async (kw: string, page: number) => {');
    const pgDispatch = sys.indexOf('const seq = ++pagedSeq.current;', pgLoad);
    const pgAwait = sys.indexOf('const d = (await fetchJson(', pgLoad);
    expect(pgLoad).toBeGreaterThan(-1);
    expect(pgDispatch).toBeGreaterThan(pgLoad);
    expect(pgDispatch).toBeLessThan(pgAwait);
    // Guard trước setRows/setData và trước câu lỗi gốc nguyên văn.
    // dot-2155: guard seq vẫn trước parse fail-closed + setRows
    // (trước là setRows(Array.isArray(data) ? ... : []) nuốt rỗng giả).
    expect(sys).toContain(
      'if (seq !== configSeq.current) return;\n      const configRows = herpConfigRows(data);',
    );
    expect(sys).toContain(
      "if (seq !== configSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống'));",
    );
    // dot-2155: needle cũ guard+setData({ đã stale từ base (catch
    // setError đứng giữa, success setData(pagedGridState(...)));
    // guard seq vẫn trước parse fail-closed/setData(st) và trước
    // setError + setData({ rỗng ở catch.
    expect(sys).toContain(
      'if (seq !== pagedSeq.current) return;\n        const st = pagedGridState(d, page);',
    );
    expect(sys).toContain(
      "setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));\n        setData({ rows: [], total: 1, page: 1, records: 0 });",
    );
    expect(sys).toContain(
      "if (seq !== pagedSeq.current) return;\n        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));",
    );
    // Guard mã trống + bắt đầu lưu vô hiệu pending, câu gốc nguyên.
    expect(sys).toContain(
      "if (!code.trim()) { configSeq.current += 1; setError('Vui lòng nhập Mã cấu hình'); return; }",
    );
    expect(sys).toContain(
      "configSeq.current += 1;\n            setBusy(true);",
    );
    // Caller nguyên: tìm/tải lại sau lưu/chuyển trang.
    // Truy vấn submit có ';', retry config là onRetry không ';'.
    expect(sys.match(/void load\(keyword\);/g)).toHaveLength(1);
    expect(sys).toContain('onRetry={() => void load(keyword)}');
    expect(sys).toContain('void load(keyword, 1);');
    // dot-1916: chuyển trang dùng appliedKeyword (từ khóa đã
    // Truy vấn), không dùng chữ đang sửa chưa Truy vấn.
    expect(sys).toContain('void load(appliedKeyword, data.page - 1)');
    expect(sys).toContain('void load(appliedKeyword, data.page + 1)');
    expect(sys).not.toContain('void load(keyword, data.page');
    expect(sys).toContain('void load(\'\');');
    expect(sys).toContain('void load(\'\', 1);');
  });

  it('pin dot-1824/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
    expect(views.match(/const loadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/if \(seq !== loadSeq\.current\) return;/g)).toHaveLength(2);
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    expect(views).toContain('await load(1, nextSearch);');
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/if \(seq !== detailSeq\.current\) return;/g)).toHaveLength(2);
    expect(yy.match(/const querySeq = useRef\(0\);/g)).toHaveLength(1);
    expect(yy.match(/if \(seq !== querySeq\.current\) return;/g)).toHaveLength(4);
    expect(views).toContain("crkmxId: 'ID chi tiết', fph: 'Số hóa đơn'");
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});
