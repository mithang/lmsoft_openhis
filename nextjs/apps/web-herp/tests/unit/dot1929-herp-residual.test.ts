import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1929 (xếp chồng dot-1922 118dba18b, base V2.2 544f734ca;
 * verify-1922 PASS xuất hiện trước commit, không fix-forward
 * bắt buộc):
 * (a) HerpGridView phân trang dùng search đang gõ — sửa ô tìm
 * kiếm chưa bấm Tìm kiếm rồi Trang sau gọi load(2, searchMới)
 * nhảy trang 2 của bộ lọc mới bỏ qua trang 1, kể cả bộ lọc mới
 * bị guard submitSearch chặn (chưa chọn nhà cung cấp/khoảng
 * ngày) vẫn lọt qua đường phân trang. Nay appliedSearch chỉ
 * cập nhật khi load() dispatch (tìm kiếm/tải đầu auto-select/
 * refresh/tải lại sau ghi), phân trang dùng appliedSearch;
 * nút chuyển trang khóa khi loading như PagedGrid dot-1922
 * (Tìm kiếm trang 1 đang tải, total còn của lưới cũ, không
 * bấm Trang sau nhảy trang; loadSeq finally vẫn seq-guarded).
 * (b) submitForm không busy/identity — bấm đúp/Enter lặp POST
 * trùng; đóng form/mở bản ghi khác/gõ tiếp/tick cây thêm lúc
 * chờ POST thì thành công closeForm() đóng/xóa form mới, lỗi
 * hiện ma trên form mới. Nay submitBusyRef chặn đồng bộ lần
 * gửi thứ hai + nút Lưu disabled, chụp identity form/
 * editingId/checkTrees, chỉ closeForm/setError khi identity
 * còn nguyên (như chi tiết dot-1887/1922); notice/broadcast/
 * tải lại lưới theo search/page tươi nhất giữ nguyên.
 * Không sửa DeliveryOfReturn write, productCode dot-1310,
 * Shell/HO71, gõ tay pdh, jssj, payload/id case-fold; pin
 * productSeq += 1 = 5, optionsSeq += 1 = 2, numberSeq/
 * optionsPending dot-1853/1862, stockSeq dot-1843, configSeq/
 * pagedSeq dot-1831, appliedKeyword/uploadSeq dot-1916,
 * keywordRef dot-1870, usersSeq dot-1922, loadSeq dot-1824,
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
const users = read('src/app/nguoi-dung/UsersClient.tsx');

const bodyOf = (src: string, start: string, end: string) => {
  const i = src.indexOf(start);
  expect(i).toBeGreaterThan(-1);
  const j = src.indexOf(end, i);
  expect(j).toBeGreaterThan(i);
  return src.slice(i, j);
};

