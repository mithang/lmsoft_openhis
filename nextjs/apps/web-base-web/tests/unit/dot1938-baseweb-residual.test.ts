import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { createLatestRequest } from '@/lib/latest-request';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1938 — residual BaseWeb, stacked dot-1925 (ccab776f4),
 * base V2.2 (544f734ca). Verify dot-1925 PASS tĩnh
 * (đọc trước commit, không fix-forward bắt buộc). Giữ nguyên fix dot1366
 * (4 ngoại lệ required + exact 28), pin
 * formFields(config.fields) = 8, trần Int32 dot-1896, trần
 * decimal dot-1906, precision dot-1914, đệm trắng dot-1925.
 *
 * Residual race/identity/loading: BaseCrudClient không có
 * guard thứ tự cho request bất đồng bộ (DiagnoseLookup đã có
 * seqRef). Bấm Sửa dòng A (GetFormJson chậm) rồi Sửa dòng B
 * (nhanh): editingId đã là B nhưng response A về sau ghi đè
 * form/initialForm bằng dữ liệu A — Lưu ghi dữ liệu A vào
 * bản ghi B. List tìm/phân trang/autoSearch về ngược thứ tự
 * hiện trang cũ + tắt loading sớm; panel checkbox liên hệ
 * dòng cũ ghi đè dòng mới (lưu nhầm payload jxCode); loader
 * cây loại/cấp cha/selector lỗi cũ ghi đè ready mới khóa
 * select; nút Lưu không khóa nên double-click POST hai lần
 * tạo trùng (checkSaving dot-1525 chỉ khóa panel checkbox).
 * Nay mỗi luồng một latest-wins guard (lib/latest-request),
 * Hủy/Thêm mới/bỏ chọn loại invalidate request đang chờ,
 * Lưu khóa đồng bộ savingRef + disabled tới khi xong.
 * Payload/validate không đổi. Không mở flCode/badlCode/
 * nbdlCode/isKss/kssId, không đụng Application keyword/sn
 * onkeyup/zhxz/jzlx/ypcd/zt.
 */
const CLIENT = 'src/components/BaseCrudClient.tsx';

describe('dot-1938 race/identity/loading BaseWeb', () => {
  it('latest-request: token cũ stale khi có request mới/invalidate, luồng độc lập', () => {
    const edit = createLatestRequest();
    const a = edit.begin();
    expect(edit.isLatest(a)).toBe(true);
    const b = edit.begin();
    expect(edit.isLatest(a)).toBe(false);
    expect(edit.isLatest(b)).toBe(true);
    edit.invalidate();
    expect(edit.isLatest(b)).toBe(false);
    const c = edit.begin();
    expect(edit.isLatest(c)).toBe(true);
    // Luồng khác không ảnh hưởng nhau (list vs form vs panel).
    const list = createLatestRequest();
    const l1 = list.begin();
    edit.begin();
    expect(list.isLatest(l1)).toBe(true);
    expect(edit.isLatest(c)).toBe(false);
  });

  it('mô phỏng openEdit A chậm/B nhanh: response stale không ghi đè form của B', async () => {
    const guard = createLatestRequest();
    let editingId = '';
    let form: { name: string } | null = null;
    const deferred = () => {
      let resolve!: (v: string) => void;
      const p = new Promise<string>((res) => {
        resolve = res;
      });
      return { p, resolve };
    };
    const reqA = deferred();
    const reqB = deferred();
    const openEdit = async (id: string, req: Promise<string>) => {
      const token = guard.begin();
      editingId = id;
      const name = await req;
      if (!guard.isLatest(token)) return;
      form = { name };
    };
    const pa = openEdit('A', reqA.p);
    const pb = openEdit('B', reqB.p);
    reqB.resolve('Bản ghi B');
    await pb;
    expect(editingId).toBe('B');
    expect(form).toEqual({ name: 'Bản ghi B' });
    reqA.resolve('Bản ghi A');
    await pa;
    // Trước dot-1938 form thành "Bản ghi A" với editingId B.
    expect(editingId).toBe('B');
    expect(form).toEqual({ name: 'Bản ghi B' });
  });

  it('wire: mọi luồng async của BaseCrudClient qua guard, Lưu khóa double-submit', () => {
    const client = read(CLIENT);
    expect(client).toContain("import { createLatestRequest } from '@/lib/latest-request';");
    for (const ref of ['loadReq', 'editReq', 'checkReq', 'treeReq', 'parentReq', 'codeReq']) {
      expect(client, ref).toContain(`const ${ref} = useRef(createLatestRequest());`);
      expect(client, ref).toContain(`${ref}.current.begin()`);
      expect(client, ref).toContain(`${ref}.current.isLatest(token)`);
    }
    // Hủy/Thêm mới/bỏ chọn loại hủy request đang chờ.
    expect(client).toContain('loadReq.current.invalidate();');
    // dot-1945 fix-forward: chooseType thêm invalidate thứ 3
    // (Hủy/Thêm mới/đổi loại) — khóa chặt hơn, không nới.
    expect(client.split('editReq.current.invalidate();').length - 1).toBe(4);
    expect(client).toContain('checkReq.current.invalidate();');
    // Loading list chỉ tắt khi response là mới nhất.
    expect(client).toContain('if (loadReq.current.isLatest(token)) setLoading(false);');
    // Double-submit: guard đồng bộ + nút disabled + nhãn đang lưu.
    expect(client).toContain('if (!config.submitAction || !form || savingRef.current || editLoadingRef.current) return;');
    expect(client).toContain('savingRef.current = true;');
    expect(client).toContain('savingRef.current = false;');
    expect(client).toContain("aria-disabled={saving || editLoading || actionBusy || checkSaving} onClick={() => void submitForm()}>");
    expect(client).toContain("{saving ? 'Đang lưu…' : editLoading ? 'Đang tải…' : 'Lưu'}");
    // Tiền lệ seqRef DiagnoseLookup giữ nguyên.
    expect(read('src/components/DiagnoseLookup.tsx')).toContain('const seqRef = useRef(0);');
  });

  it('giữ dot1366 exact 28 + 4 ngoại lệ, pin 9, trần/precision/đệm trắng cũ, blocked vắng', () => {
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
    expect(client).toContain(
      'Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER',
    );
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
