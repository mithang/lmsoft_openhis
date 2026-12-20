import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1937 (xếp chồng dot-1929 6dcc4d7c0, base V2.2 544f734ca;
 * verify-1929 PASS xuất hiện trước commit, không fix-forward
 * bắt buộc; residual dot-1929): runRowAction/submitDetailForm/ChungTu
 * submit/HerpSysConfig save chưa busy chống bấm đúp (busy state
 * khóa nút chưa đủ với click/Enter xếp hàng trước khi render),
 * ChungTu/HerpSysConfig chưa identity khi sửa ô lúc chờ POST
 * (thành công reset/msg cạnh ô mới, lỗi cũ hiện ma). Nay mỗi
 * đường ghi có busy ref claim đồng bộ trước POST + nút
 * disabled tương ứng, lần gửi thứ hai bị chặn ngay ở đầu hàm
 * (không confirm/prompt/validate đè notice/lỗi lần đang chờ);
 * ChungTu chụp identity header/lines/mode chỉ reset/báo lỗi
 * khi còn nguyên, HerpSysConfig chụp code/value chỉ hiện
 * msg/lỗi khi còn nguyên. Notice/broadcast/tải lại tươi nhất
 * (search/page, keywordRef, loadOptions) giữ nguyên; payload/
 * id exact, không case-fold. Không sửa DeliveryOfReturn write,
 * productCode dot-1310, Shell/HO71, gõ tay pdh, jssj; pin
 * productSeq += 1 = 5, optionsSeq += 1 = 2, numberSeq/
 * optionsPending, stockSeq, configSeq/pagedSeq, appliedKeyword/
 * uploadSeq, keywordRef, usersSeq, appliedSearch/submitBusy
 * dot-1929, loadSeq, detailSeq, querySeq, dot1311, exact13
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