describe('dot-1929 Herp residual appliedSearch + submitForm identity/busy', () => {
  it('mô hình: applied không đổi khi gõ, busy chặn gửi trùng, identity đổi thì giữ form mới', () => {
    // (a) Gõ bộ lọc mới chưa Tìm kiếm: phân trang vẫn bộ lọc đã
    // áp; dispatch load trang 1 mới áp bộ lọc mới.
    let appliedSearch = { keyword: 'da-ap' };
    const typedSearch = { keyword: 'chua-ap' };
    expect([appliedSearch.keyword, 2]).toEqual(['da-ap', 2]);
    appliedSearch = typedSearch;
    expect([appliedSearch.keyword, 1]).toEqual(['chua-ap', 1]);
    // Đang tải trang 1: nút Trang sau khóa dù page < totalPages cũ.
    const loading = true;
    expect(loading || 1 >= 5).toBe(true);

    // (b) Ref busy đồng bộ: lần gửi thứ hai bị chặn trước POST.
    const busyRef = { current: false };
    const tryDispatch = () => {
      if (busyRef.current) return false;
      busyRef.current = true;
      return true;
    };
    expect(tryDispatch()).toBe(true);
    expect(tryDispatch()).toBe(false);
    busyRef.current = false;
    expect(tryDispatch()).toBe(true);

    // Identity: gõ tiếp/mở form khác/tick cây tạo object mới
    // nên không close/báo lỗi; còn nguyên identity thì đóng.
    const capturedForm = { name: 'cũ' };
    const capturedTrees = { kho: { checked: ['a'] } };
    expect({ ...capturedForm, name: 'mới' }).not.toBe(capturedForm);
    expect({ kho: { checked: ['a', 'b'] } }).not.toBe(capturedTrees);
    expect(capturedForm).toBe(capturedForm);
  });

  it('wiring appliedSearch: chỉ load() áp, phân trang dùng applied + khóa loading', () => {
    expect(views.match(/const \[appliedSearch, setAppliedSearch\] = useState<Record<string, string>>/g))
      .toHaveLength(1);
    // Đúng 1 điểm áp: trong load(), sau tăng loadSeq, trước fetch.
    expect(views.match(/setAppliedSearch\(/g)).toHaveLength(1);
    const load = bodyOf(views, 'const load = useCallback(', 'useEffect(() => {');
    expect(load.indexOf('const seq = ++loadSeq.current;'))
      .toBeLessThan(load.indexOf('setAppliedSearch(s);'));
    expect(load.indexOf('setAppliedSearch(s);'))
      .toBeLessThan(load.indexOf('const data = await bffGet(config.action, params);'));
    // Guard loadSeq dot-1824 + finally seq-guarded nguyên.
    expect(load.match(/if \(seq !== loadSeq\.current\) return;/g)).toHaveLength(2);
    expect(load).toContain('if (seq === loadSeq.current) setLoading(false);');
    // Phân trang: appliedSearch + khóa loading, không còn search gõ dở.
    expect(views).toContain('disabled={loading || page <= 1}');
    expect(views).toContain('disabled={loading || page >= totalPages}');
    expect(views).not.toContain('disabled={page <=');
    expect(views).not.toContain('disabled={page >=');
    expect(views.match(/void load\(p, appliedSearch\);/g)).toHaveLength(2);
    expect(views).not.toContain('void load(p, search);');
    // Tìm kiếm vẫn dispatch trang 1 theo search đang hiện (áp qua load).
    expect(views).toContain('setPage(1);\n    void load(1, search);');
  });

  it('wiring submitForm: busy ref chặn trùng + triple identity close/lỗi', () => {
    expect(views.match(/const \[submitBusy, setSubmitBusy\] = useState\(false\);/g)).toHaveLength(1);
    expect(views.match(/const submitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(views).toContain('editingIdRef.current = editingId;');
    expect(views).toContain('checkTreesRef.current = checkTrees;');
    const submit = bodyOf(views, 'async function submitForm()', 'async function showDetail');
    // Chặn trùng + chụp identity trước POST, khóa trước try.
    expect(submit.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(submit.indexOf('const data = await bffPost(config.submitAction, payload);'));
    expect(submit.indexOf('const capturedForm = form;'))
      .toBeLessThan(submit.indexOf('const data = await bffPost(config.submitAction, payload);'));
    expect(submit).toContain('submitBusyRef.current = true;\n    setSubmitBusy(true);');
    // Thành công: cùng triple guard bọc closeForm, không đóng vô điều kiện.
    expect(submit).toContain(
      'if (formRef.current === capturedForm\n        && editingIdRef.current === capturedEditingId\n        && checkTreesRef.current === capturedCheckTrees) {\n        closeForm();',
    );
    expect(submit).not.toContain('broadcastHerpMutation(config.submitAction);\n      closeForm();');
    // Lỗi: cùng triple guard bọc setError.
    const catchIdx = submit.indexOf('} catch (e) {');
    expect(catchIdx).toBeGreaterThan(-1);
    expect(submit.slice(catchIdx)).toContain(
      'if (formRef.current === capturedForm\n        && editingIdRef.current === capturedEditingId\n        && checkTreesRef.current === capturedCheckTrees) {\n        setError(friendlyErrorMessage(e, \'Lưu thất bại\'));',
    );
    expect(submit.slice(catchIdx)).not.toContain('} catch (e) {\n      setError(');
    // Finally mở khóa cả hai; nút Lưu disabled theo state.
    expect(submit).toContain('submitBusyRef.current = false;\n      setSubmitBusy(false);');
    expect(views).toContain('<button type="submit" className={btnCls} disabled={submitBusy}>Lưu</button>');
    // Payload/id exact + tải lại tươi nhất như cũ.
    expect(submit).toContain('if (editingId) payload.keyValue = editingId;');
    expect(submit).toContain('await load(page, search);');
  });

  it('pin dot-1922/1916/1887/1877/1870/1862/1853/1843/1831/1824/1813/1818 + dot1311 + exact13 nguyên', () => {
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
    expect(sys).toContain('disabled={loading || data.page <= 1}');
    expect(upload.match(/const uploadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(users.match(/const usersSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(users.match(/if \(seq !== usersSeq\.current\) return;/g)).toHaveLength(2);
    expect(views.match(/const loadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/await load\(page, search\);/g)).toHaveLength(2);
    expect(yy.match(/const querySeq = useRef\(0\);/g)).toHaveLength(1);
    expect(yy.match(/if \(seq !== querySeq\.current\) return;/g)).toHaveLength(4);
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
