import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1922 (xếp chồng dot-1916 2e3b2b41c, base V2.2 544f734ca;
 * verify-1916 PASS xuất hiện trước commit, không fix-forward
 * bắt buộc, residual của verify gồm đúng 3 mục dưới; verify-
 * 1887 PASS):
 * (a) UsersClient load không seq — đổi bộ lọc/trang/sort liên
 * tiếp dispatch load mới trước khi load cũ về thì response cũ
 * về muộn ghi đè rows/total/lỗi của lần mới. Nay usersSeq tăng
 * đồng bộ khi dispatch, guard cả nhánh thành công/lỗi.
 * (b) PagedGrid (nhật ký/vai trò): Truy vấn từ khóa mới, trang
 * 1 đang tải mà data còn là lưới cũ + nút chuyển trang không
 * khóa — bấm Trang sau gọi load(appliedKeyword, data.page+1)
 * nhảy trang của từ khóa mới bỏ qua trang 1 (pagedSeq khiến
 * lần nhảy trang thắng). Nay loading khóa nút chuyển trang
 * tới khi lần tải mới nhất xong (finally seq-guarded, lần cũ
 * bị vượt không mở khóa); Truy vấn vẫn supersede được.
 * (c) submitDetailForm: POST lỗi setError vô điều kiện — lỗi
 * về muộn sau khi chuyển chi tiết dòng khác/đóng panel/gõ ô
 * mới hiện ma trên trạng thái mới. Nay cùng identity guard
 * (detail/form/editingId) như nhánh thành công dot-1887.
 * Không sửa DeliveryOfReturn write, productCode dot-1310,
 * Shell/HO71, gõ tay pdh, jssj, payload/id case-fold; pin
 * productSeq += 1 = 5, optionsSeq += 1 = 2, numberSeq/
 * optionsPending dot-1853/1862, stockSeq dot-1843 (StockSearch chết đã gỡ dot-2031), configSeq/
 * pagedSeq dot-1831, appliedKeyword/uploadSeq dot-1916,
 * keywordRef dot-1870, loadSeq dot-1824, detailSeq dot-1813,
 * querySeq dot-1818, dot1311, exact13 dot1686 nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const form = read('src/components/ChungTuForm.tsx');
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

