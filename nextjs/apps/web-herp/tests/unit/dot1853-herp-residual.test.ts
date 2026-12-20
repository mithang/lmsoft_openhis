import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1853 (xếp chồng dot-1843 a9a79af6a; verify-1843 PASS,
 * không fix-forward, residual 2 đúng vòng này): ChungTuForm
 * loadOptions/generateNumber chưa seq
 * (residual verify-1838 mục 6.2, report dot-1843). Đổi mode nhanh
 * thì danh mục phương thức mode cũ về muộn ghi đè mode mới (chọn
 * nhầm crkfs khác mode), lỗi tải cũ hiện ma; bấm Sinh số hai lần
 * sát nhau/đổi mode/lưu khi đang chờ thì số phiếu mode cũ lọt vào
 * form mode mới, lỗi cũ hiện ma, finally cũ tắt busy lần mới.
 * Nay optionsSeq/numberSeq tăng đồng bộ khi dispatch, guard mọi
 * nhánh set state/lỗi, finally chỉ lần mới nhất tắt busy;
 * switchMode vô hiệu number pending + nút đổi mode disabled khi
 * busy (không đổi mode giữa lúc sinh số/lưu), submit sau confirm
 * vô hiệu number pending. Không sửa DeliveryOfReturn write,
 * productCode dot-1310, Shell/HO71, payload/id case-fold; không
 * revert productSeq dot-1838/1843, stockSeq dot-1843,
 * configSeq/pagedSeq dot-1831, loadSeq dot-1824, detailSeq
 * dot-1813, querySeq dot-1818.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const stock = read('src/components/StockSearch.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1853 Herp residual race loadOptions/generateNumber', () => {
  it('mô hình seq: stale danh mục/số/lỗi/busy bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế optionsSeq/numberSeq khóa wiring dưới.
    const makeOptions = () => {
      let seq = 0;
      let opts: string | null = null;
      let err: string | null = null;
      return {
        dispatch(id: string, ok = true) {
          const my = ++seq;
          return () => {
            if (my !== seq) return;
            if (ok) opts = id;
            else err = `lỗi ${id}`;
          };
        },
        state: () => ({ opts, err }),
      };
    };
    // Đổi in -> out, in chậm về muộn: không ghi đè danh mục out.
    const o1 = makeOptions();
    const oIn = o1.dispatch('in'); const oOut = o1.dispatch('out');
    oOut(); oIn();
    expect(o1.state()).toEqual({ opts: 'out', err: null });
    // Lỗi tải mode cũ về sau khi đổi mode: không hiện ma.
    const o2 = makeOptions();
    const o2a = o2.dispatch('in', false); const o2b = o2.dispatch('out');
    o2a(); o2b();
    expect(o2.state()).toEqual({ opts: 'out', err: null });
    // Không đổi mode chen vào: tải mới nhất như cũ.
    const o3 = makeOptions();
    o3.dispatch('in')();
    expect(o3.state()).toEqual({ opts: 'in', err: null });

    const makeNumber = () => {
      let seq = 0;
      let pdh = '';
      let busy = false;
      let err: string | null = null;
      return {
        dispatch(id: string, ok = true) {
          const my = ++seq;
          busy = true;
          return () => {
            try {
              if (my !== seq) return;
              if (ok) pdh = id;
              else err = `lỗi ${id}`;
            } finally {
              if (my === seq) busy = false;
            }
          };
        },
        invalidate() {
          seq += 1;
          busy = false;
        },
        state: () => ({ pdh, busy, err }),
      };
    };
    // Sinh hai lần sát nhau, lần đầu về muộn: giữ số lần sau.
    const n1 = makeNumber();
    const nA = n1.dispatch('RK001'); const nB = n1.dispatch('RK002');
    nB(); nA();
    expect(n1.state()).toEqual({ pdh: 'RK002', busy: false, err: null });
    // Lỗi lần cũ về khi lần mới đang chờ: không hiện ma, busy giữ.
    const n2 = makeNumber();
    const n2a = n2.dispatch('RK001', false); const n2b = n2.dispatch('CK001');
    n2a();
    expect(n2.state()).toEqual({ pdh: '', busy: true, err: null });
    n2b();
    expect(n2.state()).toEqual({ pdh: 'CK001', busy: false, err: null });
    // Đổi mode khi đang sinh: pending bị bỏ, không kẹt busy;
    // sinh lại ở mode mới vẫn áp.
    const n3 = makeNumber();
    const n3a = n3.dispatch('RK001');
    n3.invalidate(); n3a();
    expect(n3.state()).toEqual({ pdh: '', busy: false, err: null });
    n3.dispatch('CK001')();
    expect(n3.state()).toEqual({ pdh: 'CK001', busy: false, err: null });
    // Không chen vào: thành công/lỗi mới nhất như cũ.
    const n4 = makeNumber();
    n4.dispatch('RK001')();
    expect(n4.state()).toEqual({ pdh: 'RK001', busy: false, err: null });
    const n5 = makeNumber();
    n5.dispatch('RK001', false)();
    expect(n5.state()).toEqual({ pdh: '', busy: false, err: 'lỗi RK001' });
  });

  it('wiring optionsSeq/numberSeq dispatch đồng bộ + guard + vô hiệu', () => {
    expect(form.match(/const optionsSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/const seq = \+\+optionsSeq\.current;/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== optionsSeq\.current\) return;/g)).toHaveLength(3);
    expect(form.match(/const numberSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/const seq = \+\+numberSeq\.current;/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== numberSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    // Dispatch optionsSeq trước fetch StorageIOMode; guard trước
    // setCrkfsOptions, setSuppliers và lỗi tải danh mục nguyên văn.
    const loadFn = form.indexOf('const loadOptions = useCallback');
    const loadDispatch = form.indexOf('const seq = ++optionsSeq.current;', loadFn);
    const loadFetch = form.indexOf("await bffGet('StorageIOMode'", loadFn);
    expect(loadFn).toBeGreaterThan(-1);
    expect(loadDispatch).toBeGreaterThan(loadFn);
    expect(loadDispatch).toBeLessThan(loadFetch);
    expect(form).toContain(
      'if (seq !== optionsSeq.current) return;\n      setCrkfsOptions(modes);',
    );
    expect(form).toContain(
      'if (seq !== optionsSeq.current) return;\n        setSuppliers(supplierRows);',
    );
    expect(form).toContain(
      "if (seq !== optionsSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tải được danh mục phương thức/nhà cung cấp'));",
    );
    // crkbz exact theo mode nguyên, SupplierSelect chỉ mode in.
    expect(form).toContain("bffGet('StorageIOMode', { crkbz: m === 'in' ? '0' : '1' })");
    expect(form).toContain("await bffGet('SupplierSelect')");
    // Dispatch numberSeq đầu generateNumber trước fetch sinh số;
    // guard trước điền pdh (kể cả throw số rỗng) và lỗi nguyên văn;
    // finally chỉ lần mới nhất tắt busy.
    const numFn = form.indexOf('async function generateNumber()');
    const numDispatch = form.indexOf('const seq = ++numberSeq.current;', numFn);
    const numFetch = form.indexOf('await bffGet(CHUNG_TU_NUMBER_ACTION[mode])', numFn);
    expect(numFn).toBeGreaterThan(-1);
    expect(numDispatch).toBeGreaterThan(numFn);
    expect(numDispatch).toBeLessThan(numFetch);
    expect(form).toContain(
      'if (seq !== numberSeq.current) return;\n      const pdh = str(data?.pdh ?? data?.message);',
    );
    expect(form).toContain(
      "if (seq !== numberSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không sinh được số phiếu'));",
    );
    expect(form).toContain('if (seq === numberSeq.current) setBusy(false);');
    // switchMode vô hiệu number pending + thả busy, giữ nguyên
    // literal productSeq dot-1838; nút đổi mode disabled khi busy.
    expect(form).toContain(
      'productSeq.current += 1;\n    setProductHits(null);\n    setMode(m);',
    );
    const switchFn = form.indexOf('function switchMode(m: ChungTuMode)');
    const switchInval = form.indexOf('numberSeq.current += 1;', switchFn);
    const switchReset = form.indexOf("setHeader({ pdh: '', deliveryNo: '', crkfs: '', partnerId: '' });", switchFn);
    expect(switchInval).toBeGreaterThan(switchFn);
    expect(switchInval).toBeLessThan(switchReset);
    expect(form.slice(switchInval, switchReset)).toContain('setBusy(false);');
    expect(form.match(/disabled=\{busy\} onClick=\{\(\) => switchMode\(/g)).toHaveLength(2);
    // submit sau confirm/trước bffPost vô hiệu number pending
    // cùng điểm productSeq dot-1843.
    const confirmIdx = form.indexOf('if (!window.confirm(');
    const submitInval = form.indexOf('numberSeq.current += 1;', confirmIdx);
    const postIdx = form.indexOf('await bffPost(action,', confirmIdx);
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(submitInval).toBeGreaterThan(confirmIdx);
    expect(submitInval).toBeLessThan(postIdx);
    expect(form).not.toContain('DeliveryOfReturn');
  });

  it('pin dot-1843/1838/1831/1824/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
    expect(stock.match(/const stockSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(stock.match(/if \(seq !== stockSeq\.current\) return;/g)).toHaveLength(2);
    expect(stock.match(/stockSeq\.current \+= 1;/g)).toHaveLength(1);
    expect(stock).toContain('if (seq === stockSeq.current) setLoading(false);');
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
