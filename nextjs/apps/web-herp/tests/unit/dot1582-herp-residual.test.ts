import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mapHerpSelectOptions } from '@/lib/herp-actions';

/**
 * dot-1582 (xếp chồng dot-1570): residual filter nhập tay ID/text +
 * parentId GUID vat-tu/loai, đối chiếu gốc từng trang:
 * - vat-tu lb: Product/Index select#lb bindSelect
 *   GetPatientTreeSelectJson (option '' Tất cả) -> TypeTree id/text.
 * - chi-phi sfdlCode/productTypeId: ProductSfxm/Index selSfdl
 *   GetAllSfdl + selProductType GetPatientTreeSelectJson ('' ==Tất
 *   cả==), selZt '' =Tất cả=/1 Hiệu lực/0 Không hiệu lực ->
 *   SfdlList/TypeTree id/text.
 * - giay-phep belongedId/licenceTypeId: Licence/Index 2 select
 *   Getbelonged/GetlicenceType ('' ==Chọn chủ thể/loại==), đổi chủ
 *   thể nạp lại loại theo belonged -> LicenceBelongedSelect/
 *   LicenceTypeSelect id/text + optionsDependsOn belongedId (API
 *   nhận belonged/belongedId, Contains như gốc).
 * - mua-hang ddzt: Purchase/Index không có ô lọc ddzt (postData đầu
 *   ddzt:0, btn_search chỉ kssj/jssj; repo ddzt!=0 mới lọc) -> bỏ ô
 *   text tự chế, không gửi ddzt = 0/tất cả như gốc.
 * - loai parentId: ProductType/Index treeGrid adjacency, colModel
 *   name/remark/zt/CreatorCode/CreateTime (Id/Last…/OrganizeId
 *   hidden, không cột parentId/px) -> bỏ cột GUID parentId + px;
 *   ProductType/Form parentId select bindSelect
 *   GetPatientTreeSelectJson ('' ==Vui lòng chọn==, nhãn Cấp trên)
 *   -> form select TypeTree, HerpViews nạp optionsAction cho cả
 *   formFields. productCode dot-1310 BLOCKED không mở lại.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP_WEB = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas';

describe('dot-1582 Herp residual manual ID filters + parentId', () => {
  it('vat-tu lb + chi-phi sfdl/productType là select gốc, không nhập tay', () => {
    const product = readRepo(`${HERP_WEB}/ProductManage/Views/Product/Index.cshtml`);
    expect(product).toContain('id="lb"');
    expect(product).toContain('url: "/ProductManage/ProductType/GetPatientTreeSelectJson"');
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain(
      "{ name: 'lb', label: 'Loại', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text' }",
    );
    expect(vatTu).not.toContain("{ name: 'lb', label: 'Loại vật tư' }");
    // productCode dot-1310 BLOCKED: toolbar giữ nguyên, không mở lại.
    expect(vatTu).toContain("toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }]");

    const sfxm = readRepo(`${HERP_WEB}/ProductManage/Views/ProductSfxm/Index.cshtml`);
    expect(sfxm).toContain('url: "/ProductManage/ProductSfxm/GetAllSfdl"');
    expect(sfxm).toContain('url: "/ProductManage/ProductType/GetPatientTreeSelectJson"');
    expect(sfxm).toContain('<option value="1">Hiệu lực</option>');
    const chiPhi = read('src/app/vat-tu/chi-phi/page.tsx');
    expect(chiPhi).toContain("optionsAction: 'SfdlList'");
    expect(chiPhi).toContain("optionsAction: 'TypeTree'");
    expect(chiPhi).toContain("optionsEmptyLabel: '==Tất cả=='");
    expect(chiPhi).toContain("{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }");
    expect(chiPhi).not.toContain("label: 'Mã đại loại thu phí' }");
  });

  it('giay-phep belonged/licenceType select phụ thuộc như changeBelonged gốc', () => {
    const licence = readRepo(`${HERP_WEB}/LicenceManage/Views/Licence/Index.cshtml`);
    expect(licence).toContain('url: "/LicenceManage/Licence/Getbelonged"');
    expect(licence).toContain('url: "/LicenceManage/Licence/GetlicenceType?belonged="');
    expect(licence).toContain('placeholder="Số giấy phép/Tên đối tượng"');
    const page = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(page).toContain("optionsAction: 'LicenceBelongedSelect'");
    expect(page).toContain("optionsAction: 'LicenceTypeSelect'");
    expect(page).toContain("optionsDependsOn: 'belongedId'");
    expect(page).toContain("optionsEmptyLabel: '==Chọn chủ thể=='");
    expect(page).toContain("optionsEmptyLabel: '==Chọn loại=='");
    const api = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.cs');
    expect(api).toContain('[Route("LicenceBelongedSelect")]');
    expect(api).toContain('[Route("LicenceTypeSelect")]');
    expect(api).toContain('p.belongedId.Contains(belonged)');
    // Simulation: id/text giữ nguyên GUID, trùng id giữ dòng đầu.
    expect(mapHerpSelectOptions(
      [{ id: 'g1', text: 'Chủ thể A' }, { id: 'g1', text: 'Trùng' }, { id: 'g2', text: 'Loại B' }],
      'id', 'text',
    )).toEqual([
      { value: 'g1', label: 'Chủ thể A' },
      { value: 'g2', label: 'Loại B' },
    ]);
  });

  it('mua-hang bỏ ô ddzt tự chế (gốc ddzt:0, search chỉ ngày)', () => {
    const purchase = readRepo(`${HERP_WEB}/PurchaseManage/Views/Purchase/Index.cshtml`);
    expect(purchase).toContain('ddzt:0');
    expect(purchase).toContain('postData: {  kssj: $("#kssj").val(), jssj: $("#jssj").val() }');
    const page = read('src/app/mua-hang/page.tsx');
    expect(page).not.toContain("name: 'ddzt'");
    expect(page).toContain("searchFields: [{ name: 'kssj'");
  });

  it('loai: bỏ cột parentId GUID/px, form Cấp trên select TypeTree', () => {
    const typeIndex = readRepo(`${HERP_WEB}/ProductManage/Views/ProductType/Index.cshtml`);
    expect(typeIndex).toContain('treeGrid: true');
    for (const k of ['name', 'remark', 'zt', 'CreatorCode', 'CreateTime']) {
      expect(typeIndex).toMatch(new RegExp(`name: ['"]${k}['"]`)); // zt gốc dùng nháy kép
    }
    expect(typeIndex).not.toContain("name: 'parentId'");
    const typeForm = readRepo(`${HERP_WEB}/ProductManage/Views/ProductType/Form.cshtml`);
    expect(typeForm).toContain('<select id="parentId"');
    expect(typeForm).toContain('==Vui lòng chọn==');
    const page = read('src/app/vat-tu/loai/page.tsx');
    // dot-1605: nhãn name 'Đơn vị' đúng gốc + cột Sửa lần cuối/
    // Thời gian sửa lần cuối; vẫn không cột parentId/px.
    expect(page).toContain("{ key: 'name', label: 'Đơn vị' }, { key: 'remark', label: 'Ghi chú' }");
    expect(page).toContain("{ key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }");
    expect(page).toContain("{ key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Thời gian tạo' }");
    expect(page).toContain("{ key: 'LastModifierCode', label: 'Sửa lần cuối' }, { key: 'LastModifyTime', label: 'Thời gian sửa lần cuối' }");
    expect(page).not.toContain("key: 'parentId'");
    expect(page).not.toContain("key: 'px'");
    expect(page).toContain(
      "{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==' }",
    );
    // HerpViews nạp optionsAction cho formFields + render dynamic.
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('...(config.formFields ?? [])');
    expect(views).toContain('(dynamicOptions[f.name] ?? f.options ?? [])');
  });
});
