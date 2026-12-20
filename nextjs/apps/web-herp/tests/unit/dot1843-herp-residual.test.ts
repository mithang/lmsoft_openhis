import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-2031: StockSearch chết 0 importer (trang tồn kho thật
 * /kho/ton-kho + BFF /api/herp/stock WarehouseStorage giữ nguyên)
 * đã gỡ cùng wiring stockSeq dưới; mô hình seq + fix-forward
 * verify-1838 + pin còn lại giữ nguyên.
 * dot-1843 (xếp chồng dot-1838): StockSearch submit chưa seq
 * (residual dot-1838) — tra A chậm rồi tra B nhanh (submit lại/
 * Enter) thì A về muộn ghi đè kết quả B, lỗi A cũ hiện ma, finally
 * A tắt loading của B; sửa điều kiện lọc khi đang chờ thì kết quả
 * bộ lọc cũ hiện dưới bộ lọc mới. Nay stockSeq tăng đồng bộ khi
 * dispatch, guard fulfilled/rejected, finally chỉ lần mới nhất tắt
 * loading; updateFilter khi đang loading vô hiệu pending + tắt
 * loading ngay (không kẹt, sửa sau khi có kết quả giữ nguyên hành
 * vi cũ). Fix-forward verify-1838 (PASS, tip 6e6e55752): submit()
 * ChungTuForm vô hiệu pending search + đóng dropdown ở nhánh lỗi
 * validate và sau confirm/trước bffPost (hủy confirm giữ pending);
 * pin productSeq += 1 từ 3 lên 5 (kể cả test dot1838). Không sửa
 * ChungTuForm loadOptions/generateNumber,
 * DeliveryOfReturn write, productCode dot-1310, Shell/HO71,
 * payload/id case-fold; không revert productSeq dot-1838,
 * configSeq/pagedSeq dot-1831, loadSeq dot-1824, detailSeq
 * dot-1813, querySeq dot-1818.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1843 Herp residual race seq (StockSearch chết đã gỡ dot-2031)', () => {
  it('mô hình seq: stale kết quả/lỗi/loading bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế seq khóa wiring còn lại dưới.
    const make = () => {
      let seq = 0;
      let result: string | null = null;
      let loading = false;
      return {
        dispatch(id: string, ok = true) {
          const my = ++seq;
          loading = true;
          result = null;
          return () => {
            try {
              if (my !== seq) return;
              result = ok ? id : `lỗi ${id}`;
            } finally {
              if (my === seq) loading = false;
            }
          };
        },
        editWhileLoading() {
          if (loading) {
            seq += 1;
            loading = false;
          }
        },
        state: () => ({ result, loading }),
      };
    };
    // Tra A chậm, B xong trước: A không ghi đè kết quả B.
    const s1 = make();
    const a1 = s1.dispatch('A'); const b1 = s1.dispatch('B');
    b1(); a1();
    expect(s1.state()).toEqual({ result: 'B', loading: false });
    // Lỗi A cũ về khi B đang chờ: không hiện ma, không tắt loading B.
    const s2 = make();
    const a2 = s2.dispatch('A', false); const b2 = s2.dispatch('B');
    a2();
    expect(s2.state()).toEqual({ result: null, loading: true });
    b2();
    expect(s2.state()).toEqual({ result: 'B', loading: false });
    // Sửa lọc khi đang chờ: pending cũ bị bỏ, không kẹt loading.
    const s3 = make();
    const a3 = s3.dispatch('A');
    s3.editWhileLoading(); a3();
    expect(s3.state()).toEqual({ result: null, loading: false });
    // Tra lại sau sửa lọc là dispatch mới, vẫn áp như cũ.
    const s4 = make();
    const a4 = s4.dispatch('A');
    s4.editWhileLoading();
    const b4 = s4.dispatch('B');
    b4(); a4();
    expect(s4.state()).toEqual({ result: 'B', loading: false });
    // Không lần nào chen vào: thành công/lỗi mới nhất như cũ.
    const s5 = make();
    s5.dispatch('A')();
    expect(s5.state()).toEqual({ result: 'A', loading: false });
    const s6 = make();
    s6.dispatch('A', false)();
    expect(s6.state()).toEqual({ result: 'lỗi A', loading: false });
  });

  it('fix-forward verify-1838: submit vô hiệu pending search', () => {
    // Fix-forward verify-1838: submit() vô hiệu pending search +
    // đóng dropdown ở lỗi validate và sau confirm/trước bffPost.
    expect(form).toContain(
      "productSeq.current += 1;\n      setProductHits(null);\n      setError(errors.join('; '));",
    );
    const confirmIdx = form.indexOf('if (!window.confirm(');
    const invalIdx = form.indexOf('productSeq.current += 1;', confirmIdx);
    const postIdx = form.indexOf('await bffPost(action,', confirmIdx);
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(invalIdx).toBeGreaterThan(confirmIdx);
    expect(invalIdx).toBeLessThan(postIdx);
    expect(form.slice(invalIdx, postIdx)).toContain('setProductHits(null);');
  });

  it('pin dot-1838/1831/1824/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
    expect(form.match(/const productSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== productSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5);
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).toContain('productId: str(r.Id ?? r.productId ?? r.id),');
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/if \(seq !== configSeq\.current\) return;/g)).toHaveLength(2);
    expect(sys.match(/if \(seq !== pagedSeq\.current\) return;/g)).toHaveLength(2);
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
