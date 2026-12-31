import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1953 — residual BaseWeb, stacked dot-1945 (8f18eaf16),
 * base V2.2 (544f734ca). Verify dot-1945 CONDITIONAL
 * test-only: sửa 2 needle cũ trong test dot1938 (guard
 * submit thêm editLoadingRef, nhãn Lưu thêm nhánh
 * editLoading) thành chuỗi mới chặt hơn, không sửa code
 * cho việc đó.
 * Residual thật còn sót:
 * 1. Khóa ghi riêng từng loại (saving/actionBusy/
 *    checkSaving): đang Lưu form vẫn Xóa/action/lưu panel
 *    cùng bản ghi được — POST song song; đang Xóa vẫn mở
 *    Sửa + Lưu bản ghi sắp xóa. Nay khóa ghi chéo mọi
 *    đường ghi + mở form (writeBusy), guard đồng bộ đầu
 *    hàm trước confirm/prompt.
 * 2. Xóa/action thành công trên bản ghi đang mở form/
 *    panel không đóng editor cũ: xóa A xong form A còn
 *    Lưu update bản ghi đã xóa, UpdateZt xong form cũ
 *    ghi đè zt mới, panel dòng đã xóa còn lưu được. Nay
 *    closeEditorsFor đóng form/panel khớp identity.
 * 3. Identity đệm trắng: id/mã param action " A " thành
 *    editingId/keyValue/payload đệm (khớp sai), id toàn
 *    khoảng trắng truthy bỏ qua createOnly mật khẩu;
 *    dlCode nhóm " 04 " làm code lọc đệm, mã chi tiết
 *    " 20240613 " vào URL lookup exact 404, account đệm
 *    vào link, dutyCode/jxCode đệm lệch identity/trùng
 *    option '34'/'34 '. Nay rowIdentity/trim tại mọi điểm
 *    identity, payload/mật khẩu không đổi (mật khẩu không
 *    trim, createOnly không nạp), pin formFields=9,
 *    dot1366 exact 28 + 4 ngoại lệ, trần/precision giữ.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không
 * đụng Application keyword/sn onkeyup/zhxz/jzlx/ypcd/zt.
 * Test cũ chỉ chặt hơn: dot1938 2 needle steer + disabled
 * Lưu/invalidate 3→4, dot1945 disabled writeBusy=4,
 * dot1525/1533 panel disabled thêm saving/actionBusy,
 * dot1856 Sửa disabled thêm writeBusy.
 */
const CLIENT = 'src/components/BaseCrudClient.tsx';

