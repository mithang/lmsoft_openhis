import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1947 (xếp chồng dot-1937 7c8fecfcc, base V2.2 544f734ca;
 * residual dot-1937): ba đường ghi HerpViews (submitForm/
 * runRowAction/submitDetailForm) mới chống trùng cùng một
 * đường, vẫn POST song song với nhau được (hai ghi cùng bản
 * ghi, notice/lỗi/tải lại đè nhau), và submitForm kiểm busy
 * sau validate nên lần bấm thứ hai lúc chờ POST vẫn setError
 * đè lần đang chờ. HerpUpload bấm đúp xếp hàng thì hai POST
 * cùng file (uploadSeq chỉ bỏ hiển thị lần cũ), ChungTu Sinh
 * số bấm đúp thì hai GET cấp số (numberSeq chỉ bỏ hiển thị).
 * Nay HerpViews khóa chéo ba busy ref ở đầu mỗi đường ghi +
 * submitForm chặn trước validate, HerpUpload/ChungTu thêm
 * busy ref claim đồng bộ (đổi file/đổi mode/lưu vô hiệu lần
 * đang chờ thì mở lại ref, finally lần cũ không mở khóa lần
 * mới). Notice/broadcast/tải lại tươi nhất, identity
 * dot-1887/1922/1929/1937, payload/id exact không case-fold
 * nguyên. Không DeliveryOfReturn write, productCode dot-1310,
 * Shell/HO71, nav het-han, jssj, gõ tay pdh; pin productSeq
 * += 1 = 5, optionsSeq += 1 = 2, numberSeq/optionsPending,
 * stockSeq, configSeq/pagedSeq, appliedKeyword/uploadSeq,
 * keywordRef, usersSeq, appliedSearch/submitBusy dot-1929,
 * loadSeq/detailSeq/querySeq, dot1311, exact13 dot1686 nguyên.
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

