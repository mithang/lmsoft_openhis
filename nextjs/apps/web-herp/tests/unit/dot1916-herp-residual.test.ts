import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1916 (xếp chồng dot-1887 9a0b8c5bc, base V2.2 544f734ca;
 * verify-1887 PASS xuất hiện trước commit, không fix-forward
 * bắt buộc, residual ứng viên của verify gồm đúng 2 mục dưới;
 * verify-1877 PASS, dot-1887 floating selector + detail
 * identity giữ nguyên): 2 residual chứng minh được.
 * (a) HerpUpload: ô chọn file không disabled khi đang tải và
 * onChange chỉ setFile — đổi file lúc chờ thì path/lỗi file cũ
 * về muộn hiện cạnh file mới (dán nhầm path vào fileUrl/
 * imageUrl), đổi file sau khi xong path/lỗi cũ vẫn còn. Nay
 * uploadSeq: submit chụp seq + submittedFile, guard path/lỗi/
 * busy; onChange tăng seq + xóa path/lỗi + mở lại nút.
 * (b) PagedGrid (nhật ký/vai trò): sửa keyword chưa Truy vấn
 * rồi Trang sau/trước gọi load(keyword, page±1) — nhảy trang
 * của từ khóa mới, bỏ qua trang 1. Nay appliedKeyword chỉ cập
 * nhật khi Truy vấn/retry (trang 1), chuyển trang dùng
 * appliedKeyword. Khóa dot-1831 cập nhật tương ứng, không nới.
 * Không sửa DeliveryOfReturn write, productCode dot-1310,
 * Shell/HO71, gõ tay pdh, jssj, payload/id case-fold; pin
 * productSeq += 1 = 5, optionsSeq += 1 = 2, numberSeq/
 * optionsPending dot-1853/1862, stockSeq dot-1843, configSeq/
 * pagedSeq dot-1831, keywordRef dot-1870, loadSeq dot-1824,
 * detailSeq dot-1813, querySeq dot-1818, dot1311, exact13
 * dot1686 nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const stock = read('src/components/StockSearch.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');
const upload = read('src/components/HerpUpload.tsx');

const bodyOf = (src: string, start: string, end: string) => {
  const i = src.indexOf(start);
  expect(i).toBeGreaterThan(-1);
  const j = src.indexOf(end, i);
  expect(j).toBeGreaterThan(i);
  return src.slice(i, j);
};

