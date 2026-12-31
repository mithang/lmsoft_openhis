import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { createLatestRequest } from '@/lib/latest-request';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1945 — residual BaseWeb, stacked dot-1938 (7376cbc4f),
 * base V2.2 (544f734ca). Verify dot-1938 CONDITIONAL, fix-
 * forward bắt buộc 3 điều kiện:
 * 1. Lưu trong lúc GetFormJson đang chờ: openEdit đổi
 *    editingId sang B đồng bộ nhưng form A vẫn mở + Lưu
 *    không khóa → entity A ghi vào B, submit còn invalidate
 *    response B. Nay openEdit xóa form/initialForm + khóa
 *    Lưu (editLoadingRef/state) tới khi dữ liệu B về.
 * 2. chooseType không invalidate editReq/checkReq → response
 *    sửa cũ hồi sinh form editingId='' (Lưu thành tạo trùng)
 *    sau đổi loại, panel checkbox dòng cũ vẫn lưu được.
 *    Nay chooseType invalidate cả hai + đóng panel.
 * 3. Completion submit/checkPanel (và runAction/deleteRow)
 *    load(page,keyword,search) params chụp cũ đè tìm kiếm
 *    mới trong lúc lưu. Nay reloadLatest dùng params của
 *    lần load mới nhất; bỏ chọn loại thì không nạp lại.
 * Residual gốc dot-1938 còn lại cùng vòng: runAction/
 * deleteRow double-click (nút không confirm POST hai lần,
 * nút confirm bấm lại hiện confirm lần hai) khóa đồng bộ
 * actionBusy chung + disabled; latest-wins cho client ngoài
 * BaseCrudClient (ServerPagedBrowse/UsersClient/
 * ChargeFeeBrowse — Enter submit khi nút loading vẫn lọt,
 * response/lỗi cũ ghi đè kết quả mới); ChargeItemYbblForm
 * nạp rows theo mã A rồi đổi ô mã B thì Lưu ghi tỉ lệ A
 * vào B (loadedCode identity + busyRef, StaffExport cùng
 * busyRef); LoginForm Enter double-submit đếm sai mật khẩu
 * hai lần vào khóa tài khoản (submittingRef).
 * Payload/mật khẩu không đổi (mật khẩu không trim,
 * createOnly không nạp), pin formFields=9, dot1366 exact
 * 28 + 4 ngoại lệ, trần/precision/đệm trắng giữ. Không mở
 * flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/sn onkeyup/zhxz/jzlx/ypcd/zt.
 * Test dot-1938 chỉ chặt hơn: editReq invalidate 2→3,
 * nút Lưu disabled thêm editLoading.
 */
const CLIENT = 'src/components/BaseCrudClient.tsx';

