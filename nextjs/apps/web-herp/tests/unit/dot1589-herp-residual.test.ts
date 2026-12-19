import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mapHerpSelectOptions } from '@/lib/herp-actions';

/**
 * dot-1589 (xếp chồng dot-1582): residual formFields nhập tay ID —
 * đối chiếu form gốc từng trang:
 * - vat-tu: Product/Form typeId bindSelect
 *   GetPatientTreeSelectJson ('' ==Vui lòng chọn==), minUnit
 *   GetProductUnitSelectJson Id/name ('' =Vui lòng chọn=),
 *   supplierName floating GetProducers (hiện tên, hidden supplierId)
 *   + ô gốc còn thiếu zxqds/zfxz EnumZFXZv2 1/4/5/6/zfbl/ybdm/
 *   gjybdm/hcgjybdm/zblb/hslb/kcyjz. productCode dot-1310 BLOCKED.
 * - chi-phi: ProductSfxm/Form selSfdl GetAllSfdl, selSfxm
 *   GetSfmxBySfdl?sfdlCode sfxmCode/sfxmmc phụ thuộc sfdl,
 *   selProductType GetPatientTreeSelectJson chỉ nạp selProduct
 *   GetProductbyType?typId Id/name (postData không productTypeId),
 *   sfxmmc/sfdlmc = option:selected text.
 * - giay-phep: Licence/Form belongedId Getbelonged, licenceTypeId
 *   GetlicenceType?belonged phụ thuộc belonged (changeBelonged),
 *   không ô objectId, qxrq hôm nay/sxrq +1 năm.
 * - kho-hang: Warehouse/Form parentId bindSelect
 *   GetPatientTreeSelectJson ('' ==Vui lòng chọn==) + px.
 * HerpViews: option form khóa `form:<name>` tách search, đổi cha
 * form nạp lại/reset con + derivedTextField, mở sửa nạp con giữ
 * giá trị prefill, excludeFromSubmit không gửi ô chọn trung gian.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP_WEB = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas';

describe('dot-1589 Herp residual form manual ID', () => {
  it('vat-tu form select typeId/minUnit/supplier + ô gốc còn thiếu', () => {
    const form = readRepo(`${HERP_WEB}/ProductManage/Views/Product/Form.cshtml`);
    expect(form).toContain('url: "/ProductManage/ProductType/GetPatientTreeSelectJson"');
    expect(form).toContain('url: "/ProductManage/ProductUnit/GetProductUnitSelectJson"');
    expect(form).toContain("url: '/SupplierManage/Supplier/GetProducers'");
    for (const id of ['zxqds', 'zfxz', 'zfbl', 'ybdm', 'gjybdm', 'hcgjybdm', 'zblb', 'hslb', 'kcyjz']) {
      expect(form).toContain(`id="${id}"`);
    }
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain("{ name: 'typeId', label: 'Loại', type: 'select', required: true, optionsAction: 'TypeTree'");
    expect(vatTu).toContain("{ name: 'minUnit', label: 'Đơn vị nhỏ nhất', type: 'select', required: true, optionsAction: 'UnitSelect', optionsValueKey: 'Id', optionsTextKey: 'name'");
    // dot-1632 thay select Producers nạp toàn bộ bằng floating
    // GetProducers đúng gốc (producerSelector + derived giữ nguyên).
    expect(vatTu).toContain("{ name: 'supplierId', label: 'Nhà sản xuất', producerSelector: true, derivedTextField: 'supplierName' }");
    expect(vatTu).not.toContain("optionsAction: 'Producers'");
    expect(vatTu).toContain("{ value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }");
    for (const name of ['zxqds', 'zfbl', 'ybdm', 'gjybdm', 'hcgjybdm', 'zblb', 'hslb', 'kcyjz']) {
      expect(vatTu).toContain(`{ name: '${name}'`);
    }
    expect(vatTu).not.toContain("label: 'Mã loại vật tư'");
    expect(vatTu).not.toContain("label: 'Mã nhà cung cấp'");
    // productCode dot-1310 BLOCKED: toolbar giữ nguyên, không mở lại.
    expect(vatTu).toContain("toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }]");
  });

  it('chi-phi form 4 select phụ thuộc + derived sfxmmc/sfdlmc', () => {
    const form = readRepo(`${HERP_WEB}/ProductManage/Views/ProductSfxm/Form.cshtml`);
    expect(form).toContain('url: "/ProductManage/ProductSfxm/GetAllSfdl"');
    expect(form).toContain('"/ProductManage/ProductSfxm/GetSfmxBySfdl?sfdlCode="');
    expect(form).toContain('"/ProductManage/Product/GetProductbyType?typId="');
    expect(form).toContain('sfxmmc: $("#selSfxm").find("option:selected").text()');
    const chiPhi = read('src/app/vat-tu/chi-phi/page.tsx');
    expect(chiPhi).toContain("optionsAction: 'SfxmBySfdl', optionsValueKey: 'sfxmCode', optionsTextKey: 'sfxmmc'");
    expect(chiPhi).toContain("optionsDependsOn: 'sfdlCode', derivedTextField: 'sfxmmc'");
    expect(chiPhi).toContain("derivedTextField: 'sfdlmc'");
    expect(chiPhi).toContain("optionsAction: 'ProductByType', optionsValueKey: 'Id', optionsTextKey: 'name'");
    expect(chiPhi).toContain("optionsDependsOn: 'productTypeId', optionsDependsParam: 'typId'");
    expect(chiPhi).toContain('excludeFromSubmit: true');
    expect(chiPhi).not.toContain("{ name: 'sfxmmc'");
    expect(chiPhi).not.toContain("{ name: 'sfdlmc'");
    expect(chiPhi).not.toContain("label: 'Mã vật tư'");
  });

  it('giay-phep form select phụ thuộc, bỏ objectId, mặc định ngày gốc', () => {
    const form = readRepo(`${HERP_WEB}/LicenceManage/Views/Licence/Form.cshtml`);
    expect(form).toContain('url: "/LicenceManage/Licence/Getbelonged"');
    expect(form).toContain('"/LicenceManage/Licence/GetlicenceType?belonged="');
    expect(form).not.toContain('id="objectId"');
    const giayPhep = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(giayPhep).toContain("{ name: 'belongedId', label: 'Chủ thể giấy phép', type: 'select', required: true, optionsAction: 'LicenceBelongedSelect'");
    expect(giayPhep).toContain("optionsAction: 'LicenceTypeSelect'");
    expect(giayPhep).toContain("optionsDependsOn: 'belongedId'");
    expect(giayPhep).not.toContain("{ name: 'objectId'");
    expect(giayPhep).toContain('defaultValue: qxrqDefault');
    expect(giayPhep).toContain('defaultValue: sxrqDefault');
  });

  it('kho-hang parentId select + px, HerpViews form dependent/derived', () => {
    const form = readRepo(`${HERP_WEB}/WarehouseManage/Views/Warehouse/Form.cshtml`);
    expect(form).toContain('url: "/WarehouseManage/Warehouse/GetPatientTreeSelectJson"');
    expect(form).toContain('id="px"');
    const khoHang = read('src/app/kho-hang/page.tsx');
    expect(khoHang).toContain("{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'WarehouseTypeTree'");
    expect(khoHang).toContain("{ name: 'px', label: 'Thứ tự'");
    expect(khoHang).not.toContain("label: 'Mã kho cha'");

    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('`form:${f.name}`');
    expect(views).toContain('derivedTextField?: string');
    expect(views).toContain('excludeFromSubmit?: boolean');
    expect(views).toContain('optionsDependsParam?: string');
    expect(views).toContain("void reloadDependentOptions(f.name, value, 'form')");
    expect(views).toContain('reloadFormDependents(f, true)');
    expect(views).toContain('if (f.excludeFromSubmit) continue;');
  });

  it('mapHerpSelectOptions Id/name + sfxmCode/sfxmmc giữ nguyên wire', () => {
    expect(mapHerpSelectOptions(
      [{ Id: 'u1', name: 'Viên' }, { Id: 'u1', name: 'trùng' }, { name: 'thiếu Id' }],
      'Id', 'name',
    )).toEqual([{ value: 'u1', label: 'Viên' }]);
    expect(mapHerpSelectOptions(
      [{ sfxmCode: '01', sfxmmc: 'Khám bệnh' }],
      'sfxmCode', 'sfxmmc',
    )).toEqual([{ value: '01', label: 'Khám bệnh' }]);
  });
});
