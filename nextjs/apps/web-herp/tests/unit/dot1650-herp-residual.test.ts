import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { reconcileHerpSelectValue } from '@/lib/herp-actions';

/**
 * dot-1650 (xếp chồng dot-1645): residual ghi rõ ở dot-1645 —
 * prefill Sửa form chính chưa đối chiếu option như detail.
 * Gốc initControl/Init bindSelect đồng bộ (async:false) chỉ
 * bản ghi zt hiệu lực (minUnit GetProductUnitSelectJson,
 * typeId/parentId GetPatientTreeSelectJson zt='1', belongedId
 * Getbelonged + licenceTypeId GetlicenceType zt Enable) rồi
 * FillInput/fillInput val(Id): không khớp option nào thì ô
 * trống, submit lấy val()='' (+ sfdlmc/sfxmmc =
 * option:selected text) và câu bắt buộc chạy. Next trước đây
 * prefill thẳng Id/tên đi kèm từ dòng: ô hiện trống nhưng
 * state giữ Id ma, validate non-empty qua và Lưu gửi Id đã
 * xóa/ngừng dùng. Nay select độc lập đối chiếu option động
 * đã nạp/option tĩnh ngay khi prefill, ô con phụ thuộc đối
 * chiếu sau nạp tươi theo cha (preserveValue), chưa nạp/lỗi
 * nạp giữ nguyên không xóa oan. productCode dot-1310
 * BLOCKED không mở lại, không Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/';

describe('dot-1650 Herp residual prefill Sửa form chính giữ Id ma', () => {
  it('gốc: bindSelect đồng bộ zt hiệu lực, FillInput/fillInput val, submit val()', () => {
    const framework = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/wwwroot/Content/js/framework-ui.js',
    );
    expect(framework).toContain('async: false,');
    const product = readRepo(`${HERP}ProductManage/Views/Product/Form.cshtml`);
    for (const text of [
      '$("#typeId").val(data.typeId).trigger("change");',
      '$("#minUnit").val(data.minUnit).trigger("change");',
      'typeId: $("#typeId").val(),',
      'minUnit: $("#minUnit").val(),',
      '$("#zfxz").val(data.zfxz);',
    ]) expect(product).toContain(text);
    const typeCtl = readRepo(
      `${HERP}ProductManage/Controllers/ProductTypeController.cs`,
    );
    expect(typeCtl).toContain('_wzTypeRepo.IQueryable(p => p.zt == "1")');
    const licence = readRepo(`${HERP}LicenceManage/Views/Licence/Form.cshtml`);
    for (const text of [
      '$("#belongedId").val(data.belongedId).trigger("change");',
      '$("#licenceTypeId").val(data.licenceTypeId).trigger("change");',
      'belongedId: $("#belongedId").val(),',
      'licenceTypeId: $("#licenceTypeId").val(),',
    ]) expect(licence).toContain(text);
    const licenceCtl = readRepo(
      `${HERP}LicenceManage/Controllers/LicenceController.cs`,
    );
    expect(licenceCtl).toContain(
      '_licLicenceBelongedRepo.IQueryable(p => p.zt == ((int)Enumzt.Enable).ToString())',
    );
    expect(licenceCtl).toContain(
      'p.belongedId.Contains(belonged) && p.zt == ((int)Enumzt.Enable).ToString()',
    );
    const sfxm = readRepo(`${HERP}ProductManage/Views/ProductSfxm/Form.cshtml`);
    for (const text of [
      '$("#selSfdl").val(data.sfdlCode).trigger("change");',
      '$("#selSfxm").val(data.sfxmCode).trigger("change");',
      '$("#selProduct").val(data.productId).trigger("change");',
      'sfxmmc: $("#selSfxm").find("option:selected").text(),',
      'sfdlmc: $("#selSfdl").find("option:selected").text()',
    ]) expect(sfxm).toContain(text);
  });

  it('reconcile form chính: minUnit/belongedId ma xóa, sfdlCode đổi tên làm mới sfdlmc, zfxz tĩnh ngoài 1/4/5/6 xóa', () => {
    const units = [{ value: 'u1', label: 'Hộp' }];
    expect(reconcileHerpSelectValue('minUnit', 'u-gone', units))
      .toEqual({ minUnit: '' });
    expect(reconcileHerpSelectValue('minUnit', 'u1', units)).toEqual({});
    expect(reconcileHerpSelectValue('belongedId', 'b-gone', units))
      .toEqual({ belongedId: '' });
    const sfdl = [{ value: '01', label: 'Tên mới' }];
    expect(reconcileHerpSelectValue('sfdlCode', '01', sfdl, 'sfdlmc', 'Tên cũ'))
      .toEqual({ sfdlmc: 'Tên mới' });
    expect(reconcileHerpSelectValue('sfdlCode', '99', sfdl, 'sfdlmc', 'Tên cũ'))
      .toEqual({ sfdlCode: '', sfdlmc: '' });
    // Ô con sau nạp tươi theo cha: licenceTypeId/sfxmCode ma.
    expect(reconcileHerpSelectValue('licenceTypeId', 't-gone', units))
      .toEqual({ licenceTypeId: '' });
    expect(reconcileHerpSelectValue('sfxmCode', 'x-gone', units, 'sfxmmc', 'Tên cũ'))
      .toEqual({ sfxmCode: '', sfxmmc: '' });
    const zfxz = ['1', '4', '5', '6'].map((v) => ({ value: v, label: v }));
    expect(reconcileHerpSelectValue('zfxz', '2', zfxz)).toEqual({ zfxz: '' });
    expect(reconcileHerpSelectValue('zfxz', '4', zfxz)).toEqual({});
    expect(reconcileHerpSelectValue('zfxz', '', zfxz)).toEqual({});
  });

  it('HerpViews: prefill độc lập/tĩnh đối chiếu option đã nạp, ô con đối chiếu khi preserve sau nạp tươi', () => {
    const views = read('src/components/HerpViews.tsx');
    for (const text of [
      "if (fld.type === 'select' && !fld.optionsDependsOn) {",
      'const opts = fld.optionsAction',
      '? dynamicOptions[`form:${fld.name}`]',
      ': fld.options;',
      'Object.assign(f, reconcileHerpSelectValue(',
      'if (preserveValue) formRef.current = values;',
      "const current = scope === 'form' ? formRef.current : searchRef.current;",
      'Object.assign(updates, reconcileHerpSelectValue(',
      'reloadFormDependents(f, true);',
    ]) expect(views).toContain(text);
    // Ô con không đối chiếu option cũ ở prefill: nhánh độc lập
    // loại optionsDependsOn, đối chiếu nằm ở preserveValue.
    expect(views).toContain('dot-1650: prefill Sửa form chính đối');
    expect(views).toContain('dot-1650: giữ không có nghĩa giữ Id ma');
  });

  it('config form chính đúng các ô đã đối chiếu; productCode BLOCKED, không Shell', () => {
    const vatTu = read('src/app/vat-tu/page.tsx');
    for (const text of [
      "name: 'typeId', label: 'Loại', type: 'select', required: true, optionsAction: 'TypeTree'",
      "name: 'minUnit', label: 'Đơn vị nhỏ nhất', type: 'select', required: true, optionsAction: 'UnitSelect'",
      "name: 'zfxz', label: 'Tính chất tự trả', type: 'select'",
      'productCode giữ nguyên (dot-1310 BLOCKED không mở lại)',
    ]) expect(vatTu).toContain(text);
    const giayPhep = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(giayPhep).toContain(
      "name: 'licenceTypeId', label: 'Loại giấy phép', type: 'select', required: true, optionsAction: 'LicenceTypeSelect'",
    );
    expect(giayPhep).toContain("optionsDependsOn: 'belongedId'");
    const chiPhi = read('src/app/vat-tu/chi-phi/page.tsx');
    expect(chiPhi).toContain("optionsDependsOn: 'sfdlCode', derivedTextField: 'sfxmmc'");
    expect(chiPhi).toContain("optionsDependsOn: 'productTypeId', optionsDependsParam: 'typId'");
    const views = read('src/components/HerpViews.tsx');
    expect(views).not.toContain("from '@/components/Shell'");
  });
});
