import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { reconcileHerpSelectValue } from '@/lib/herp-actions';

/**
 * dot-1645 (xếp chồng dot-1639): residual ghi rõ ở dot-1639 —
 * select trong form chi tiết (detail:unitId tab Đơn vị khả
 * dụng) được nạp lại option sau ghi/xóa panel cùng trang nhưng
 * giá trị đang chọn không tự xóa nếu bản ghi đã bị xóa: reload
 * ép current='' cho detail: nên Id + unitName ma vẫn submit
 * được. Gốc Product/Form bindSelect GetProductUnitSelectJson
 * (chỉ zt Enable) nạp tươi mỗi lần mở, btn_edit val(unitId)
 * không khớp option nào thì ô trống, SubmitUnit lấy
 * unitId='' + unitName=option:selected text (rỗng) và câu
 * chặn bắt buộc chạy. Nay reload đối chiếu cả detail: như
 * search/form, prefill Sửa chi tiết cũng đối chiếu option đã
 * nạp, và derivedTextField làm mới theo nhãn mới khi đổi tên.
 * productCode dot-1310 BLOCKED không mở lại, không Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const OPTS = [
  { value: 'u1', label: 'Hộp' },
  { value: 'u2', label: 'Vỉ' },
];

describe('dot-1645 Herp residual select chi tiết giữ Id ma', () => {
  it('gốc: bindSelect unitId tươi, chỉ zt Enable, unitName từ option:selected', () => {
    const form = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/ProductManage/Views/Product/Form.cshtml',
    );
    for (const text of [
      '$("#unitId").bindSelect({',
      'url: "/ProductManage/ProductUnit/GetProductUnitSelectJson"',
      '$("#unitId").val($("#gridList").jqGridRowValue().unitId).trigger("change");',
      'unitName: $("#unitId").find("option:selected").text(),',
    ]) expect(form).toContain(text);
    const ctl = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/ProductManage/Controllers/ProductUnitController.cs',
    );
    expect(ctl).toContain(
      '_wzUnitRepo.IQueryable(p => p.zt == ((int)Enumzt.Enable).ToString())',
    );
  });

  it('reconcile: đã xóa -> xóa trắng Id + tên đi kèm; còn -> giữ, đổi tên -> làm mới tên', () => {
    expect(reconcileHerpSelectValue('unitId', 'u-gone', OPTS, 'unitName', 'Cái'))
      .toEqual({ unitId: '', unitName: '' });
    expect(reconcileHerpSelectValue('unitId', 'u1', OPTS, 'unitName', 'Hộp'))
      .toEqual({});
    expect(reconcileHerpSelectValue('unitId', 'u1', OPTS, 'unitName', 'Tên cũ'))
      .toEqual({ unitName: 'Hộp' });
    // Không có derivedTextField: chỉ xóa chính ô.
    expect(reconcileHerpSelectValue('belongedId', 'b-gone', OPTS))
      .toEqual({ belongedId: '' });
    // Giá trị rỗng / danh sách rỗng thật.
    expect(reconcileHerpSelectValue('unitId', '', OPTS, 'unitName', ''))
      .toEqual({});
    expect(reconcileHerpSelectValue('unitId', 'u1', [], 'unitName', 'Hộp'))
      .toEqual({ unitId: '', unitName: '' });
  });

  it('trang vật tư: detailForm unitId UnitSelect + unitName đi kèm', () => {
    const page = read('src/app/vat-tu/page.tsx');
    for (const text of [
      "name: 'unitId', label: 'Đơn vị', type: 'select'",
      "optionsAction: 'UnitSelect'",
      "derivedTextField: 'unitName', derivedRowField: 'unit'",
    ]) expect(page).toContain(text);
  });

  it('HerpViews: reload đối chiếu detail: thật, không ép rỗng; prefill Sửa đối chiếu option đã nạp', () => {
    const views = read('src/components/HerpViews.tsx');
    for (const text of [
      'const detailFormRef = useRef(detailForm);',
      "const isDetail = f.optionsKey.startsWith('detail:');",
      'const clears = isForm ? formClears : isDetail ? detailClears : searchClears;',
      'Object.assign(clears, reconcileHerpSelectValue(',
      'setDetailForm((prev) => ({ ...prev, ...detailClears }));',
      'return { searchClears, formClears, detailClears };',
      'derivedTextField: f.derivedTextField,',
      'const opts = dynamicOptions[`detail:${fld.name}`];',
      'Object.assign(f, reconcileHerpSelectValue(',
    ]) expect(views).toContain(text);
    // Đường cũ ép detail: current='' (không bao giờ xóa) đã bỏ.
    expect(views).not.toContain("f.optionsKey.startsWith('detail:')\n            ? ''");
    // Prefill chỉ đối chiếu khi option đã nạp (có khóa), lỗi nạp
    // giữ nguyên không xóa oan.
    expect(views).toContain('if (opts) {');
  });

  it('productCode dot-1310 BLOCKED giữ nguyên, không đụng Shell', () => {
    const page = read('src/app/vat-tu/page.tsx');
    expect(page).toContain('productCode giữ nguyên (dot-1310 BLOCKED không mở lại)');
    const views = read('src/components/HerpViews.tsx');
    expect(views).not.toContain("from '@/components/Shell'");
  });
});
