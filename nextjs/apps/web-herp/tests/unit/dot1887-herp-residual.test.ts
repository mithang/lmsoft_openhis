import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1887 (xếp chồng dot-1877 a5447f89d, base V2.2 544f734ca;
 * verify-1877 PASS xuất hiện trước commit, không fix-forward
 * bắt buộc; residual mục 5 của verify được gộp ở mục (c) dưới):
 * 3 floating selector (nhà cung cấp YY QYBM, nhà cung cấp ô tìm
 * kiếm HerpViews, nhà sản xuất trong form HerpViews — gốc
 * newtouchBatchFloatingSelector clickautotrigger/keyup, vd
 * QueryYY151.cshtml #qy -> /Storage/GetSupplierList) còn 2 race
 * chưa phủ: (a) gõ chữ mới chỉ hẹn debounce 300ms, danh sách của
 * từ khóa cũ vẫn hiện/chọn được (click/Enter chọn dòng đầu cũ)
 * dưới chữ đang gõ, và response của chữ cũ về trong khe debounce
 * nạp lại danh sách cũ; (b) Escape/blur chỉ setOpen(false), timer
 * debounce + lần nạp đang chờ vẫn tự mở lại dropdown sau khi
 * người dùng đã đóng/rời ô. Nay onText vô hiệu seq + xóa options/
 * error + loading/open ngay (như productHits dot-1870), đóng qua
 * closeSupplier/closeProducer hủy timer + vô hiệu seq + tắt
 * loading. (c) residual mục 5 verify-1877: runDetailRowAction/
 * submitDetailForm sau ghi gọi showDetail(detail.source) theo
 * closure + xóa ô vô điều kiện — chuyển chi tiết dòng khác/
 * đóng panel/gõ ô mới lúc chờ POST thì panel bị nạp lại nguồn
 * cũ/tự mở lại và ô đang gõ bị xóa; nay chụp identity
 * detail/detailForm/detailEditingId lúc bấm, chỉ xóa ô + nạp
 * lại khi detailRef/detailFormRef/detailEditingIdRef còn đúng
 * identity đó. Không sửa DeliveryOfReturn write, productCode
 * dot-1310, Shell/HO71, gõ tay pdh khi đang sinh, payload/id
 * case-fold; pin productSeq += 1 = 5, optionsSeq += 1 = 2,
 * numberSeq/optionsPending dot-1853/1862, stockSeq dot-1843,
 * configSeq/pagedSeq dot-1831, keywordRef dot-1870, loadSeq
 * dot-1824, detailSeq dot-1813, querySeq dot-1818, dot1311,
 * exact13 dot1686 nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
const stock = read('src/components/StockSearch.tsx');
const sys = read('src/components/HerpSystemViews.tsx');
const views = read('src/components/HerpViews.tsx');
const yy = read('src/components/YyQueryView.tsx');

const bodyOf = (src: string, start: string, end: string) => {
  const i = src.indexOf(start);
  expect(i).toBeGreaterThan(-1);
  const j = src.indexOf(end, i);
  expect(j).toBeGreaterThan(i);
  return src.slice(i, j);
};

describe('dot-1887 Herp residual selector dropdown cũ/tự mở lại', () => {
  it('mô hình: gõ chữ mới/đóng selector vô hiệu lần nạp cũ', () => {
    let seq = 0;
    const pendingOld = ++seq;
    // Gõ chữ mới: seq tăng, options cũ bị xóa nên Enter không
    // còn dòng đầu cũ để chọn, response cũ bị guard bỏ qua.
    seq += 1;
    let options: string[] | null = null;
    expect(pendingOld).not.toBe(seq);
    expect((options ?? []).length).toBe(0);
    // Lần nạp của chữ mới (sau debounce) vẫn hợp lệ.
    const pendingNew = ++seq;
    expect(pendingNew).toBe(seq);
    options = ['mới'];
    expect(options).toEqual(['mới']);
    // Escape/blur: seq tăng + timer bị hủy nên response/timer cũ
    // không tự mở lại; nạp lại khi focus/gõ tiếp vẫn hợp lệ.
    seq += 1;
    expect(pendingNew).not.toBe(seq);
    expect(++seq).toBe(seq);
  });

  it('wiring YY: onSupplierText xóa danh sách cũ, Escape/blur qua closeSupplier', () => {
    const onText = bodyOf(yy, 'function onSupplierText(next: string)', 'function pickSupplier');
    expect(onText).toContain('supplierSeq.current += 1;');
    expect(onText).toContain('setSupplierOptions(null);');
    expect(onText).toContain("setSupplierError('');");
    expect(onText).toContain('setSupplierLoading(true);');
    expect(onText).toContain('setSupplierOpen(true);');
    // Xóa/vô hiệu trước khi hẹn debounce lần nạp chữ mới.
    expect(onText.indexOf('setSupplierOptions(null);'))
      .toBeLessThan(onText.indexOf('setTimeout(() => void loadSuppliers(next), 300)'));
    // QYBM=py cũ vẫn bị xóa khi sửa tay như dot-1483.
    expect(onText).toContain("setValues((v) => (v.QYBM ? { ...v, QYBM: '' } : v));");

    const close = bodyOf(yy, 'function closeSupplier()', 'function onSupplierText');
    expect(close).toContain('if (supplierTimer.current) clearTimeout(supplierTimer.current);');
    expect(close).toContain('supplierSeq.current += 1;');
    expect(close).toContain('setSupplierOpen(false);');
    expect(close).toContain('setSupplierLoading(false);');
    // Đúng 2 điểm đóng dùng helper: blur + Escape; không còn
    // setSupplierOpen(false) trần ngoài closeSupplier/pick/reset.
    expect(yy.match(/closeSupplier\(\);/g)).toHaveLength(2);
    expect(yy).toContain("if (e.key === 'Escape') closeSupplier();");
    expect(yy.match(/setSupplierOpen\(false\);/g)).toHaveLength(3);
  });

  it('wiring HerpViews supplier: onSupplierText xóa cũ, Escape/blur qua closeSupplier(field)', () => {
    const onText = bodyOf(views, 'function onSupplierText(field: string, next: string)', 'function pickSupplier');
    expect(onText).toContain('supplierSeq.current[field] = (supplierSeq.current[field] ?? 0) + 1;');
    expect(onText).toContain('setSupplierOptions((v) => ({ ...v, [field]: null }));');
    expect(onText).toContain("setSupplierError((v) => ({ ...v, [field]: '' }));");
    expect(onText).toContain('setSupplierLoading((v) => ({ ...v, [field]: true }));');
    expect(onText).toContain('setSupplierOpen((v) => ({ ...v, [field]: true }));');
    expect(onText.indexOf('setSupplierOptions((v) => ({ ...v, [field]: null }));'))
      .toBeLessThan(onText.indexOf('setTimeout(() => void loadSuppliers(field, next), 300)'));
    // py cũ vẫn bị xóa khi sửa tay như dot-1493.
    expect(onText).toContain("setSearch((v) => (v[field] ? { ...v, [field]: '' } : v));");

    const close = bodyOf(views, 'function closeSupplier(field: string)', 'function onSupplierText');
    expect(close).toContain('if (supplierTimer.current[field]) clearTimeout(supplierTimer.current[field]);');
    expect(close).toContain('supplierSeq.current[field] = (supplierSeq.current[field] ?? 0) + 1;');
    expect(close).toContain('setSupplierOpen((v) => ({ ...v, [field]: false }));');
    expect(close).toContain('setSupplierLoading((v) => ({ ...v, [field]: false }));');
    expect(views.match(/closeSupplier\(f\.name\);/g)).toHaveLength(2);
  });

  it('wiring HerpViews producer: onProducerText xóa cũ, Escape/blur qua closeProducer(field)', () => {
    const onText = bodyOf(views, 'function onProducerText(f: HerpField, next: string)', 'function closeProducer');
    expect(onText).toContain('producerSeq.current[f.name] = (producerSeq.current[f.name] ?? 0) + 1;');
    expect(onText).toContain('setProducerOptions((v) => ({ ...v, [f.name]: null }));');
    expect(onText).toContain("setProducerError((v) => ({ ...v, [f.name]: '' }));");
    expect(onText).toContain('setProducerLoading((v) => ({ ...v, [f.name]: true }));');
    expect(onText).toContain('setProducerOpen((v) => ({ ...v, [f.name]: true }));');
    expect(onText.indexOf('setProducerOptions((v) => ({ ...v, [f.name]: null }));'))
      .toBeLessThan(onText.indexOf('setTimeout(() => void loadProducers(f.name, next), 300)'));
    // Id cũ vẫn bị xóa, tên đang gõ vẫn ghi derivedTextField.
    expect(onText).toContain('[f.name]: \'\'');

    const close = bodyOf(views, 'function closeProducer(field: string)', 'function pickProducer');
    expect(close).toContain('if (producerTimer.current[field]) clearTimeout(producerTimer.current[field]);');
    expect(close).toContain('producerSeq.current[field] = (producerSeq.current[field] ?? 0) + 1;');
    expect(close).toContain('setProducerOpen((v) => ({ ...v, [field]: false }));');
    expect(close).toContain('setProducerLoading((v) => ({ ...v, [field]: false }));');
    expect(views.match(/closeProducer\(f\.name\);/g)).toHaveLength(2);
    // resetProducerSelector dot-1632 nguyên.
    expect(views).toContain('for (const k of Object.keys(producerSeq.current)) producerSeq.current[k] += 1;');
  });

  it('wiring (c): ghi chi tiết chỉ xóa ô/nạp lại panel khi identity còn nguyên', () => {
    // Mô hình identity: chuyển panel/gõ ô mới tạo object mới.
    const capturedDetail = { source: { Id: 'A' } };
    const capturedForm = { name: 'cũ' };
    expect({ source: { Id: 'B' } }).not.toBe(capturedDetail);
    expect({ ...capturedForm, name: 'mới' }).not.toBe(capturedForm);
    expect(capturedDetail).toBe(capturedDetail);

    expect(views.match(/const detailRef = useRef\(detail\);/g)).toHaveLength(1);
    expect(views).toContain('detailRef.current = detail;');
    expect(views.match(/const detailEditingIdRef = useRef\(detailEditingId\);/g)).toHaveLength(1);
    expect(views).toContain('detailEditingIdRef.current = detailEditingId;');

    const run = bodyOf(views, 'async function runDetailRowAction', 'async function submitDetailForm');
    expect(run.indexOf('const capturedDetail = detail;'))
      .toBeLessThan(run.indexOf('const ok = await runRowAction(a, detailRow);'));
    expect(run).toContain(
      'if (ok && detailRef.current === capturedDetail && detailFormRef.current === capturedForm) {',
    );
    expect(run).toContain(
      'if (capturedEditingId && String(detailRow[idField] ?? \'\') === capturedEditingId) {',
    );
    expect(run).toContain('if (detail?.source) await showDetail(detail.source);');

    const submit = bodyOf(views, 'async function submitDetailForm()', 'const actionVisible');
    expect(submit.indexOf('const capturedDetail = detail;'))
      .toBeLessThan(submit.indexOf('const data = await bffPost('));
    const guardIdx = submit.indexOf('if (detailRef.current === capturedDetail');
    expect(guardIdx).toBeGreaterThan(submit.indexOf('broadcastHerpMutation(cfg.submitAction);'));
    expect(submit).toContain('&& detailFormRef.current === capturedForm');
    expect(submit).toContain('&& detailEditingIdRef.current === capturedEditingId) {');
    expect(submit.indexOf('setDetailForm({});', guardIdx)).toBeGreaterThan(guardIdx);
    expect(submit).toContain('await showDetail(detail.source);');
    // Payload vẫn dựng từ ô/dòng đang sửa lúc bấm như cũ.
    expect(submit).toContain('buildDetailFormPayload(cfg, detailForm, parentId, detailEditingId)');
  });

  it('pin dot-1877/1870/1862/1853/1843/1838/1831/1824/1813/1818 + dot1311 + exact13 nguyên', () => {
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