describe('dot-1947 Herp residual khóa chéo đường ghi + busy upload/sinh số', () => {
  it('mô hình: khóa chéo ba đường ghi, busy ref mở lại đúng lần', () => {
    // Ba ref dùng chung: một đường đang chờ thì hai đường kia
    // bị chặn ở đầu hàm; mở khóa xong gửi tiếp được.
    const refs = { submit: { current: false }, row: { current: false }, detail: { current: false } };
    const canSubmit = () => !refs.submit.current && !refs.row.current && !refs.detail.current;
    const canRow = () => !refs.row.current && !refs.submit.current && !refs.detail.current;
    const canDetail = () => !refs.detail.current && !refs.submit.current && !refs.row.current;
    expect([canSubmit(), canRow(), canDetail()]).toEqual([true, true, true]);
    refs.submit.current = true;
    expect([canSubmit(), canRow(), canDetail()]).toEqual([false, false, false]);
    refs.submit.current = false;
    refs.row.current = true;
    expect([canSubmit(), canRow(), canDetail()]).toEqual([false, false, false]);
    refs.row.current = false;
    expect([canSubmit(), canRow(), canDetail()]).toEqual([true, true, true]);
    // Busy ref + seq: lần cũ về muộn (seq lệch) không mở khóa
    // lần mới; vô hiệu lần đang chờ thì mở lại ngay.
    const busyRef = { current: false };
    let seq = 0;
    const dispatch = () => {
      if (busyRef.current) return false;
      seq += 1;
      busyRef.current = true;
      return true;
    };
    expect(dispatch()).toBe(true);
    expect(dispatch()).toBe(false);
    seq += 1; // đổi file/mode/lưu vô hiệu lần đang chờ
    busyRef.current = false;
    expect(dispatch()).toBe(true);
    const staleSeq = seq - 2;
    if (staleSeq === seq) busyRef.current = false;
    expect(busyRef.current).toBe(true);
    if (seq === seq) busyRef.current = false;
    expect(dispatch()).toBe(true);
  });

  it('wiring HerpViews: khóa chéo submit/row/detail + submitForm chặn trước validate', () => {
    const run = bodyOf(views, 'async function runRowAction', 'async function runDetailRowAction');
    // Giữ nguyên chặn cùng đường dot-1937, thêm khóa chéo ngay
    // sau, trước confirm/prompt/POST.
    expect(run).toContain('if (rowActionBusyRef.current) return false;');
    expect(run.indexOf('if (submitBusyRef.current || detailSubmitBusyRef.current) return false;'))
      .toBeGreaterThan(run.indexOf('if (rowActionBusyRef.current) return false;'));
    expect(run.indexOf('if (submitBusyRef.current || detailSubmitBusyRef.current) return false;'))
      .toBeLessThan(run.indexOf('if (confirmMessage && !window.confirm(confirmMessage)) return false;'));
    const detail = bodyOf(views, 'async function submitDetailForm()', 'const actionVisible');
    expect(detail).toContain('if (detailSubmitBusyRef.current) return;');
    expect(detail.indexOf('if (submitBusyRef.current || rowActionBusyRef.current) return;'))
      .toBeLessThan(detail.indexOf('const invalid = validateDetailForm(cfg, detailForm, parentId);'));
    const submit = bodyOf(views, 'async function submitForm()', 'async function showDetail');
    // Chặn ở đầu hàm trước vòng validate required/number và
    // trước kiểm cây tick — lần bấm thứ hai không setError đè.
    expect(submit.indexOf(
      'if (submitBusyRef.current || rowActionBusyRef.current || detailSubmitBusyRef.current) return;',
    )).toBeLessThan(submit.indexOf('for (const f of config.formFields ?? []) {'));
    expect(submit.indexOf(
      'if (submitBusyRef.current || rowActionBusyRef.current || detailSubmitBusyRef.current) return;',
    )).toBeLessThan(submit.indexOf('const notReady = checkTreesNotReady('));
    // Claim/identity/notice/broadcast/tải lại tươi nhất nguyên.
    expect(submit).toContain('submitBusyRef.current = true;\n    setSubmitBusy(true);');
    expect(submit).toContain('broadcastHerpMutation(config.submitAction);');
    expect(submit).toContain('await load(page, search);');
    expect(detail.match(/detailRef\.current === capturedDetail/g)).toHaveLength(2);
    expect(run).toContain('setNotice(ackMessage(data, a.successMessage));');
    // Nút disabled theo từng đường như dot-1929/1937 nguyên.
    expect(views.match(/disabled=\{rowActionBusy\}/g)).toHaveLength(4);
    expect(views).toContain('<button type="submit" className={btnCls} disabled={submitBusy}>Lưu</button>');
    expect(views).toContain('<button type="submit" className={btnCls} disabled={detailSubmitBusy}>Xác nhận</button>');
  });

  it('wiring HerpUpload: uploadBusyRef chặn POST trùng, đổi file mở lại', () => {
    expect(upload.match(/const uploadBusyRef = useRef\(false\);/g)).toHaveLength(1);
    const submit = bodyOf(upload, 'async function submit()', 'return (');
    // Chặn ở đầu trước validate file/seq/POST, claim trước fetch.
    expect(submit.indexOf('if (uploadBusyRef.current) return;'))
      .toBeLessThan(submit.indexOf("setError('Vui lòng chọn tập tin để tải lên.');"));
    expect(submit.indexOf('uploadBusyRef.current = true;'))
      .toBeLessThan(submit.indexOf("const res = await fetch('/api/herp/upload'"));
    // Finally chỉ lần mới nhất mở khóa; identity path/lỗi nguyên.
    expect(submit).toContain('if (seq === uploadSeq.current) uploadBusyRef.current = false;');
    expect(submit).toContain('if (seq === uploadSeq.current) setBusy(false);');
    expect(submit).toContain('form.append(\'file\', submittedFile);');
    expect(submit).toContain('form.append(\'kind\', kind);');
    // Đổi file: vô hiệu lần cũ + mở ref cho file mới như dot-1916.
    const onChange = bodyOf(upload, 'onChange={(e) => {', 'className="min-h-[44px] text-sm text-slate-800"');
    expect(onChange).toContain('uploadSeq.current += 1;\n            uploadBusyRef.current = false;');
    expect(onChange).toContain('setBusy(false);');
  });

  it('wiring ChungTu: numberBusyRef chặn sinh số trùng, đổi mode/lưu mở lại', () => {
    expect(form.match(/const numberBusyRef = useRef\(false\);/g)).toHaveLength(1);
    const gen = bodyOf(form, 'async function generateNumber()', 'async function searchProduct');
    // Sau chặn lúc đang lưu dot-1937, trước dispatch numberSeq/GET.
    expect(gen.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(gen.indexOf('if (numberBusyRef.current) return;'));
    expect(gen.indexOf('if (numberBusyRef.current) return;'))
      .toBeLessThan(gen.indexOf('const seq = ++numberSeq.current;'));
    expect(gen.indexOf('numberBusyRef.current = true;'))
      .toBeLessThan(gen.indexOf('await bffGet(CHUNG_TU_NUMBER_ACTION[mode])'));
    expect(gen).toContain('if (seq === numberSeq.current) numberBusyRef.current = false;');
    expect(gen).toContain('if (seq === numberSeq.current) setBusy(false);');
    // Hai điểm vô hiệu numberSeq (đổi mode + lưu) đều mở ref để
    // finally seq lệch không kẹt khóa sinh số.
    expect(form.match(/numberSeq\.current \+= 1;\n    numberBusyRef\.current = false;/g)).toHaveLength(2);
    // Đổi mode xếp hàng lúc đang lưu bị chặn ở đầu switchMode,
    // trước khi vô hiệu search/sinh số/reset form.
    const sw = bodyOf(form, 'function switchMode(m: ChungTuMode)', 'async function generateNumber()');
    expect(sw.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(sw.indexOf('productSeq.current += 1;'));
    expect(sw.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(sw.indexOf('setBusy(false);'));
    // Identity submit dot-1937 + nút lưu nguyên.
    const submit = bodyOf(form, "async function submit(kind: 'save' | 'temp')", 'const total = chungTuTotal(lines);');
    expect(submit.match(/headerRef\.current === capturedHeader/g)).toHaveLength(2);
    expect(form.match(/disabled=\{busy\} onClick=\{\(\) => void submit\(/g)).toHaveLength(2);
  });

  it('pin dot-1937/1929/1922/1916/1887/1870/1862/1853 + dot1311 + exact13 nguyên', () => {
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5);
    expect(form.match(/optionsSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).not.toContain('DeliveryOfReturn');
    expect(stock.match(/const stockSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const keywordRef = useRef\(keyword\);/g)).toHaveLength(1);
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/configSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(upload.match(/const uploadSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(upload.match(/uploadSeq\.current \+= 1;/g)).toHaveLength(1);
    expect(users.match(/if \(seq !== usersSeq\.current\) return;/g)).toHaveLength(2);
    expect(views.match(/setAppliedSearch\(/g)).toHaveLength(1);
    expect(views.match(/void load\(p, appliedSearch\);/g)).toHaveLength(2);
    expect(views.match(/const submitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(views.match(/const rowActionBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(views.match(/const detailSubmitBusyRef = useRef\(false\);/g)).toHaveLength(1);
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
