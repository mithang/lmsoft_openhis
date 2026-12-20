import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1838 (xếp chồng dot-1831): ChungTuForm searchProduct chưa
 * seq (residual dot-1831; loadOptions/generateNumber/StockSearch
 * để vòng sau) — gõ từng phím gọi ProductList, từ khóa cũ chậm
 * về muộn ghi đè dropdown từ khóa mới (chọn nhầm vật tư), lỗi cũ
 * hiện ma, xóa xuống <2 ký tự/chọn vật tư/đổi mode/xóa dòng khi
 * đang chờ thì response cũ tự mở lại dropdown dưới dòng/mode mới.
 * Nay productSeq tăng đồng bộ khi dispatch (trước guard <2 ký tự
 * nên xóa ngắn cũng vô hiệu pending cũ), guard fulfilled/rejected;
 * pickProduct/switchMode/xóa dòng vô hiệu pending + đóng dropdown.
 * Không sửa DeliveryOfReturn write, productCode dot-1310 (hiển thị
 * str(r.productCode) + pick r.Id exact nguyên), Shell/HO71,
 * payload/id case-fold, submit/loadOptions/generateNumber; không
 * revert configSeq/pagedSeq dot-1831, loadSeq dot-1824,
 * detailSeq dot-1813, querySeq dot-1818.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1838 Herp residual race ChungTuForm searchProduct', () => {
  it('mô hình seq: stale dropdown/lỗi bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế productSeq khóa wiring dưới.
    const make = () => {
      let seq = 0;
      let hits: string | null = null;
      let err = '';
      return {
        dispatch(id: string, ok = true) {
          const my = ++seq;
          return () => {
            if (my !== seq) return;
            if (ok) hits = id;
            else err = `lỗi ${id}`;
          };
        },
        shortKeyword() { seq += 1; hits = null; },
        invalidate() { seq += 1; hits = null; },
        state: () => ({ hits, err }),
      };
    };
    // Gõ "ab" chậm, "abc" xong trước: "ab" không ghi đè dropdown.
    const s1 = make();
    const a1 = s1.dispatch('ab'); const b1 = s1.dispatch('abc');
    b1(); a1();
    expect(s1.state()).toEqual({ hits: 'abc', err: '' });
    // Lỗi "ab" cũ về sau khi "abc" có dropdown: không hiện ma.
    const s2 = make();
    const a2 = s2.dispatch('ab', false); const b2 = s2.dispatch('abc');
    b2(); a2();
    expect(s2.state()).toEqual({ hits: 'abc', err: '' });
    // Xóa xuống <2 ký tự khi đang chờ: pending cũ không mở lại.
    const s3 = make();
    const a3 = s3.dispatch('ab');
    s3.shortKeyword(); a3();
    expect(s3.state()).toEqual({ hits: null, err: '' });
    // Chọn vật tư/đổi mode/xóa dòng: pending cũ không mở lại.
    const s4 = make();
    const a4 = s4.dispatch('ab');
    s4.invalidate(); a4();
    expect(s4.state()).toEqual({ hits: null, err: '' });
    // Tra dòng khác sau đó là dispatch mới, vẫn áp như cũ.
    const s5 = make();
    const a5 = s5.dispatch('ab');
    s5.invalidate();
    const c5 = s5.dispatch('dòng 2');
    c5(); a5();
    expect(s5.state()).toEqual({ hits: 'dòng 2', err: '' });
    // Không lần nào chen vào: thành công/lỗi mới nhất như cũ.
    const s6 = make();
    s6.dispatch('ab')();
    expect(s6.state()).toEqual({ hits: 'ab', err: '' });
    const s7 = make();
    s7.dispatch('ab', false)();
    expect(s7.state()).toEqual({ hits: null, err: 'lỗi ab' });
  });

  it('wiring productSeq dispatch đồng bộ + guard 2 nhánh + vô hiệu', () => {
    expect(form).toContain(
      "import { useCallback, useEffect, useRef, useState } from 'react';",
    );
    expect(form.match(/const productSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/const seq = \+\+productSeq\.current;/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== productSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5); // dot-1843: +2 điểm submit()
    // Dispatch đồng bộ đầu searchProduct, trước guard <2 + await.
    const fn = form.indexOf('async function searchProduct');
    const dispatch = form.indexOf('const seq = ++productSeq.current;', fn);
    const shortGuard = form.indexOf('keyword.trim().length < 2', fn);
    const awaitIdx = form.indexOf("await bffGet('ProductList'", fn);
    expect(fn).toBeGreaterThan(-1);
    expect(dispatch).toBeGreaterThan(fn);
    expect(dispatch).toBeLessThan(shortGuard);
    expect(dispatch).toBeLessThan(awaitIdx);
    // Guard trước setProductHits và trước câu lỗi gốc nguyên văn.
    expect(form).toContain(
      'if (seq !== productSeq.current) return;\n      setProductHits({ line: lineIdx, rows });',
    );
    expect(form).toContain(
      "if (seq !== productSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tra được vật tư'));",
    );
    // Đổi mode/chọn vật tư/xóa dòng vô hiệu pending, đóng dropdown.
    expect(form).toContain(
      'productSeq.current += 1;\n    setProductHits(null);\n    setMode(m);',
    );
    expect(form).toContain(
      'function pickProduct(lineIdx: number, r: Row) {\n    productSeq.current += 1;',
    );
    expect(form).toContain(
      'productSeq.current += 1; setProductHits(null); setLines((ls) => ls.filter((_, j) => j !== i));',
    );
    // Caller gõ phím nguyên; productCode1310/Id exact không đụng.
    expect(form).toContain('void searchProduct(i, e.target.value);');
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).toContain('productId: str(r.Id ?? r.productId ?? r.id),');
    expect(form).not.toContain('DeliveryOfReturn');
  });

  it('pin dot-1831/1824/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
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
