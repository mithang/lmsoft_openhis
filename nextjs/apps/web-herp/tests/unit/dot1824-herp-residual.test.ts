import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1824 (xếp chồng dot-1818): lưới HerpGridView.load() chưa
 * có seq riêng (detailSeq dot-1813, querySeq YY dot-1818, options
 * seq dot-1789/1798/1809 đã có) — tìm/chuyển trang/tải lại sau
 * ghi chồng nhau thì lần cũ về muộn ghi đè lưới của lần mới,
 * lỗi cũ hiện ma kèm xóa lưới mới, finally cũ tắt loading của
 * lần mới, guard tìm kiếm lỗi khi load cũ đang chờ thì response
 * cũ ghi đè lên lỗi vừa báo. Nay loadSeq tăng đồng bộ khi
 * dispatch, guard fulfilled/rejected, finally chỉ lần mới nhất
 * tắt loading; 3 guard submitSearch vô hiệu pending cũ. Không
 * sửa mục 3 verify dot-1789 (refresh stale load(1, nextSearch)
 * search cũ — chỉ probe; loadSeq không đổi tham số caller
 * truyền), productCode dot-1310, DeliveryOfReturn, Shell, HO71,
 * payload/id case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1824 Herp residual race tải lưới HerpGridView', () => {
  it('mô hình loadSeq: stale lưới/lỗi/finally/guard bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế loadSeq khóa bằng assert wiring dưới.
    const make = () => {
      let seq = 0;
      let rows: string | string[] | null = null;
      let total = 0;
      let err = '';
      let loading = false;
      return {
        dispatch(id: string, ok = true) {
          const my = ++seq;
          loading = true;
          err = '';
          return () => {
            if (my !== seq) return;
            if (ok) {
              rows = id; total = 1;
            } else {
              err = `lỗi ${id}`; rows = []; total = 0;
            }
            if (my === seq) loading = false;
          };
        },
        guard(msg: string) {
          seq += 1; loading = false; err = msg;
        },
        state: () => ({ rows, total, err, loading }),
      };
    };
    // Tìm A chậm, tìm B xong trước: A về muộn không ghi đè B.
    const s1 = make();
    const a1 = s1.dispatch('A'); const b1 = s1.dispatch('B');
    b1(); a1();
    expect(s1.state()).toEqual({ rows: 'B', total: 1, err: '', loading: false });
    // Lỗi load A cũ về sau khi B có lưới: không hiện ma, không xóa B.
    const s2 = make();
    const a2 = s2.dispatch('A', false); const b2 = s2.dispatch('B');
    b2(); a2();
    expect(s2.state()).toEqual({ rows: 'B', total: 1, err: '', loading: false });
    // Chuyển trang chồng nhau: finally trang cũ không tắt
    // loading của trang mới đang chờ.
    const s3 = make();
    const a3 = s3.dispatch('trang1'); const b3 = s3.dispatch('trang2');
    a3();
    expect(s3.state().loading).toBe(true);
    expect(s3.state().rows).toBeNull();
    b3();
    expect(s3.state()).toEqual({ rows: 'trang2', total: 1, err: '', loading: false });
    // Guard tìm kiếm lỗi là ý định mới nhất: pending cũ bị bỏ,
    // lỗi guard giữ nguyên, loading tắt.
    const s4 = make();
    const a4 = s4.dispatch('A');
    s4.guard('Vui lòng chọn nhà cung cấp'); a4();
    expect(s4.state()).toEqual({
      rows: null, total: 0, err: 'Vui lòng chọn nhà cung cấp', loading: false,
    });
    // Tải lại sau ghi (await load) bị tìm mới chen vào: lần tải
    // lại cũ về muộn không ghi đè kết quả tìm mới.
    const s5 = make();
    const a5 = s5.dispatch('tải lại sau ghi'); const b5 = s5.dispatch('tìm mới');
    b5(); a5();
    expect(s5.state().rows).toBe('tìm mới');
    // Không lần nào chen vào: thành công/lỗi mới nhất như cũ.
    const s6 = make();
    s6.dispatch('S')();
    expect(s6.state()).toEqual({ rows: 'S', total: 1, err: '', loading: false });
    const s7 = make();
    s7.dispatch('A', false)();
    expect(s7.state()).toEqual({ rows: [], total: 0, err: 'lỗi A', loading: false });
  });

  it('wiring loadSeq dispatch đồng bộ + guard 2 nhánh + vô hiệu guard tìm', () => {
    expect(views.match(/const loadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/const seq = \+\+loadSeq\.current;/g)).toHaveLength(1);
    expect(views.match(/if \(seq !== loadSeq\.current\) return;/g)).toHaveLength(2);
    expect(views.match(/if \(seq === loadSeq\.current\) setLoading\(false\);/g)).toHaveLength(1);
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    // Dispatch đồng bộ đầu load, trước await; guard trước mọi
    // nhánh setRows/setTotal và trước lỗi tải lưới nguyên văn.
    const load = views.indexOf('const load = useCallback(');
    const dispatch = views.indexOf('const seq = ++loadSeq.current;', load);
    const awaitLoad = views.indexOf('const data = await bffGet(config.action, params);', load);
    expect(load).toBeGreaterThan(-1);
    expect(dispatch).toBeGreaterThan(load);
    expect(dispatch).toBeLessThan(awaitLoad);
    expect(views).toContain(
      'if (seq !== loadSeq.current) return;\n        if (Array.isArray(data)) {',
    );
    expect(views).toContain(
      "if (seq !== loadSeq.current) return;\n        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));",
    );
    expect(views).toContain(
      'if (seq === loadSeq.current) setLoading(false);\n      }\n    },\n    [config],',
    );
    // 3 guard submitSearch vô hiệu pending + tắt loading, câu
    // lỗi gốc nguyên văn.
    expect(views).toContain(
      "loadSeq.current += 1;\n      setLoading(false);\n      setNotice('');\n      setError('Vui lòng chọn nhà cung cấp');",
    );
    expect(views).toContain(
      "loadSeq.current += 1;\n        setLoading(false);\n        setNotice('');\n        setError(range30.message);",
    );
    expect(views).toContain(
      "loadSeq.current += 1;\n        setLoading(false);\n        setNotice('');\n        setError(guard.message);",
    );
    // Caller nguyên: chuyển trang, tìm, mục 3 refresh stale.
    // Chuyển trang dùng appliedSearch (đã Truy vấn), như appliedKeyword dot-1916.
    expect(views.match(/void load\(p, appliedSearch\);/g)).toHaveLength(2);
    expect(views).toContain('void load(1, search);');
    expect(views).toContain('await load(1, nextSearch);');
    expect(views).toContain('await load(page, search);');
  });

  it('pin cũ dot-1431/1798/1809/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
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
    // detailSeq dot-1813 + querySeq dot-1818 không revert.
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/if \(seq !== detailSeq\.current\) return;/g)).toHaveLength(2);
    expect(yy.match(/const querySeq = useRef\(0\);/g)).toHaveLength(1);
    expect(yy.match(/const seq = \+\+querySeq\.current;/g)).toHaveLength(2);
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
