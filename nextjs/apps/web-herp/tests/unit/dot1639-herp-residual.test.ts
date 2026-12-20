import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1639 (xếp chồng dot-1636): residual select giấy phép cũ
 * sau bảo trì danh mục cùng trang. Gốc LicenceBelonged/
 * LicenceType là trang riêng, Licence/Form + Index bindSelect
 * Getbelonged/GetlicenceType nạp tươi mỗi lần mở; Next gộp 3
 * panel 1 trang (dot-1636) nhưng option chỉ nạp khi mở trang
 * nên chủ thể/loại vừa thêm ở panel dưới không chọn được ở
 * form/thanh tìm giấy phép, xóa xong vẫn giữ Id ma — phải tải
 * lại trang. Nay ghi/xóa xong phát HERP_GRID_MUTATED_EVENT,
 * mọi HerpGridView cùng trang nạp lại option (ô con theo cha
 * hiện tại, giá trị còn tồn tại giữ, đã xóa xóa trắng).
 * productCode dot-1310 BLOCKED không mở lại, không đụng Shell.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const LIC = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/LicenceManage/Views/Licence';

describe('dot-1639 Herp residual nạp lại select sau bảo trì cùng trang', () => {
  it('gốc: Form/Index bindSelect nạp tươi Getbelonged/GetlicenceType', () => {
    const form = readRepo(`${LIC}/Form.cshtml`);
    for (const text of [
      'url: "/LicenceManage/Licence/Getbelonged"',
      'url: "/LicenceManage/Licence/GetlicenceType?belonged=" + $("#belongedId").val()',
      'function changeBelonged()',
    ]) expect(form).toContain(text);
    const index = readRepo(`${LIC}/Index.cshtml`);
    expect(index).toContain('url: "/LicenceManage/Licence/Getbelonged"');
    expect(index).toContain('url: "/LicenceManage/Licence/GetlicenceType"');
  });

  it('trang giấy phép: 3 panel cùng trang, select chủ thể/loại ở panel trên', () => {
    const page = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(page.match(/<HerpGridView/g)).toHaveLength(3);
    for (const text of [
      "action: 'LicenceList'",
      "optionsAction: 'LicenceBelongedSelect'",
      "optionsAction: 'LicenceTypeSelect'",
      "optionsDependsOn: 'belongedId'",
      "submitAction: 'LicenceBelongedSubmit'",
      "deleteAction: 'LicenceBelongedDelete'",
      "submitAction: 'LicenceTypeSubmit'",
      "deleteAction: 'LicenceTypeDelete'",
    ]) expect(page).toContain(text);
  });

  it('HerpViews: sự kiện ghi/xóa + listener nạp lại option mọi lưới', () => {
    const views = read('src/components/HerpViews.tsx');
    for (const text of [
      "export const HERP_GRID_MUTATED_EVENT = 'herp:grid-mutated';",
      'window.dispatchEvent(new CustomEvent(HERP_GRID_MUTATED_EVENT, { detail: { action } }));',
      'window.addEventListener(HERP_GRID_MUTATED_EVENT, onMutated);',
      'window.removeEventListener(HERP_GRID_MUTATED_EVENT, onMutated);',
      'async function reloadAllSelectOptions()',
      'function selectOptionFields(): (HerpField & { optionsKey: string })[]',
      'const fields = selectOptionFields();',
    ]) expect(views).toContain(text);
  });

  it('phát sự kiện đúng 3 đường ghi: form, xóa dòng, form chi tiết', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('broadcastHerpMutation(config.submitAction);');
    expect(views).toContain(
      'if (a.action === config.deleteAction) broadcastHerpMutation(a.action);',
    );
    expect(views).toContain('broadcastHerpMutation(cfg.submitAction);');
    // Không phát ở row action thường (duyệt/trạng thái) — tránh
    // nạp lại select thừa sau mọi thao tác dòng.
    expect(views.match(/broadcastHerpMutation\(/g)).toHaveLength(4);
  });

  it('nạp lại: ô độc lập trước, ô con theo cha hiện tại, giữ/xóa giá trị đúng', () => {
    const views = read('src/components/HerpViews.tsx');
    for (const text of [
      "const independent = fields.filter((f) => !f.optionsDependsOn);",
      "const dependent = fields.filter((f) => f.optionsDependsOn);",
      'const cleared = await loadFields(independent, () => \'\');',
      'parent in cleared.formClears',
      'parent in cleared.searchClears',
      // dot-1645: đối chiếu giữ/xóa/làm mới tên tách helper
      // reconcileHerpSelectValue (test dot1645), áp cả detail:.
      'Object.assign(clears, reconcileHerpSelectValue(',
      'if (r.value.seq !== optionsSeq.current[r.value.field.optionsKey]) continue;',
      'const formRef = useRef(form);',
    ]) expect(views).toContain(text);
    // Lỗi nạp giữ option cũ + thông báo tiếng Việt như nạp đầu.
    // dot-1809: nhãn lỗi reload-all là entry kèm seq.
    expect(views).toContain('label: batch[i].label, optionsKey: batch[i].optionsKey, seq: seqs[i],');
  });

  it('productCode dot-1310 BLOCKED giữ nguyên, không đụng Shell', () => {
    const page = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(page).not.toContain('productCode');
    const views = read('src/components/HerpViews.tsx');
    expect(views).not.toContain("from '@/components/Shell'");
  });
});
