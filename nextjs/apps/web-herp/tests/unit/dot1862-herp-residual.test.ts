import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1862 (xếp chồng dot-1853 f19162f46; verify-1853 chưa xuất
 * hiện lúc mở vòng, không fix-forward): 2 residual race còn sót.
 * (1) ChungTuForm loadOptions lỗi về muộn sau khi đã lưu xong
 * cùng mode hiện cạnh notice đã lưu (lưu được ở mode xuất vì
 * crkfs không bắt buộc, partnerId gõ tay) — nay optionsPending
 * đánh dấu lần tải đang chờ, submit sau confirm vô hiệu lần tải
 * cũ và nạp lại danh mục ở finally (không mất danh mục, mode
 * không đổi được khi busy); danh mục đã tải xong thì lưu không
 * fetch thêm. Kèm residual 1 verify-1853 (PASS, không
 * fix-forward bắt buộc): switchMode clear
 * crkfsOptions/suppliers để option mode cũ không còn
 * hiện/chọn được lúc chờ tải mode mới. (2) HerpViews
 * runRowAction tải lại lưới sau ghi
 * theo closure search/page lúc bấm (mục 3 verify-1789): sửa ô
 * tìm kiếm/chuyển trang lúc chờ POST thì lưới hiện dưới bộ lọc
 * cũ và setSearch(nextSearch) hoàn tác sửa đổi — nay chụp
 * searchRef/pageRef tươi nhất sau khi ghi xong, giữ nguyên
 * literal load(1, nextSearch)/load(page, search). Không sửa
 * DeliveryOfReturn write, productCode dot-1310, Shell/HO71,
 * payload/id case-fold; không revert optionsSeq/numberSeq
 * dot-1853, productSeq dot-1838/1843, stockSeq dot-1843,
 * configSeq/pagedSeq dot-1831, loadSeq dot-1824, detailSeq
 * dot-1813, querySeq dot-1818.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const stock = read('src/components/StockSearch.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1862 Herp residual options-after-save + stale refresh', () => {
  it('mô hình: lỗi danh mục muộn sau lưu bị bỏ + nạp lại, đã tải thì không fetch thêm', () => {
    const makeForm = () => {
      let seq = 0;
      let pending = false;
      let opts: string | null = null;
      let err: string | null = null;
      let notice: string | null = null;
      let fetches = 0;
      const loadOptions = (result: { ok: boolean; v: string }) => {
        const my = ++seq;
        pending = true;
        fetches += 1;
        return () => {
          try {
            if (my !== seq) return;
            if (result.ok) opts = result.v;
            else err = result.v;
          } finally {
            if (my === seq) pending = false;
          }
        };
      };
      const submit = (reloadResult: { ok: boolean; v: string }) => {
        const reload = pending;
        if (reload) seq += 1;
        notice = 'Đã lưu';
        err = null;
        return reload ? loadOptions(reloadResult) : null;
      };
      return { loadOptions, submit, state: () => ({ opts, err, notice, pending, fetches }) };
    };
    // Tải danh mục đang chờ, lưu xong, lỗi cũ về muộn: không hiện
    // cạnh notice; nạp lại ở finally khôi phục danh mục.
    const f1 = makeForm();
    const late = f1.loadOptions({ ok: false, v: 'lỗi danh mục cũ' });
    const reload = f1.submit({ ok: true, v: 'opts-mới' });
    late();
    expect(f1.state()).toMatchObject({ err: null, notice: 'Đã lưu' });
    reload?.();
    expect(f1.state()).toMatchObject({ opts: 'opts-mới', pending: false });
    // Danh mục đã tải xong trước khi lưu: không fetch thêm.
    const f2 = makeForm();
    f2.loadOptions({ ok: true, v: 'opts' })();
    expect(f2.submit({ ok: true, v: 'x' })).toBeNull();
    expect(f2.state()).toMatchObject({ opts: 'opts', fetches: 1 });
    // Lỗi danh mục không có lưu chen vào: vẫn hiện như cũ.
    const f3 = makeForm();
    f3.loadOptions({ ok: false, v: 'lỗi thật' })();
    expect(f3.state().err).toBe('lỗi thật');
    // Đổi mode (dispatch mới) khi lần cũ đang chờ: finally lần cũ
    // không tắt pending của lần mới.
    const f4 = makeForm();
    const oldLoad = f4.loadOptions({ ok: true, v: 'in' });
    const newLoad = f4.loadOptions({ ok: true, v: 'out' });
    oldLoad();
    expect(f4.state()).toMatchObject({ opts: null, pending: true });
    newLoad();
    expect(f4.state()).toMatchObject({ opts: 'out', pending: false });
  });

  it('mô hình: tải lại sau ghi theo search/page tươi nhất, giữ sửa đổi của người dùng', () => {
    const searchRef = { current: { kw: 'cũ', pdId: '1' } };
    const pageRef = { current: 1 };
    // Người dùng sửa ô tìm kiếm + chuyển trang lúc chờ POST.
    searchRef.current = { kw: 'mới', pdId: '1' };
    pageRef.current = 3;
    const search = searchRef.current;
    const page = pageRef.current;
    const nextSearch = { ...search, pdId: '2' };
    expect(search.kw).toBe('mới');
    expect(page).toBe(3);
    expect(nextSearch).toEqual({ kw: 'mới', pdId: '2' });
  });

  it('wiring optionsPending + vô hiệu/nạp lại ở submit, snapshot tươi ở runRowAction', () => {
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form).toContain('const seq = ++optionsSeq.current;\n    optionsPending.current = true;');
    expect(form).toContain('if (seq === optionsSeq.current) optionsPending.current = false;');
    // Vô hiệu chỉ khi còn pending, sau confirm/trước bffPost;
    // nạp lại trong finally của submit.
    const confirmIdx = form.indexOf('if (!window.confirm(');
    const invalIdx = form.indexOf('const reloadOptions = optionsPending.current;', confirmIdx);
    const postIdx = form.indexOf('await bffPost(action,', confirmIdx);
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(invalIdx).toBeGreaterThan(confirmIdx);
    expect(invalIdx).toBeLessThan(postIdx);
    expect(form).toContain('if (reloadOptions) optionsSeq.current += 1;');
    expect(form).toContain('if (reloadOptions) void loadOptions(mode);');
    // switchMode clear danh mục mode cũ trước reset header, giữ
    // literal productSeq dot-1838 + numberSeq dot-1853.
    expect(form).toContain(
      'productSeq.current += 1;\n    setProductHits(null);\n    setMode(m);',
    );
    const switchFn = form.indexOf('function switchMode(m: ChungTuMode)');
    const clearIdx = form.indexOf('setCrkfsOptions([]);\n    setSuppliers([]);', switchFn);
    const resetIdx = form.indexOf(
      "setHeader({ pdh: '', deliveryNo: '', crkfs: '', partnerId: '' });", switchFn,
    );
    expect(switchFn).toBeGreaterThan(-1);
    expect(clearIdx).toBeGreaterThan(switchFn);
    expect(clearIdx).toBeLessThan(resetIdx);
    // pageRef đồng bộ như searchRef; snapshot sau POST, trước
    // nextSearch/load; literal tải lại giữ nguyên.
    expect(views).toContain('const pageRef = useRef(page);\n  pageRef.current = page;');
    const ackIdx = views.indexOf('setNotice(ackMessage(data, a.successMessage));');
    const snapIdx = views.indexOf('const search = searchRef.current;', ackIdx);
    const nextIdx = views.indexOf('let nextSearch = search;', ackIdx);
    expect(ackIdx).toBeGreaterThan(-1);
    expect(snapIdx).toBeGreaterThan(ackIdx);
    expect(snapIdx).toBeLessThan(nextIdx);
    expect(views).toContain('const search = searchRef.current;\n      const page = pageRef.current;');
    expect(views).toContain('await load(1, nextSearch);');
    expect(views).toContain('await load(page, search);');
    expect(form).not.toContain('DeliveryOfReturn');
  });

  it('pin dot-1853/1843/1838/1831/1824/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
    expect(form.match(/const optionsSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== optionsSeq\.current\) return;/g)).toHaveLength(3);
    expect(form).toContain(
      "if (seq !== optionsSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tải được danh mục phương thức/nhà cung cấp'));",
    );
    expect(form.match(/const numberSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== numberSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(stock.match(/const stockSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(stock.match(/if \(seq !== stockSeq\.current\) return;/g)).toHaveLength(2);
    expect(stock.match(/stockSeq\.current \+= 1;/g)).toHaveLength(1);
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