describe('dot-1916 Herp residual upload identity + PagedGrid appliedKeyword', () => {
  it('mô hình: đổi file vô hiệu lần tải cũ, chuyển trang giữ từ khóa đã áp', () => {
    let seq = 0;
    const pendingA = ++seq;
    // Đổi sang file B lúc A đang tải: A về muộn bị guard bỏ qua,
    // path/lỗi cũ bị xóa, busy của lần tải B không bị A tắt.
    seq += 1;
    let path: string | null = null;
    let busy = false;
    if (pendingA === seq) path = '/cu.pdf';
    expect(path).toBeNull();
    const pendingB = ++seq;
    busy = true;
    if (pendingA === seq) busy = false;
    expect(busy).toBe(true);
    if (pendingB === seq) { path = '/moi.pdf'; busy = false; }
    expect(path).toBe('/moi.pdf');
    expect(busy).toBe(false);

    // Sửa keyword chưa Truy vấn: applied không đổi nên chuyển
    // trang vẫn của từ khóa đã áp; Truy vấn mới áp + trang 1.
    let keyword = 'da-ap';
    let appliedKeyword = keyword;
    keyword = 'chua-ap';
    expect([appliedKeyword, 2]).toEqual(['da-ap', 2]);
    appliedKeyword = keyword;
    expect([appliedKeyword, 1]).toEqual(['chua-ap', 1]);
  });

  it('wiring HerpUpload: uploadSeq guard path/lỗi/busy, onChange xóa cũ', () => {
    expect(upload).toContain("import { useRef, useState } from 'react';");
    expect(upload.match(/const uploadSeq = useRef\(0\);/g)).toHaveLength(1);
    const submit = bodyOf(upload, 'async function submit()', 'return (');
    expect(submit.indexOf('const seq = ++uploadSeq.current;'))
      .toBeLessThan(submit.indexOf("const res = await fetch('/api/herp/upload'"));
    expect(submit).toContain('const submittedFile = file;');
    expect(submit).toContain("form.append('file', submittedFile);");
    expect(submit).toContain("form.append('kind', kind);");
    expect(submit).toContain(
      'if (seq !== uploadSeq.current) return;\n      setPath(json.data.path);',
    );
    expect(submit).toContain(
      "if (seq !== uploadSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Tải tập tin thất bại'));",
    );
    expect(submit).toContain('if (seq === uploadSeq.current) setBusy(false);');
    // dot-1947: finally có thêm mở khóa ref, cả hai đều guard seq;
    // cấm setBusy(false) vô điều kiện ở đầu dòng finally.
    expect(submit).toContain('if (seq === uploadSeq.current) uploadBusyRef.current = false;');
    expect(submit).not.toContain('\n      setBusy(false);\n    }');
    // Câu lỗi gốc nguyên văn.
    expect(submit).toContain("setError('Vui lòng chọn tập tin để tải lên.');");

    const onChange = bodyOf(upload, 'onChange={(e) => {', 'className="min-h-[44px] text-sm text-slate-800"');
    expect(onChange).toContain('uploadSeq.current += 1;');
    expect(onChange).toContain('setFile(e.target.files?.[0] ?? null);');
    expect(onChange).toContain('setPath(null);');
    expect(onChange).toContain('setError(null);');
    expect(onChange).toContain('setBusy(false);');
    expect(upload.match(/uploadSeq\.current \+= 1;/g)).toHaveLength(1);
  });

  it('wiring PagedGrid: appliedKeyword chỉ áp khi Truy vấn/retry, trang dùng applied', () => {
    const pg = sys.slice(sys.indexOf('function PagedGrid({'));
    expect(pg.match(/const \[appliedKeyword, setAppliedKeyword\] = useState\(''\);/g)).toHaveLength(1);
    // Đúng 2 điểm áp: Truy vấn + retry, đều kèm load trang 1.
    expect(pg.match(/setAppliedKeyword\(keyword\);/g)).toHaveLength(2);
    expect(pg).toContain(
      'setAppliedKeyword(keyword);\n          void load(keyword, 1);',
    );
    expect(pg).toContain(
      'onRetry={() => { setAppliedKeyword(keyword); void load(keyword, 1); }}',
    );
    expect(pg).toContain('void load(appliedKeyword, data.page - 1)');
    expect(pg).toContain('void load(appliedKeyword, data.page + 1)');
    expect(pg).not.toContain('void load(keyword, data.page');
    // Gõ chữ chỉ sửa ô, không áp từ khóa.
    expect(pg).toContain('onChange={(e) => setKeyword(e.target.value)}');
    // Tải đầu vẫn rỗng trang 1, pagedSeq dot-1831 nguyên.
    expect(pg).toContain("void load('', 1);");
    expect(pg.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(pg.match(/if \(seq !== pagedSeq\.current\) return;/g)).toHaveLength(2);
  });

  it('pin dot-1887/1877/1870/1862/1853/1843/1831/1824/1813/1818 + dot1311 + exact13 nguyên', () => {
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5);
    expect(form.match(/optionsSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/const numberSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form).toContain('if (reloadOptions) void loadOptions(mode);');
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).not.toContain('DeliveryOfReturn');
    expect(stock.match(/const stockSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(stock.match(/if \(seq !== stockSeq\.current\) return;/g)).toHaveLength(2);
    expect(sys.match(/const keywordRef = useRef\(keyword\);/g)).toHaveLength(1);
    expect(sys.match(/void load\(keyword\)/g)).toHaveLength(2);
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/const loadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/await load\(page, search\);/g)).toHaveLength(2);
    expect(yy.match(/const querySeq = useRef\(0\);/g)).toHaveLength(1);
    expect(yy.match(/if \(seq !== querySeq\.current\) return;/g)).toHaveLength(4);
    // Floating selector dot-1887 nguyên.
    expect(yy.match(/closeSupplier\(\);/g)).toHaveLength(2);
    expect(views.match(/closeSupplier\(f\.name\);/g)).toHaveLength(2);
    expect(views.match(/closeProducer\(f\.name\);/g)).toHaveLength(2);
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