describe('dot-1953 khóa ghi chéo + đóng editor cũ + identity đệm trắng', () => {
  it('mô phỏng khóa ghi chéo: đang ghi loại này thì loại khác 0 POST', async () => {
    const refs = { saving: false, action: false, check: false };
    const posts: string[] = [];
    const write = async (kind: keyof typeof refs, label: string) => {
      if (refs.saving || refs.action || refs.check) return;
      refs[kind] = true;
      try {
        posts.push(label);
        await new Promise((r) => setTimeout(r, 5));
      } finally {
        refs[kind] = false;
      }
    };
    // Lưu form + Xóa + lưu panel cùng lúc: chỉ 1 POST.
    await Promise.all([write('saving', 'submit'), write('action', 'delete'), write('check', 'panel')]);
    expect(posts).toEqual(['submit']);
    await write('action', 'delete');
    expect(posts).toEqual(['submit', 'delete']);
  });

  it('mô phỏng closeEditorsFor: xóa/action đúng bản ghi đóng form+panel, bản ghi khác giữ', () => {
    const close = (
      id: string,
      editingId: string,
      panel: Record<string, string> | null,
      row: Record<string, unknown>,
    ) => {
      const formClosed = Boolean(id) && editingId === id;
      const panelClosed = Boolean(
        panel &&
          Object.entries(panel).some(([k, v]) => {
            const pv = v.trim();
            return pv !== '' && (pv === id || String(row[k] ?? '').trim() === pv);
          }),
      );
      return { formClosed, panelClosed };
    };
    expect(close('A', 'A', { jxCode: '34' }, { jxId: 'A', jxCode: '34' })).toEqual({
      formClosed: true,
      panelClosed: true,
    });
    expect(close('B', 'A', { jxCode: '34' }, { jxId: 'B', jxCode: '35' })).toEqual({
      formClosed: false,
      panelClosed: false,
    });
    // Thêm mới (editingId rỗng) không bị đóng oan.
    expect(close('A', '', null, { jxId: 'A' }).formClosed).toBe(false);
  });

  it('mô phỏng rowIdentity: đệm trắng/toàn trắng/null', () => {
    const fmt = (v: unknown) => (v == null ? '—' : String(v));
    const rowIdentity = (v: unknown) => {
      const s = fmt(v).trim();
      return s === '—' ? '' : s;
    };
    expect(rowIdentity(' A ')).toBe('A');
    expect(rowIdentity('   ')).toBe('');
    expect(rowIdentity(null)).toBe('');
    expect(rowIdentity(15)).toBe('15');
    expect(rowIdentity(' a b ')).toBe('a b'); // khoảng trắng trong giữ nguyên
    // Fallback idField toàn trắng -> Id thật.
    expect(rowIdentity('  ') || rowIdentity('B')).toBe('B');
  });

  it('wire BaseCrudClient: writeBusy/guard chéo/closeEditorsFor/rowIdentity', () => {
    const client = read(CLIENT);
    expect(client).toContain('const writeBusy = saving || actionBusy || checkSaving;');
    // Guard chéo đồng bộ từng đường ghi + mở form.
    expect(client.split('if (savingRef.current || actionBusyRef.current || checkSavingRef.current) return;').length - 1).toBe(2);
    expect(client).toContain('if (actionBusyRef.current || checkSavingRef.current) return;');
    expect(client.split('if (savingRef.current || actionBusyRef.current) return;').length - 1).toBe(1);
    expect(client.split('if (savingRef.current || checkSavingRef.current) return;').length - 1).toBe(2);
    // Guard cũ dot1938/1945 giữ nguyên (needle steer khớp).
    expect(client).toContain(
      'if (!config.submitAction || !form || savingRef.current || editLoadingRef.current) return;',
    );
    expect(client).toContain("{saving ? 'Đang lưu…' : editLoading ? 'Đang tải…' : 'Lưu'}");
    expect(client).toContain('if (actionBusyRef.current) return;');
    expect(client).toContain('if (!config.deleteAction || actionBusyRef.current) return;');
    expect(client).toContain("if (!checkPanel || checkState !== 'ready' || checkSavingRef.current) return;");
    // Disabled chéo.
    // dot-3417: 5 chỗ — thêm nút Thêm mới ở trạng thái rỗng (dot-3351).
    // Vòng 34 S3: cùng điều kiện khóa, aria-disabled thay disabled gốc + guard.
    expect(client.split('aria-disabled={writeBusy}').length - 1).toBe(5);
    expect(client).toContain('aria-disabled={writeBusy || rowAllowEdit(config.fields, row) === false}');
    expect(client).toContain('aria-disabled={saving || editLoading || actionBusy || checkSaving}');
    expect(client).toContain("aria-disabled={checkState !== 'ready' || checkSaving || saving || actionBusy}");
    // Đóng editor cũ khi action/xóa thành công.
    expect(client).toContain('function closeEditorsFor(id: string, row?: Row) {');
    expect(client).toContain('closeEditorsFor(id, row);');
    expect(client).toContain(
      'if (row) closeEditorsFor(rowIdentity(row[idField]) || rowIdentity(row.Id) || rowIdentity(row.id), row);',
    );
    expect(client.split('editReq.current.invalidate();').length - 1).toBe(4);
    // Identity trim.
    expect(client).toContain('function rowIdentity(v: unknown): string {');
    expect(client.split('rowIdentity(row[idField]) || rowIdentity(row.Id) || rowIdentity(row.id)').length - 1).toBe(3);
    expect(client).toContain("payload[param] = src.startsWith('=') ? src.slice(1) : row ? rowIdentity(row[src]) : '';");
    expect(client).not.toContain("const id = fmt(row[idField] ?? row.Id ?? row.id ?? '');");
  });

  it('wire identity đệm trắng ngoài BaseCrudClient', () => {
    const charge = read('src/components/ChargeFeeBrowse.tsx');
    expect(charge).toContain('const code = fmt(r.dlCode).trim();');
    // Vòng 85 S3: ô trống kèm sr-only thay dấu gạch trần, điều kiện mã giữ nguyên.
    expect(charge).toContain("if (!code || code === '—') return <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có mã nhóm nên không xem được hạng mục</span></>;");
    const browse = read('src/components/ServerPagedBrowse.tsx');
    expect(browse).toContain('const code = fmt(row[rowKeyField]).trim();');
    expect(browse).toContain("return !code || code === '—' ? (");
    expect(browse).toContain('const raw = fmt(row[cell.field]).trim();');
    const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
    expect(users.split("encodeURIComponent((r.account ?? '').trim())").length - 1).toBe(2);
    expect(read('src/app/du-lieu-co-ban/chuc-vu/ChucVuClient.tsx')).toContain(
      "dutyCode={identityText(selected.dutyCode)}", // dot-2054
    );
    const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
    // dot-1995: chọn mã đầu tiên không rỗng sau trim, không lấy list[0] đệm trắng.
    // dot-2054: identityText thay String(...).trim() (rác -> '').
    expect(link).toContain("const first = list.find((r) => identityText(r['jxCode']));");
    // Vòng 36 S1: chọn mã qua resolveSelectedJxCode (giữ lựa chọn cũ nếu còn, không thì mã đầu không rỗng).
    expect(link).toContain("return first ? identityText(first['jxCode']) : '';");
    expect(link).toContain('setJxCode((prev) => resolveSelectedJxCode(list, prev));');
    expect(link).toContain("identityText(r['jxCode']) !== code");
    expect(link).toContain("const code = identityText(r['jxCode']);");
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
    // Mật khẩu không trim, createOnly không nạp khi sửa.
    expect(client).toContain("const v = f.type === 'password' ? (form[f.name] ?? '') : (form[f.name] ?? '').trim();");
    expect(client).toContain('const v = f.createOnly ? null : src[f.name];');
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