describe('dot-1945 fix-forward dot-1938 + double-click/latest-wins ngoài BaseCrudClient', () => {
  it('#1 mô phỏng: đang nạp sửa B thì Lưu bị khóa, form A không ghi vào B', async () => {
    const guard = createLatestRequest();
    let editingId = 'A';
    let form: { name: string } | null = { name: 'Bản ghi A' };
    let editLoading = false;
    const posts: { id: string; name: string }[] = [];
    const submit = () => {
      if (!form || editLoading) return;
      posts.push({ id: editingId, name: form.name });
    };
    let resolveB!: (v: string) => void;
    const reqB = new Promise<string>((res) => {
      resolveB = res;
    });
    const openEditB = async () => {
      const token = guard.begin();
      editLoading = true;
      form = null;
      editingId = 'B';
      const name = await reqB;
      if (!guard.isLatest(token)) return;
      editLoading = false;
      form = { name };
    };
    const p = openEditB();
    submit(); // bấm Lưu ngay trong lúc chờ GetFormJson B
    expect(posts).toEqual([]);
    resolveB('Bản ghi B');
    await p;
    submit();
    expect(posts).toEqual([{ id: 'B', name: 'Bản ghi B' }]);
  });

  it('#2 mô phỏng: đổi loại invalidate edit/check, response cũ không hồi sinh form', async () => {
    const edit = createLatestRequest();
    const check = createLatestRequest();
    let form: string | null = null;
    let panel: string | null = 'panel dòng cũ';
    const token = edit.begin();
    check.begin();
    // chooseType: invalidate cả hai + đóng panel/form.
    edit.invalidate();
    check.invalidate();
    panel = null;
    // Response GetFormJson cũ về sau:
    if (edit.isLatest(token)) form = 'form bản ghi cũ';
    expect(form).toBeNull();
    expect(panel).toBeNull();
  });

  it('#3 + action dedupe mô phỏng: reload params tươi nhất, double-click 1 POST', async () => {
    let lastLoad = { p: 3, kw: 'cũ', s: {} as Record<string, string> };
    const load = async (p: number, kw: string, s: Record<string, string>) => {
      lastLoad = { p, kw, s };
      return `${kw}/trang ${p}`;
    };
    // User tìm mới trong lúc action đang POST:
    await load(1, 'mới', {});
    const shown = await load(lastLoad.p, lastLoad.kw, lastLoad.s);
    expect(shown).toBe('mới/trang 1');
    // actionBusyRef đồng bộ: hai lần gọi cùng lúc 1 POST.
    let busy = false;
    let posts = 0;
    const runAction = async () => {
      if (busy) return;
      busy = true;
      try {
        posts += 1;
        await new Promise((r) => setTimeout(r, 5));
      } finally {
        busy = false;
      }
    };
    await Promise.all([runAction(), runAction()]);
    expect(posts).toBe(1);
    await runAction();
    expect(posts).toBe(2);
  });

  it('Ybbl identity mô phỏng: đổi mã sau khi nạp thì không lưu rows mã cũ', () => {
    const loadedCode = 'A';
    const xmbm = 'B';
    const canSave = loadedCode === xmbm.trim();
    expect(canSave).toBe(false);
    expect(loadedCode === ' A '.trim()).toBe(true);
  });

  it('wire BaseCrudClient: editLoading/chooseType/reloadLatest/actionBusy', () => {
    const client = read(CLIENT);
    // #1
    expect(client).toContain('const editLoadingRef = useRef(false);');
    expect(client).toContain(
      'if (!config.submitAction || !form || savingRef.current || editLoadingRef.current) return;',
    );
    expect(client).toContain('aria-disabled={saving || editLoading || actionBusy || checkSaving} onClick={() => void submitForm()}>');
    expect(client).toContain("{saving ? 'Đang lưu…' : editLoading ? 'Đang tải…' : 'Lưu'}");
    expect(client).toContain('Đang tải bản ghi để sửa…');
    // openEdit xóa form cũ + khóa ngay khi bắt đầu nạp.
    const openEdit = client.slice(client.indexOf('async function openEdit'));
    expect(openEdit.indexOf('editLoadingRef.current = true;')).toBeLessThan(
      openEdit.indexOf('await bffGet(config.formAction'),
    );
    expect(openEdit).toContain('setForm(null);\n    setInitialForm({});');
    // #2 chooseType invalidate cả edit + check + đóng panel.
    const chooseType = client.slice(
      client.indexOf('function chooseType'),
      client.indexOf('function requireType'),
    );
    expect(chooseType).toContain('editReq.current.invalidate();');
    expect(chooseType).toContain('checkReq.current.invalidate();');
    expect(chooseType).toContain('setCheckPanel(null);');
    expect(chooseType).toContain('lastLoadRef.current = null;');
    expect(client.split('editReq.current.invalidate();').length - 1).toBe(4);
    // #3 completion dùng reloadLatest, không còn params chụp cũ.
    expect(client).not.toContain('await load(page, keyword, search);');
    expect(client.split('await reloadLatest();').length - 1).toBe(4);
    expect(client).toContain('lastLoadRef.current = { p, kw, s };');
    // runAction/deleteRow khóa chung + nút disabled.
    expect(client).toContain('const actionBusyRef = useRef(false);');
    expect(client.split('if (actionBusyRef.current) return;').length - 1).toBe(1);
    expect(client).toContain('if (!config.deleteAction || actionBusyRef.current) return;');
    expect(client.split('actionBusyRef.current = true;').length - 1).toBe(2);
    expect(client.split('actionBusyRef.current = false;').length - 1).toBe(2);
    // dot-3409: nút Thêm mới ở trạng thái rỗng (emptyState) cũng
    // disabled={writeBusy} nên 5 chỗ — khóa chặt hơn dot-1945, không nới.
    // Vòng 34 S3: cùng 5 chỗ, aria-disabled thay disabled gốc + guard.
    expect(client.split('aria-disabled={writeBusy}').length - 1).toBe(5);
    // checkPanel save khóa đồng bộ như saving.
    expect(client).toContain('checkSavingRef.current');
    expect(client).toContain("if (!checkPanel || checkState !== 'ready' || checkSavingRef.current) return;");
  });

  it('wire client ngoài: latest-wins browse/users/charge, Ybbl identity, login dedupe', () => {
    for (const f of [
      'src/components/ServerPagedBrowse.tsx',
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/components/ChargeFeeBrowse.tsx',
    ]) {
      const src = read(f);
      expect(src, f).toContain("import { createLatestRequest } from '@/lib/latest-request';");
      expect(src, f).toContain('const loadReq = useRef(createLatestRequest());');
      expect(src, f).toContain('const token = loadReq.current.begin();');
      expect(src.split('loadReq.current.isLatest(token)').length - 1, f).toBeGreaterThanOrEqual(2);
    }
    expect(read('src/components/ServerPagedBrowse.tsx')).toContain(
      'if (loadReq.current.isLatest(token)) setLoading(false);',
    );
    expect(read('src/components/ChargeFeeBrowse.tsx')).toContain(
      'if (loadReq.current.isLatest(token)) setLoading(false);',
    );
    const tools = read('src/components/BaseDot160Tools.tsx');
    expect(tools).toContain('const [loadedCode, setLoadedCode] = useState(\'\');');
    expect(tools).toContain('setLoadedCode(code);');
    expect(tools).toContain('if (loaded && loadedCode !== xmbm.trim()) {');
    // Vòng 25 S4b: cùng điều kiện, chuyển disabled gốc sang hằng
    // saveUnavailable cho aria-disabled + guard (giữ tiêu điểm).
    expect(tools).toContain('const saveUnavailable = busy || !loaded || !rows.length || loadedCode !== xmbm.trim();');
    expect(tools).toContain('aria-disabled={saveUnavailable}');
    expect(tools.split('busyRef.current = true;').length - 1).toBe(3);
    expect(tools.split('if (busyRef.current) return;').length - 1).toBe(3);
    const login = read('src/components/LoginForm.tsx');
    expect(login).toContain('const submittingRef = useRef(false);');
    expect(login).toContain('if (submittingRef.current) return;');
    expect(login).toContain('submittingRef.current = true;');
    expect(login).toContain('submittingRef.current = false;');
    // Mật khẩu gửi nguyên, không trim.
    expect(login).toContain('body: JSON.stringify({ username, password }),');
  });

  it('giữ dot1366 exact 28 + 4 ngoại lệ, pin 9, trần/precision/đệm trắng, blocked vắng', () => {
    const t = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    for (const key of [
      'danh-muc-thu-phi/page.tsx:mzzybz',
      'danh-muc-thu-phi/page.tsx:ssdj',
      'danh-muc-thu-phi/page.tsx:ybbz',
      'danh-muc-thuoc/page.tsx:ybbz',
    ]) {
      expect(t.split(`'${key}'`).length - 1, key).toBe(2);
    }
    const client = read(CLIENT);
    expect(client.split('formFields(config.fields)').length - 1).toBe(9);
    expect(client).toContain('Number(v) > 2147483647');
    expect(client).toContain('Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER');
    expect(client).toContain('isDecimalPrecisionLost(v)');
    expect(read('src/lib/edit-initial-value.ts')).toContain('return value.trim();'); // dot-2050 guard scalar
    expect(read('src/lib/conditional-field.ts')).toContain('.trim() === field.visibleWhen.value');
    for (const banned of [
      "{ name: 'flCode'",
      "{ name: 'badlCode'",
      "{ name: 'nbdlCode'",
      "{ name: 'isKss'",
      "{ name: 'kssId'",
    ]) {
      expect(client).not.toContain(banned);
    }
  });
});
