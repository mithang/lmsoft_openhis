import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1954 (xếp chồng dot-1947 22518f251, base V2.2 544f734ca;
 * residual dot-1947): runDetailRowAction mở khóa rowAction ở
 * finally của runRowAction trước khi showDetail tải lại panel
 * nên đường ghi khác POST song song trên panel/dòng cũ lúc
 * đang tải lại rồi bị showDetail xóa ô/đè panel (submitDetail
 * Form đã giữ khóa qua showDetail). LoginForm/LogoutButton
 * chưa busy ref: AppButton loading chỉ khóa nút sau render,
 * Enter lặp/bấm đúp xếp hàng vẫn hai POST đăng nhập (sai mật
 * khẩu đếm hai lần khóa tài khoản) / hai POST đăng xuất + hai
 * lần push/refresh. Nay giữ khóa rowAction qua showDetail
 * (claim lại đồng bộ trong continuation, finally mở lại),
 * LoginForm/LogoutButton thêm busy ref claim đồng bộ — kiến
 * trúc đăng nhập/đăng xuất nguyên: cùng endpoint, payload
 * {username, password} exact, validate dot-321, điều hướng
 * next/refresh, liên kết SSO, /login + refresh không đổi.
 * Không DeliveryOfReturn write, productCode dot-1310,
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
const login = read('src/components/LoginForm.tsx');
const logout = read('src/components/LogoutButton.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');

const bodyOf = (src: string, start: string, end: string) => {
  const i = src.indexOf(start);
  expect(i).toBeGreaterThan(-1);
  const j = src.indexOf(end, i);
  expect(j).toBeGreaterThan(i);
  return src.slice(i, j);
};

describe('dot-1954 Herp residual giữ khóa tải lại panel + busy đăng nhập/đăng xuất', () => {
  it('mô hình: khóa giữ qua tải lại panel, busy ref chặn lần hai', () => {
    // Ghi xong tải lại panel: khóa còn giữ trong lúc tải lại
    // nên đường ghi khác bị chặn; tải lại xong mới gửi tiếp.
    const rowRef = { current: false };
    const canWrite = () => !rowRef.current;
    rowRef.current = true; // POST ghi
    expect(canWrite()).toBe(false);
    // finally của lần ghi mở khóa, continuation claim lại ngay
    // đồng bộ trước khi await tải lại — không khe chen giữa.
    rowRef.current = false;
    rowRef.current = true;
    expect(canWrite()).toBe(false);
    rowRef.current = false; // finally sau tải lại
    expect(canWrite()).toBe(true);
    // Busy ref đăng nhập/đăng xuất: lần hai xếp hàng bị chặn,
    // finally mở lại để thử lại sau lỗi.
    const busyRef = { current: false };
    const dispatch = () => {
      if (busyRef.current) return false;
      busyRef.current = true;
      return true;
    };
    expect(dispatch()).toBe(true);
    expect(dispatch()).toBe(false);
    busyRef.current = false;
    expect(dispatch()).toBe(true);
  });

  it('wiring HerpViews: runDetailRowAction giữ khóa rowAction qua showDetail', () => {
    const run = bodyOf(views, 'async function runDetailRowAction', 'async function submitDetailForm');
    // Identity dot-1887 + xóa ô dot-1614 + tải lại dot-1311 nguyên.
    expect(run).toContain('const ok = await runRowAction(a, detailRow);');
    expect(run).toContain('if (ok && detailRef.current === capturedDetail && detailFormRef.current === capturedForm) {');
    expect(run).toContain('if (detail?.source) await showDetail(detail.source);');
    // Claim lại sau identity/xóa ô, trước showDetail; finally mở lại.
    expect(run.indexOf('rowActionBusyRef.current = true;'))
      .toBeGreaterThan(run.indexOf('setDetailEditingId(\'\');'));
    expect(run.indexOf('rowActionBusyRef.current = true;\n      setRowActionBusy(true);'))
      .toBeLessThan(run.indexOf('if (detail?.source) await showDetail(detail.source);'));
    expect(run).toContain(
      '} finally {\n        rowActionBusyRef.current = false;\n        setRowActionBusy(false);\n      }',
    );
    // Khóa chéo dot-1947 + nút disabled từng đường nguyên.
    expect(views).toContain('if (submitBusyRef.current || detailSubmitBusyRef.current) return false;');
    expect(views.match(/disabled=\{rowActionBusy\}/g)).toHaveLength(4);
    expect(views).toContain('<button type="submit" className={btnCls} disabled={submitBusy}>Lưu</button>');
    expect(views).toContain('<button type="submit" className={btnCls} disabled={detailSubmitBusy}>Xác nhận</button>');
  });

  it('wiring LoginForm: submitBusyRef chặn POST trùng, kiến trúc nguyên', () => {
    expect(login.match(/const submitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    const submit = bodyOf(login, 'async function onSubmit', 'return (');
    // Chặn đầu hàm trước validate dot-321; claim sau validate,
    // trước fetch; finally mở lại.
    expect(submit.indexOf('if (submitBusyRef.current) return;'))
      .toBeLessThan(submit.indexOf("if (!username.trim()) { setError('Vui lòng nhập tên đăng nhập'); return; }"));
    expect(submit.indexOf('submitBusyRef.current = true;'))
      .toBeLessThan(submit.indexOf("const res = await fetch('/api/auth/login'"));
    expect(submit).toContain('submitBusyRef.current = false;\n      setLoading(false);');
    // Endpoint/payload exact/điều hướng/liên kết SSO nguyên.
    expect(login).toContain("body: JSON.stringify({ username, password }),");
    expect(login).toContain("router.push(searchParams.get('next') ?? '/');");
    expect(login).toContain('router.refresh();');
    expect(login).toContain('href={`${SSO_URL}/Login/Index`}');
    expect(login).toContain('<AppButton type="submit" loading={loading}>');
  });

  it('wiring LogoutButton: logoutBusyRef + loading, endpoint/điều hướng nguyên', () => {
    expect(logout.match(/const logoutBusyRef = useRef\(false\);/g)).toHaveLength(1);
    const fn = bodyOf(logout, 'async function logout()', 'return <AppButton');
    expect(fn.indexOf('if (logoutBusyRef.current) return;'))
      .toBeLessThan(fn.indexOf("await fetch('/api/auth/logout', { method: 'POST' });"));
    expect(fn.indexOf('logoutBusyRef.current = true;'))
      .toBeLessThan(fn.indexOf("await fetch('/api/auth/logout', { method: 'POST' });"));
    expect(fn).toContain('logoutBusyRef.current = false;\n      setLoading(false);');
    expect(fn).toContain("router.push('/login');");
    expect(fn).toContain('router.refresh();');
    expect(logout).toContain('<AppButton variant="secondary" loading={loading} onClick={logout}>Đăng xuất</AppButton>');
  });

  it('pin dot-1947/1937/1929/1922/1916/1887/1870/1862/1853 + dot1311 + exact13 nguyên', () => {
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