describe('dot-1937 Herp residual busy + identity các đường ghi còn lại', () => {
  it('mô hình: busy ref chặn gửi trùng, identity đổi thì giữ ô mới', () => {
    // Ref claim đồng bộ: lần gửi thứ hai bị chặn trước POST,
    // finally mở khóa thì gửi tiếp được.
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

    // Identity object (ChungTu header/lines): sửa ô/thêm dòng
    // tạo object mới nên không reset/báo lỗi; còn nguyên thì áp.
    const capturedHeader = { pdh: 'RK001' };
    const capturedLines = [{ wzmc: 'a' }];
    expect({ ...capturedHeader, pdh: 'RK002' }).not.toBe(capturedHeader);
    expect([...capturedLines, { wzmc: 'b' }]).not.toBe(capturedLines);
    expect(capturedHeader).toBe(capturedHeader);
    // Identity chuỗi (SysConfig code/value): sửa ô/bấm dòng
    // khác đổi giá trị nên msg/lỗi cũ bị bỏ; gõ lại đúng cũ thì áp.
    const capturedCode: string = 'CODE_A';
    const capturedValue: string = '1';
    expect('CODE_B' === capturedCode && capturedValue === capturedValue).toBe(false);
    expect(capturedCode === capturedCode && '2' === capturedValue).toBe(false);
    expect(capturedCode === capturedCode && capturedValue === capturedValue).toBe(true);
  });

  it('wiring HerpViews: rowAction/detailSubmit busy ref + nút disabled', () => {
    expect(views.match(/const \[rowActionBusy, setRowActionBusy\] = useState\(false\);/g)).toHaveLength(1);
    expect(views.match(/const rowActionBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(views.match(/const \[detailSubmitBusy, setDetailSubmitBusy\] = useState\(false\);/g)).toHaveLength(1);
    expect(views.match(/const detailSubmitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    const run = bodyOf(views, 'async function runRowAction', 'async function runDetailRowAction');
    // Chặn ở đầu hàm trước confirm/prompt, claim ngay trước try/POST.
    expect(run.indexOf('if (rowActionBusyRef.current) return false;'))
      .toBeLessThan(run.indexOf('if (confirmMessage && !window.confirm(confirmMessage)) return false;'));
    expect(run).toContain('rowActionBusyRef.current = true;\n    setRowActionBusy(true);');
    expect(run.indexOf('rowActionBusyRef.current = true;'))
      .toBeLessThan(run.indexOf('await bffPost(a.action, payload)'));
    expect(run).toContain('rowActionBusyRef.current = false;\n      setRowActionBusy(false);');
    // Notice/broadcast/tải lại tươi nhất nguyên.
    expect(run).toContain('setNotice(ackMessage(data, a.successMessage));');
    expect(run).toContain('const search = searchRef.current;\n      const page = pageRef.current;');
    expect(run).toContain('await load(page, search);');
    const detail = bodyOf(views, 'async function submitDetailForm()', 'const actionVisible');
    expect(detail.indexOf('if (detailSubmitBusyRef.current) return;'))
      .toBeLessThan(detail.indexOf('const invalid = validateDetailForm(cfg, detailForm, parentId);'));
    expect(detail).toContain('detailSubmitBusyRef.current = true;\n    setDetailSubmitBusy(true);');
    expect(detail.indexOf('detailSubmitBusyRef.current = true;'))
      .toBeLessThan(detail.indexOf('const data = await bffPost('));
    expect(detail).toContain('detailSubmitBusyRef.current = false;\n      setDetailSubmitBusy(false);');
    // Identity chi tiết dot-1887/1922 + notice/broadcast nguyên.
    expect(detail.match(/detailRef\.current === capturedDetail/g)).toHaveLength(2);
    expect(detail).toContain('broadcastHerpMutation(cfg.submitAction);');
    // Nút: toolbar/dòng/xóa/chi tiết khóa rowActionBusy,
    // Xác nhận form chi tiết khóa detailSubmitBusy.
    expect(views.match(/disabled=\{rowActionBusy\}/g)).toHaveLength(4);
    expect(views).toContain('<button type="submit" className={btnCls} disabled={detailSubmitBusy}>Xác nhận</button>');
  });

  it('wiring ChungTu: submitBusyRef + identity header/lines/mode reset/lỗi', () => {
    expect(form.match(/const submitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(form).toContain('const headerRef = useRef(header);\n  headerRef.current = header;');
    expect(form).toContain('const linesRef = useRef(lines);\n  linesRef.current = lines;');
    expect(form).toContain('const modeRef = useRef(mode);\n  modeRef.current = mode;');
    const submit = bodyOf(form, "async function submit(kind: 'save' | 'temp')", 'const total = chungTuTotal(lines);');
    // Chặn ở đầu trước validate/confirm, claim sau confirm trước POST.
    expect(submit.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(submit.indexOf('const { payload, errors } = buildChungTuPayload(mode, header, lines);'));
    expect(submit.indexOf('if (!window.confirm('))
      .toBeLessThan(submit.indexOf('submitBusyRef.current = true;'));
    expect(submit.indexOf('submitBusyRef.current = true;'))
      .toBeLessThan(submit.indexOf('await bffPost(action,'));
    // Reset + lỗi cùng triple identity guard, không vô điều kiện.
    expect(submit.match(/headerRef\.current === capturedHeader/g)).toHaveLength(2);
    expect(submit.match(/linesRef\.current === capturedLines/g)).toHaveLength(2);
    expect(submit.match(/modeRef\.current === capturedMode/g)).toHaveLength(2);
    expect(submit).not.toContain(');\n      setHeader({ pdh: \'\', deliveryNo: \'\', crkfs: header.crkfs, partnerId: \'\' });');
    expect(submit).not.toContain('} catch (e) {\n      setError(');
    // Notice + nạp lại danh mục + mở khóa finally nguyên.
    expect(submit).toContain('Đã lưu chứng từ ${header.pdh.trim()} — chờ duyệt ở Duyệt chứng từ.');
    expect(submit).toContain('submitBusyRef.current = false;\n      setBusy(false);');
    expect(submit).toContain('if (reloadOptions) void loadOptions(mode);');
    // Sinh số xếp hàng lúc đang lưu bị chặn; nút lưu vẫn disabled busy.
    const gen = bodyOf(form, 'async function generateNumber()', 'async function searchProduct');
    expect(gen.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(gen.indexOf('const seq = ++numberSeq.current;'));
    expect(form.match(/disabled=\{busy\} onClick=\{\(\) => void submit\(/g)).toHaveLength(2);
  });

  it('wiring HerpSysConfig: saveBusyRef + identity code/value msg/lỗi, reload tươi nguyên', () => {
    expect(sys.match(/const saveBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(sys).toContain('const codeRef = useRef(code);\n  codeRef.current = code;');
    expect(sys).toContain('const valueRef = useRef(value);\n  valueRef.current = value;');
    const save = bodyOf(sys, 'onSubmit={async (e) => {', '{msg ? (');
    expect(save).toContain('if (saveBusyRef.current) return;');
    expect(save.indexOf('if (saveBusyRef.current) return;'))
      .toBeLessThan(save.indexOf("if (!window.confirm('Lưu cấu hình?"));
    expect(save.indexOf('saveBusyRef.current = true;'))
      .toBeLessThan(save.indexOf("const res = await fetch('/api/he-thong', {"));
    // Pin dot-1831 adjacency configSeq/setBusy nguyên.
    expect(save).toContain('configSeq.current += 1;\n            setBusy(true);');
    // Msg + lỗi cùng identity guard, không hiện vô điều kiện.
    expect(save.match(/codeRef\.current === capturedCode && valueRef\.current === capturedValue/g))
      .toHaveLength(2);
    expect(save).not.toContain("throw new Error(json?.error || `máy chủ trả HTTP ${res.status}`);\n              setMsg(");
    expect(save).not.toContain("} catch (err) {\n              setError(");
    // Tải lại theo keyword tươi nhất + payload exact + mở khóa nguyên.
    expect(save).toContain('void load(keywordRef.current);');
    expect(save).toContain('body: JSON.stringify({ code, value }),');
    expect(save).toContain('saveBusyRef.current = false;\n              setBusy(false);');
    expect(sys).toContain('<button className={btnCls} type="submit" disabled={busy}>');
  });

  it('pin dot-1929/1922/1916/1887/1870/1862/1853/1843/1831/1824/1813/1818 + dot1311 + exact13 nguyên', () => {
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5);
    expect(form.match(/optionsSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).not.toContain('DeliveryOfReturn');
    expect(stock.match(/const stockSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const keywordRef = useRef\(keyword\);/g)).toHaveLength(1);
    expect(sys.match(/void load\(keyword\)/g)).toHaveLength(2);
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/configSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys).toContain('disabled={loading || data.page <= 1}');
    expect(upload.match(/const uploadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(users.match(/if \(seq !== usersSeq\.current\) return;/g)).toHaveLength(2);
    expect(views.match(/setAppliedSearch\(/g)).toHaveLength(1);
    expect(views.match(/void load\(p, appliedSearch\);/g)).toHaveLength(2);
    expect(views.match(/const \[submitBusy, setSubmitBusy\] = useState\(false\);/g)).toHaveLength(1);
    expect(views.match(/const submitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(views).toContain('<button type="submit" className={btnCls} disabled={submitBusy}>Lưu</button>');
    expect(views.match(/const loadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/loadSeq\.current \+= 1;/g)).toHaveLength(3);
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(views.match(/await load\(page, search\);/g)).toHaveLength(2);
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
