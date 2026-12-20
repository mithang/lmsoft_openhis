import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1818 (xếp chồng dot-1813): YyQueryView search/showDetail
 * chưa có seq (supplierSeq đã có, detailSeq HerpViews dot-1813)
 * — Chi tiết dòng A chậm rồi dòng B nhanh thì A về muộn ghi đè
 * panel B, lỗi A cũ hiện ma kèm xóa panel B, đổi mã YY/đóng
 * panel khi đang chờ thì response cũ hiện lại dưới mã mới/tự
 * mở lại, search cũ về sau detail mới ghi đè lưới, click dòng
 * thiếu param/guard lỗi khi pending cũ chưa về thì response cũ
 * ghi đè lên lỗi vừa báo. Nay querySeq dùng chung tăng đồng bộ
 * khi dispatch, guard fulfilled/rejected, finally chỉ lần mới
 * nhất tắt loading; đổi mã/đóng/guard/thiếu param vô hiệu
 * pending cũ. Không sửa mục 3 verify dot-1789 (refresh stale
 * chỉ probe), productCode dot-1310, DeliveryOfReturn, Shell,
 * HO71; param chi tiết row[param] exact không case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const yy = read('src/components/YyQueryView.tsx');
const views = read('src/components/HerpViews.tsx');

describe('dot-1818 Herp residual race tra cứu YY', () => {
  it('mô hình querySeq: stale search/detail/lỗi/đổi mã/đóng bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế querySeq khóa bằng assert wiring dưới.
    const make = () => {
      let seq = 0;
      let rows: string | null = null;
      let detail: string | null = null;
      let err = '';
      let loading = false;
      return {
        dispatch(kind: 'search' | 'detail', id: string, ok = true) {
          const my = ++seq;
          loading = true;
          err = '';
          if (kind === 'search') detail = null;
          return () => {
            if (my !== seq) return;
            if (ok) {
              if (kind === 'search') rows = id; else detail = id;
            } else {
              err = `lỗi ${id}`;
              if (kind === 'search') rows = null; else detail = null;
            }
            if (my === seq) loading = false;
          };
        },
        invalidate(nextErr = '') {
          seq += 1; loading = false; err = nextErr;
        },
        changeCode() {
          seq += 1; loading = false; rows = null; detail = null; err = '';
        },
        close() { seq += 1; loading = false; detail = null; },
        state: () => ({ rows, detail, err, loading }),
      };
    };
    // Detail A chậm, B xong trước: A về muộn không ghi đè B.
    const s1 = make();
    const a1 = s1.dispatch('detail', 'A'); const b1 = s1.dispatch('detail', 'B');
    b1(); a1();
    expect(s1.state()).toEqual({ rows: null, detail: 'B', err: '', loading: false });
    // Lỗi detail A cũ về sau khi B mở: không hiện ma, không xóa B.
    const s2 = make();
    const a2 = s2.dispatch('detail', 'A', false); const b2 = s2.dispatch('detail', 'B');
    b2(); a2();
    expect(s2.state().detail).toBe('B');
    expect(s2.state().err).toBe('');
    // Đổi mã khi search đang chờ: response cũ không hiện dưới mã mới.
    const s3 = make();
    const a3 = s3.dispatch('search', 'cũ');
    s3.changeCode(); a3();
    expect(s3.state()).toEqual({ rows: null, detail: null, err: '', loading: false });
    // Đóng panel khi detail đang chờ: không tự mở lại.
    const s4 = make();
    const a4 = s4.dispatch('detail', 'A');
    s4.close(); a4();
    expect(s4.state().detail).toBeNull();
    expect(s4.state().loading).toBe(false);
    // Search cũ về sau detail mới: không ghi đè lưới/tắt loading sớm.
    const s5 = make();
    const a5 = s5.dispatch('search', 'S1'); const b5 = s5.dispatch('detail', 'D');
    b5(); a5();
    expect(s5.state()).toEqual({ rows: null, detail: 'D', err: '', loading: false });
    // Thiếu param/guard lỗi là ý định mới nhất: pending cũ bị bỏ,
    // lỗi vừa báo giữ nguyên.
    const s6 = make();
    const a6 = s6.dispatch('detail', 'A');
    s6.invalidate('thiếu P'); a6();
    expect(s6.state()).toEqual({ rows: null, detail: null, err: 'thiếu P', loading: false });
    // Không lần nào chen vào: search/detail/lỗi mới nhất như cũ.
    const s7 = make();
    s7.dispatch('search', 'S')();
    expect(s7.state().rows).toBe('S');
    const s8 = make();
    s8.dispatch('detail', 'A', false)();
    expect(s8.state().err).toBe('lỗi A');
    expect(s8.state().loading).toBe(false);
  });

  it('wiring querySeq dispatch đồng bộ + guard 4 nhánh + vô hiệu pending', () => {
    expect(yy.match(/const querySeq = useRef\(0\);/g)).toHaveLength(1);
    expect(yy.match(/const seq = \+\+querySeq\.current;/g)).toHaveLength(2);
    expect(yy.match(/if \(seq !== querySeq\.current\) return;/g)).toHaveLength(4);
    expect(yy.match(/if \(seq === querySeq\.current\) setLoading\(false\);/g)).toHaveLength(2);
    // Search: dispatch sau guard/confirm, trước await; guard trước setRows/lỗi cũ.
    const search = yy.indexOf('async function search() {');
    const searchDispatch = yy.indexOf('const seq = ++querySeq.current;', search);
    const searchAwait = yy.indexOf('const data = await fetchYy(code, values);', search);
    expect(search).toBeGreaterThan(-1);
    expect(searchDispatch).toBeGreaterThan(search);
    expect(searchDispatch).toBeLessThan(searchAwait);
    expect(yy).toContain(
      'if (seq !== querySeq.current) return;\n      setRows(data);',
    );
    expect(yy).toContain(
      "if (seq !== querySeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));",
    );
    // Detail: dispatch trước await; guard trước setDetail/lỗi cũ;
    // param exact row[param] giữ nguyên, không case-fold.
    const detail = yy.indexOf('async function showDetail(row: Row) {');
    const detailDispatch = yy.indexOf('const seq = ++querySeq.current;', detail);
    const detailAwait = yy.indexOf(
      'const data = await fetchYy(detailCode, { [param]: value });', detail,
    );
    expect(detailDispatch).toBeGreaterThan(detail);
    expect(detailDispatch).toBeLessThan(detailAwait);
    expect(yy).toContain('const value = String(row[param] ?? \'\').trim();');
    expect(yy).toContain(
      'if (seq !== querySeq.current) return;\n      setDetail({ code: detailCode, rows: data });',
    );
    expect(yy).toContain(
      "if (seq !== querySeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tải được chi tiết'));",
    );
    // Vô hiệu pending: đổi mã, guard lỗi, thiếu param, đóng panel.
    expect(yy).toContain(
      'function changeCode(next: string) {\n    querySeq.current += 1;\n    setLoading(false);',
    );
    expect(yy).toContain(
      'if (guard) { querySeq.current += 1; setLoading(false); setError(guard); return; }',
    );
    expect(yy).toContain(
      'querySeq.current += 1;\n      setLoading(false);\n      setError(`Dòng đã chọn không có ${param} để lấy chi tiết YY${detailCode}`);',
    );
    expect(yy.match(
      /querySeq\.current \+= 1; setLoading\(false\); setDetail\(null\);/g,
    )).toHaveLength(1);
    // Supplier seq cũ nguyên; mục 3 verify dot-1789 không sửa.
    expect(yy.match(/supplierSeq\.current/g)?.length).toBeGreaterThan(0);
    expect(views).toContain('await load(1, nextSearch);');
  });

  it('pin cũ dot-1431/1813 + dot1311 + exact13 dot1686 nguyên', () => {
    expect(views.match(/herpOptionsSeqIsCurrent\(/g)).toHaveLength(3);
    expect(views.match(/const seqs: number\[\] = \[\];/g)).toHaveLength(2);
    expect(views.match(/seqs\[idx\] = seq;/g)).toHaveLength(2);
    expect(views.match(
      /Không tải được danh sách \$\{failedLabels\.join\(', '\)\} từ hệ thống gốc, vui lòng thử lại sau/g,
    )).toHaveLength(3);
    expect(views.match(/herpClearOptionsError\(prev, succeededLabels\)/g)).toHaveLength(3);
    expect(views.match(/const initialSeqs: number\[\] = \[\];/g)).toHaveLength(1);
    expect(views).toContain(
      'const failedLabels = herpCurrentOptionsLabels(failedLabelEntries, optionsSeq.current);',
    );
    // detailSeq dot-1813 không revert.
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/if \(seq !== detailSeq\.current\) return;/g)).toHaveLength(2);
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
