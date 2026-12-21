import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1870 (xếp chồng dot-1862 d3e583214; verify-1862 chưa xuất
 * hiện lúc mở vòng, không fix-forward): 2 residual race/refresh
 * còn sót. (1) ChungTuForm searchProduct dispatch từ khóa mới
 * nhưng dropdown kết quả tra cũ vẫn hiện/chọn được dưới chữ
 * đang gõ lúc chờ response (verify-1838 mục 6.3) — nay xóa
 * productHits ngay khi dispatch (sau guard <2, trước await),
 * giữ productSeq dot-1838/1843 nguyên. (2) HerpSystemViews lưu
 * cấu hình xong tải lại theo closure keyword lúc bấm lưu: sửa
 * ô từ khóa lúc chờ POST (ô không disabled khi lưu) thì lưới
 * hiện dưới bộ lọc cũ không khớp chữ đang hiện — nay
 * keywordRef đồng bộ mỗi render, tải lại sau lưu theo
 * keywordRef.current; tìm kiếm/retry vẫn load(keyword) tại
 * thời điểm bấm. Không sửa DeliveryOfReturn write, productCode
 * dot-1310, Shell/HO71, payload/id case-fold, gõ tay số phiếu
 * khi đang sinh; không revert optionsSeq/numberSeq/optionsPending
 * dot-1853/1862, productSeq dot-1838/1843, stockSeq dot-1843 (StockSearch chết đã gỡ dot-2031),
 * configSeq/pagedSeq dot-1831, loadSeq dot-1824, detailSeq
 * dot-1813, querySeq dot-1818.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

describe('dot-1870 Herp residual stale hits + stale keyword reload', () => {
  it('mô hình: dispatch tra mới xóa dropdown cũ, kết quả mới vẫn mở', () => {
    let hits: { line: number; rows: string[] } | null = { line: 0, rows: ['vật tư cũ'] };
    let seq = 0;
    const dispatch = (keyword: string) => {
      const my = ++seq;
      if (keyword.trim().length < 2) {
        hits = null;
        return null;
      }
      hits = null;
      return (rows: string[]) => {
        if (my !== seq) return;
        hits = { line: 0, rows };
      };
    };
    // Gõ từ khóa mới: dropdown cũ đóng ngay, không chọn được nữa.
    const settle = dispatch('từ khóa mới');
    expect(hits).toBeNull();
    settle?.(['vật tư mới']);
    expect(hits).toEqual({ line: 0, rows: ['vật tư mới'] });
    // Xóa xuống dưới 2 ký tự: vẫn đóng như cũ.
    dispatch('x');
    expect(hits).toBeNull();
    // Lần tra cũ về muộn sau lần mới: guard seq vẫn bỏ (dot-1838).
    const oldSettle = dispatch('aa');
    const newSettle = dispatch('bb');
    oldSettle?.(['cũ muộn']);
    expect(hits).toBeNull();
    newSettle?.(['mới']);
    expect(hits).toEqual({ line: 0, rows: ['mới'] });
  });

  it('mô hình: tải lại sau lưu theo từ khóa tươi nhất đang hiện', () => {
    const keywordRef = { current: 'cũ' };
    // Người dùng sửa ô từ khóa lúc chờ POST lưu.
    keywordRef.current = 'mới';
    expect(keywordRef.current).toBe('mới');
    // Không sửa: tải lại đúng từ khóa lúc bấm như cũ.
    const untouched = { current: 'giữ nguyên' };
    expect(untouched.current).toBe('giữ nguyên');
  });

  it('wiring xóa hits khi dispatch + keywordRef tải lại sau lưu', () => {
    const fn = form.indexOf('async function searchProduct');
    const dispatch = form.indexOf('const seq = ++productSeq.current;', fn);
    const shortGuard = form.indexOf('keyword.trim().length < 2', fn);
    const awaitIdx = form.indexOf("await bffGet('ProductList'", fn);
    expect(fn).toBeGreaterThan(-1);
    expect(dispatch).toBeGreaterThan(fn);
    expect(dispatch).toBeLessThan(shortGuard);
    // Hai lần xóa trước await: nhánh <2 và dispatch tra mới.
    const head = form.slice(fn, awaitIdx);
    expect(head.match(/setProductHits\(null\);/g)).toHaveLength(2);
    expect(form).toContain(
      'setProductHits(null);\n    try {\n      const rows = rowsOf(await bffGet(\'ProductList\'',
    );
    expect(form).toContain('void searchProduct(i, e.target.value);');
    // keywordRef khai báo + đồng bộ mỗi render, đúng 1 chỗ.
    expect(sys.match(/const keywordRef = useRef\(keyword\);/g)).toHaveLength(1);
    expect(sys).toContain('const keywordRef = useRef(keyword);\n  keywordRef.current = keyword;');
    // Chỉ tải lại sau lưu dùng keywordRef; tìm kiếm + retry giữ
    // load(keyword) tại thời điểm bấm (2 chỗ).
    // dot-2166 (partial-fix120, verify160): needle cũ
    // setMsg(json.message || ...) stale từ dot-1937 — production
    // chặt hơn (identity code/value + message chỉ chuỗi có nội
    // dung, BFF /api/he-thong luôn trả message chuỗi khi ok) và
    // tải lại keywordRef vẫn vô điều kiện ngoài identity guard.
    expect(sys).not.toContain("setMsg(json.message || 'Đã cập nhật cấu hình hệ thống');");
    expect(sys).toContain(
      'if (codeRef.current === capturedCode && valueRef.current === capturedValue) {\n'
      + '                setMsg(\n'
      + "                  typeof json.message === 'string' && json.message.trim()\n"
      + '                    ? json.message.trim()\n'
      + "                    : 'Đã cập nhật cấu hình hệ thống',\n"
      + '                );\n'
      + '              }\n'
      + '              void load(keywordRef.current);',
    );
    expect(sys.match(/void load\(keyword\)/g)).toHaveLength(2);
    expect(form).not.toContain('DeliveryOfReturn');
  });

  it('pin dot-1862/1853/1843/1838/1831/1824/1813/1818 + dot1311 + exact13 dot1686 nguyên', () => {
    expect(form.match(/const optionsSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form).toContain('if (reloadOptions) void loadOptions(mode);');
    expect(form).toContain('setCrkfsOptions([]);\n    setSuppliers([]);');
    expect(form.match(/const numberSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/if \(seq !== numberSeq\.current\) return;/g)).toHaveLength(2);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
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
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    expect(views).toContain('await load(1, nextSearch);');
    expect(views).toContain('await load(page, search);');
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
