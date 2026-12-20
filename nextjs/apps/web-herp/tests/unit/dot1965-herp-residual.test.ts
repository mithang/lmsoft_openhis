import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1965 (xếp chồng dot-1954 54b5d0fd7, base V2.2 544f734ca;
 * residual): YyQueryView sửa điều kiện tra cứu (ô text/select,
 * gõ/chọn nhà cung cấp QYBM) lúc search/detail đang chờ thì
 * kết quả/lỗi của bộ điều kiện cũ hiện dưới điều kiện mới —
 * querySeq dot-1818 chỉ chống dispatch chồng, chưa vô hiệu
 * pending khi sửa ô như StockSearch updateFilter. Nay
 * invalidatePendingQuery tăng querySeq + tắt loading khi sửa
 * lúc đang chờ (finally lần cũ bị guard), sửa khi không chờ
 * giữ lưới đã áp (applied đệm). Nhãn raw nút sắp xếp
 * UsersClient "Account:" -> "Tài khoản:". Không
 * DeliveryOfReturn write, productCode dot-1310, Shell/HO71,
 * jssj, gõ tay pdh; pin productSeq += 1 = 5, optionsSeq += 1
 * = 2, numberSeq/optionsPending, stockSeq, configSeq/
 * pagedSeq, appliedKeyword/uploadSeq, keywordRef, usersSeq,
 * appliedSearch/submitBusy dot-1929, loadSeq/detailSeq/
 * querySeq, dot1311, exact13 dot1686, busy đăng nhập/đăng
 * xuất dot-1954 nguyên. Param chi tiết row[param] exact.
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