describe('dot-1922 Herp residual usersSeq + PagedGrid loading + detail error identity', () => {
  it('mô hình: seq cũ bị bỏ, loading khóa trang, identity lỗi', () => {
    // (a) Load cũ về muộn sau load mới: guard bỏ qua cả rows/lỗi.
    let seq = 0;
    const pendingOld = ++seq;
    const pendingNew = ++seq;
    let rows: string | null = null;
    let loadError: string | null = null;
    if (pendingNew === seq) rows = 'moi';
    if (pendingOld === seq) { rows = 'cu'; loadError = 'loi-cu'; }
    expect(rows).toBe('moi');
    expect(loadError).toBeNull();

    // (b) Đang tải trang 1 từ khóa mới: nút trang khóa; lần cũ
    // bị vượt xong trước không mở khóa, lần mới nhất xong mới mở.
    let pagedSeq = 0;
    let loading = false;
    const searchSeq = ++pagedSeq;
    loading = true;
    expect(loading || 1 <= 1).toBe(true);
    const supersedeSeq = ++pagedSeq;
    if (searchSeq === pagedSeq) loading = false;
    expect(loading).toBe(true);
    if (supersedeSeq === pagedSeq) loading = false;
    expect(loading).toBe(false);

    // (c) Identity: chuyển panel/gõ ô mới tạo object mới nên
    // lỗi cũ bị suppress; còn nguyên identity thì hiện.
    const capturedDetail = { source: { Id: 'A' } };
    const capturedForm = { name: 'cũ' };
    expect({ source: { Id: 'B' } }).not.toBe(capturedDetail);
    expect({ ...capturedForm, name: 'mới' }).not.toBe(capturedForm);
    expect(capturedDetail).toBe(capturedDetail);
  });

  it('wiring UsersClient: usersSeq dispatch đồng bộ + guard 2 nhánh', () => {
    expect(users).toContain(
      "import { useCallback, useEffect, useMemo, useRef, useState } from 'react';",
    );
    expect(users.match(/const usersSeq = useRef\(0\);/g)).toHaveLength(1);
    const load = bodyOf(users, 'const load = useCallback(async () => {', 'useEffect(() => {');
    expect(load.indexOf('const seq = ++usersSeq.current;'))
      .toBeLessThan(load.indexOf('const r = await fetch('));
    // dot-2166 (partial-fix120, verify160): needle cũ
    // setRows(body.data) stale từ dot-2105 — production chặt
    // hơn (usersPageState + total safe-int, BFF /api/nguoi-dung
    // total int>=0 + rows object qua toPublicUser) và guard seq
    // vẫn đứng trước setRows.
    // dot-2169 (partial-fix122): usersPageState fail-closed như
    // web-or dot-2168 — lệch spec ném lỗi tường minh trước
    // setRows, không lọc dòng/fallback tổng nữa.
    expect(load).not.toContain('setRows(body.data);');
    expect(load).toContain(
      'if (seq !== usersSeq.current) return;\n'
      + '      // dot-2169: payload lệch spec BFF/.NET là lỗi tường minh,\n'
      + '      // không lọc dòng/fallback tổng thành rỗng/thiếu/tổng giả.\n'
      + '      const pageState = usersPageState(body.data, body.total);\n'
      + "      if (!pageState) throw new Error('Dữ liệu người dùng trả về không đúng định dạng');\n"
      + '      setRows(pageState.rows);\n'
      + '      setTotal(pageState.total);',
    );
    expect(load).toContain(
      "if (seq !== usersSeq.current) return;\n      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));",
    );
    expect(users.match(/if \(seq !== usersSeq\.current\) return;/g)).toHaveLength(2);
    // Param exact như cũ, không case-fold.
    expect(load).toContain("sort: 'Account',");
    expect(load).toContain("params.set('departmentCode', dept);");
    expect(load).toContain('`/api/nguoi-dung?${params.toString()}`');
  });

  it('wiring PagedGrid: loading khóa chuyển trang, finally seq-guarded', () => {
    const pg = sys.slice(sys.indexOf('function PagedGrid({'));
    expect(pg.match(/const \[loading, setLoading\] = useState\(false\);/g)).toHaveLength(1);
    const load = bodyOf(pg, 'async (kw: string, page: number) => {', 'useEffect(() => {');
    expect(load.indexOf('const seq = ++pagedSeq.current;'))
      .toBeLessThan(load.indexOf('setLoading(true);'));
    expect(load.indexOf('setLoading(true);'))
      .toBeLessThan(load.indexOf('const d = (await fetchJson('));
    expect(load).toContain('if (seq === pagedSeq.current) setLoading(false);');
    // Guard pagedSeq dot-1831 vẫn đúng 2 (finally dùng ===).
    expect(pg.match(/if \(seq !== pagedSeq\.current\) return;/g)).toHaveLength(2);
    expect(pg).toContain('disabled={loading || data.page <= 1}');
    expect(pg).toContain('disabled={loading || data.page >= Math.max(1, data.total)}');
    expect(pg).not.toContain('disabled={data.page');
    // Truy vấn/retry vẫn supersede + appliedKeyword dot-1916 nguyên.
    expect(pg.match(/setAppliedKeyword\(keyword\);/g)).toHaveLength(2);
    expect(pg).toContain('void load(appliedKeyword, data.page - 1)');
    expect(pg).toContain('void load(appliedKeyword, data.page + 1)');
    expect(pg).not.toContain('void load(keyword, data.page');
  });

  it('wiring submitDetailForm: setError lỗi POST cùng identity guard', () => {
    const submit = bodyOf(views, 'async function submitDetailForm()', 'const actionVisible');
    expect(submit.indexOf('const capturedDetail = detail;'))
      .toBeLessThan(submit.indexOf('const data = await bffPost('));
    // Nhánh thành công dot-1887 nguyên.
    expect(submit).toContain(
      'if (detailRef.current === capturedDetail\n        && detailFormRef.current === capturedForm\n        && detailEditingIdRef.current === capturedEditingId) {\n        setDetailForm({});',
    );
    // Nhánh lỗi: cùng triple guard bọc setError, không còn vô điều kiện.
    const catchIdx = submit.indexOf('} catch (e) {');
    expect(catchIdx).toBeGreaterThan(-1);
    const catchBody = submit.slice(catchIdx);
    expect(catchBody).toContain(
      'if (detailRef.current === capturedDetail\n        && detailFormRef.current === capturedForm\n        && detailEditingIdRef.current === capturedEditingId) {\n        setError(friendlyErrorMessage(e, \'Lưu thất bại\'));',
    );
    expect(catchBody).not.toContain('} catch (e) {\n      setError(');
    // Payload exact như cũ.
    expect(submit).toContain('buildDetailFormPayload(cfg, detailForm, parentId, detailEditingId)');
  });

  it('pin dot-1916/1887/1877/1870/1862/1853/1843/1831/1824/1813/1818 + dot1311 + exact13 nguyên', () => {
    expect(form.match(/productSeq\.current \+= 1;/g)).toHaveLength(5);
    expect(form.match(/optionsSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/const numberSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(form.match(/numberSeq\.current \+= 1;/g)).toHaveLength(2);
    expect(form.match(/const optionsPending = useRef\(false\);/g)).toHaveLength(1);
    expect(form).toContain('if (reloadOptions) void loadOptions(mode);');
    expect(form.match(/str\(r\.productCode\)/g)).toHaveLength(1);
    expect(form).not.toContain('DeliveryOfReturn');
    expect(sys.match(/const keywordRef = useRef\(keyword\);/g)).toHaveLength(1);
    expect(sys.match(/void load\(keyword\)/g)).toHaveLength(2);
    expect(sys.match(/const configSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(sys.match(/const pagedSeq = useRef\(0\);/g)).toHaveLength(1);
    expect(upload.match(/const uploadSeq = useRef\(0\);/g)).toHaveLength(1);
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
