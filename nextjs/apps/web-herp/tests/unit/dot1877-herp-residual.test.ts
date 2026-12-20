import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1877 (xếp chồng dot-1870 eab1d6406; verify-1870 chưa xuất
 * hiện lúc mở vòng, không fix-forward): 3 residual verify-1862.
 * (a) HerpViews nhánh refresh pdId: snapshot chụp sau ack nhưng
 * trước await nạp option — sửa ô tìm kiếm lúc chờ nạp option bị
 * setSearch(nextSearch) snapshot cũ hoàn tác; nay re-snapshot
 * searchRef.current sau await rồi mới merge field refresh, nhánh
 * lỗi/bị vượt cũng chụp lại trước load(1, nextSearch).
 * (b) ChungTuForm switchMode chưa vô hiệu optionsSeq đồng bộ:
 * response danh mục mode cũ về trong khe giữa clear và effect
 * dispatch nạp lại option mode cũ; nay optionsSeq += 1 ngay
 * trong switchMode (bấm lại đúng mode hiện tại tự nạp lại vì
 * effect không chạy lại). (c) submitForm tải lại theo closure
 * search/page lúc bấm lưu; nay chụp searchRef/pageRef tươi nhất
 * sau POST như runRowAction dot-1862, giữ literal
 * load(page, search). Không sửa DeliveryOfReturn write,
 * productCode dot-1310, Shell/HO71, gõ tay pdh khi đang sinh,
 * payload/id case-fold; pin productSeq += 1 = 5, optionsSeq/
 * numberSeq/optionsPending dot-1853/1862, stockSeq dot-1843,
 * configSeq/pagedSeq dot-1831, loadSeq dot-1824, detailSeq
 * dot-1813, querySeq dot-1818, dot1311, exact13 dot1686 nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const stock = read('src/components/StockSearch.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1877 Herp residual verify-1862 (a)(b)(c)', () => {
  it('mô hình (a): sửa search lúc chờ nạp option không bị hoàn tác', () => {
    const searchRef = { current: { kw: 'cũ', pdId: '1' } };
    const search = searchRef.current;
    // Người dùng sửa ô tìm kiếm trong lúc chờ nạp option pdId.
    searchRef.current = { kw: 'mới', pdId: '1' };
    const freshSearch = searchRef.current;
    const nextSearch = { ...freshSearch, pdId: '2' };
    expect(nextSearch).toEqual({ kw: 'mới', pdId: '2' });
    // Nhánh lỗi/bị vượt: nextSearch còn snapshot cũ thì chụp lại.
    let fallback: Record<string, string> = search;
    if (fallback === search) fallback = searchRef.current;
    expect(fallback).toEqual({ kw: 'mới', pdId: '1' });
    // Không sửa: giữ nguyên giá trị lúc ack.
    const untouched = { current: { kw: 'giữ', pdId: '1' } };
    expect({ ...untouched.current, pdId: '2' }).toEqual({ kw: 'giữ', pdId: '2' });
  });

  it('mô hình (b): switchMode vô hiệu options đang chờ đồng bộ', () => {
    let optionsSeq = 3;
    const pendingSeq = optionsSeq;
    optionsSeq += 1;
    // Response mode cũ về trong khe clear/effect: guard bỏ qua.
    expect(pendingSeq).not.toBe(optionsSeq);
    // Lần tải mode mới dispatch sau commit vẫn hợp lệ.
    const newSeq = ++optionsSeq;
    expect(newSeq).toBe(optionsSeq);
  });

  it('mô hình (c): submitForm tải lại theo search/page tươi nhất', () => {
    const searchRef = { current: { kw: 'cũ' } };
    const pageRef = { current: 1 };
    searchRef.current = { kw: 'mới' };
    pageRef.current = 3;
    expect([pageRef.current, searchRef.current]).toEqual([3, { kw: 'mới' }]);
  });

  it('wiring (a)(b)(c) đúng vị trí, literal tải lại giữ nguyên', () => {
    // (a) freshSearch sau await nạp option, trước setSearch.
    const awaitIdx = views.indexOf('refreshField.optionsAction');
    const freshIdx = views.indexOf('const freshSearch = searchRef.current;', awaitIdx);
    const setIdx = views.indexOf('setSearch(nextSearch);', freshIdx);
    expect(awaitIdx).toBeGreaterThan(-1);
    expect(freshIdx).toBeGreaterThan(awaitIdx);
    expect(setIdx).toBeGreaterThan(freshIdx);
    expect(views).toContain('...freshSearch,');
    expect(views).toContain("freshSearch[refreshField.name] ?? ''");
    expect(views).toContain('if (nextSearch === search) nextSearch = searchRef.current;');
    expect(views).toContain('await load(1, nextSearch);');
    // (b) optionsSeq += 1 trong switchMode trước clear; tổng 2
    // (switchMode + submit có điều kiện dot-1862); bấm lại đúng
    // mode tự nạp lại danh mục.
    const switchFn = form.indexOf('function switchMode(m: ChungTuMode)');
    const switchBody = form.slice(switchFn, form.indexOf('async function generateNumber', switchFn));
    expect(switchFn).toBeGreaterThan(-1);
    expect(switchBody.indexOf('optionsSeq.current += 1;')).toBeGreaterThan(-1);
    expect(switchBody.indexOf('optionsSeq.current += 1;'))
      .toBeLessThan(switchBody.indexOf('setCrkfsOptions([]);'));
    expect(switchBody).toContain('if (m === mode) void loadOptions(m);');
    expect(form.match(/optionsSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form).toContain('if (reloadOptions) optionsSeq.current += 1;');
    expect(form).toContain(
      'productSeq.current += 1;\n    setProductHits(null);\n    setMode(m);',
    );
    expect(form).toContain('setCrkfsOptions([]);\n    setSuppliers([]);');
    // (c) snapshot trong submitForm sau POST, trước load; literal
    // load(page, search) còn đúng 2 chỗ (runRowAction + submitForm).
    const submitFn = views.indexOf('async function submitForm()');
    const submitBody = views.slice(submitFn, views.indexOf('async function showDetail', submitFn));
    const postIdx = submitBody.indexOf('await bffPost(config.submitAction, payload);');
    const snapIdx = submitBody.indexOf('const search = searchRef.current;');
    const loadIdx = submitBody.indexOf('await load(page, search);');
    expect(postIdx).toBeGreaterThan(-1);
    expect(snapIdx).toBeGreaterThan(postIdx);
    expect(snapIdx).toBeLessThan(loadIdx);
    expect(submitBody).toContain('const page = pageRef.current;');
    expect(views.match(/await load\(page, search\);/g)).toHaveLength(2);
    expect(form).not.toContain('DeliveryOfReturn');
  });

  it('pin dot-1870/1862/1853/1843/1838/1831/1824/1813/1818 + dot1311 + exact13 nguyên', () => {
    expect(form.match(/const optionsSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== optionsSeq\.current\) return;/g)).toHaveLength(3);
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form).toContain('if (reloadOptions) void loadOptions(mode);');
    expect(form.match(/const numberSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== numberSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(stock.match(/const stockSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(stock.match(/if \(seq !== stockSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/const productSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== productSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5);
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).toContain('productId: str(r.Id ?? r.productId ?? r.id),');
    expect(sys.match(/const keywordRef = useRef\(keyword\);/g)).toHaveLength(1);
    expect(sys.match(/void load\(keyword\)/g)).toHaveLength(2);
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/if \(seq !== configSeq\.current\) return;/g)).toHaveLength(2);
    expect(sys.match(/if \(seq !== pagedSeq\.current\) return;/g)).toHaveLength(2);
    expect(views.match(/const loadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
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