describe('dot-1965 Herp residual vô hiệu pending YY khi sửa điều kiện + nhãn raw', () => {
  it('mô hình: sửa lúc chờ bỏ kết quả cũ, sửa lúc rảnh giữ lưới đã áp, tra mới vẫn áp', () => {
    // Mô hình đúng cơ chế querySeq + loading khóa wiring dưới.
    let seq = 0;
    let loading = false;
    let rows: string | null = null;
    let error = '';
    const dispatch = () => { loading = true; return ++seq; };
    const settle = (s: number, data: string) => {
      if (s !== seq) return;
      rows = data;
      if (s === seq) loading = false;
    };
    const fail = (s: number, msg: string) => {
      if (s !== seq) return;
      error = msg;
      if (s === seq) loading = false;
    };
    const invalidatePendingQuery = () => {
      if (loading) { seq += 1; loading = false; }
    };
    // Tra điều kiện A đang chờ, sửa ô -> A về muộn bị bỏ,
    // loading tắt ngay để tra lại được, lưới cũ không bị xóa.
    rows = 'lưới đã áp trước';
    const a = dispatch();
    invalidatePendingQuery();
    expect(loading).toBe(false);
    settle(a, 'kết quả A cũ');
    expect(rows).toBe('lưới đã áp trước');
    // Lỗi detail cũ sau khi sửa điều kiện cũng không hiện ma.
    const d = dispatch();
    invalidatePendingQuery();
    fail(d, 'lỗi chi tiết cũ');
    expect(error).toBe('');
    // Sửa khi không chờ: không vô hiệu, lưới đã áp giữ nguyên.
    const before = seq;
    invalidatePendingQuery();
    expect(seq).toBe(before);
    // Tra mới sau sửa vẫn áp bình thường, finally tắt loading.
    const b = dispatch();
    settle(b, 'kết quả B mới');
    expect(rows).toBe('kết quả B mới');
    expect(loading).toBe(false);
  });

  it('wiring YyQueryView: mọi đường sửa điều kiện qua invalidatePendingQuery', () => {
    const inv = bodyOf(yy, 'function invalidatePendingQuery() {', 'function updateValue');
    expect(inv).toContain('if (loading) {');
    expect(inv).toContain('querySeq.current += 1;');
    expect(inv).toContain('setLoading(false);');
    // Ô text/select qua updateValue (functional setValues).
    const upd = bodyOf(yy, 'function updateValue(name: string, next: string) {', 'function resetSupplier');
    expect(upd.indexOf('invalidatePendingQuery();')).toBeLessThan(
      upd.indexOf('setValues((v) => ({ ...v, [name]: next }));'),
    );
    expect(yy.match(/onChange=\{\(e\) => updateValue\(f\.name, e\.target\.value\)\}/g)).toHaveLength(2);
    expect(yy).not.toContain('setValues({ ...values, [f.name]: e.target.value })');
    // Gõ/chọn nhà cung cấp cũng là sửa điều kiện QYBM.
    const onText = bodyOf(yy, 'function onSupplierText(next: string) {', 'function pickSupplier');
    expect(onText.indexOf('invalidatePendingQuery();')).toBeLessThan(
      onText.indexOf('setSupplierText(next);'),
    );
    const pick = bodyOf(yy, 'function pickSupplier(option: YySupplierOption) {', 'async function search()');
    expect(pick.indexOf('invalidatePendingQuery();')).toBeLessThan(
      pick.indexOf('setSupplierText(option.name);'),
    );
    // querySeq dot-1818 nguyên: 2 dispatch, 4 guard, 2 finally,
    // đóng panel 1 điểm, param chi tiết exact không case-fold.
    expect(yy.match(/const querySeq = useRef\(0\);/g)).toHaveLength(1);
    expect(yy.match(/const seq = \+\+querySeq\.current;/g)).toHaveLength(2);
    expect(yy.match(/if \(seq !== querySeq\.current\) return;/g)).toHaveLength(4);
    expect(yy.match(/if \(seq === querySeq\.current\) setLoading\(false\);/g)).toHaveLength(2);
    expect(yy.match(
      /querySeq\.current \+= 1; setLoading\(false\); setDetail\(null\);/g,
    )).toHaveLength(1);
    expect(yy).toContain("const value = String(row[param] ?? '').trim();");
  });

  it('nhãn raw UsersClient: nút sắp xếp tiếng Việt, sort Account exact nguyên', () => {
    expect(users).toContain("Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}");
    expect(users).not.toContain('Account: {order');
    expect(users).toContain("sort: 'Account',");
  });

  it('pin dot-1954/1947/1937/1929/1922/1916/1887 + dot1311 + exact13 nguyên', () => {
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
    expect(sys.match(/const \[appliedKeyword, setAppliedKeyword\]/g)).toHaveLength(1);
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
    expect(login.match(/const submitBusyRef = useRef\(false\);/g)).toHaveLength(1);
    expect(logout.match(/const logoutBusyRef = useRef\(false\);/g)).toHaveLength(1);
    // Fix-forward residual verify dot-1954: guard/claim phải
    // tồn tại (> -1) và đúng thứ tự, không chỉ so indexOf.
    const loginGuard = login.indexOf('if (submitBusyRef.current) return;');
    const loginValidate = login.indexOf("if (!username.trim())");
    const loginClaim = login.indexOf('submitBusyRef.current = true;');
    const loginFetch = login.indexOf("fetch('/api/auth/login'");
    expect(loginGuard).toBeGreaterThan(-1);
    expect(loginGuard).toBeLessThan(loginValidate);
    expect(loginClaim).toBeGreaterThan(loginValidate);
    expect(loginClaim).toBeLessThan(loginFetch);
    const logoutGuard = logout.indexOf('if (logoutBusyRef.current) return;');
    const logoutClaim = logout.indexOf('logoutBusyRef.current = true;');
    const logoutFetch = logout.indexOf("fetch('/api/auth/logout'");
    expect(logoutGuard).toBeGreaterThan(-1);
    expect(logoutGuard).toBeLessThan(logoutClaim);
    expect(logoutClaim).toBeLessThan(logoutFetch);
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
