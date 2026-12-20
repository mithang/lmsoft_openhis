import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LICENCE_BELONGED_COLUMNS, LICENCE_TYPE_COLUMNS,
} from '@/lib/danh-muc-grid';
import {
  HERP_READ_ACTIONS, HERP_WRITE_ACTIONS,
} from '@/lib/herp-actions';

/**
 * dot-1636 (xếp chồng dot-1632): residual bảo trì chủ thể/loại
 * giấy phép — gốc LicenceBelonged/LicenceType có Thêm mới/Sửa/
 * Xóa + tìm 'Tên', nhưng Next trang giấy phép chỉ có select
 * chọn chủ thể/loại, không bảo trì được danh mục nền (backend +
 * allowlist đã có sẵn). Nay 2 panel HerpGridView dưới trang
 * giấy phép đúng form/colModel gốc; backend bổ sung
 * lit.belongedId (colModel hidden, SQL cũ không select nên Sửa
 * prefill trống chủ thể) + tìm typeName (ô 'Tên' cũ chỉ khớp Id).
 * productCode dot-1310 BLOCKED không mở lại.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP = 'Newtouch.HIS.Herp';
const LIC = `${HERP}/Newtouch.Herp.Web/Areas/LicenceManage/Views/Licence`;

describe('dot-1636 Herp residual bảo trì chủ thể/loại giấy phép', () => {
  it('gốc LicenceBelonged/LicenceType: CRUD + tìm Tên + colModel', () => {
    const belonged = readRepo(`${LIC}/LicenceBelonged.cshtml`);
    for (const text of [
      'ViewBag.Title = "Bảo trì chủ thể giấy phép";',
      'placeholder="Tên"',
      'url: "/LicenceManage/Licence/GetLicenceBelongedGridJson"',
      "{ label: 'Tên chủ thể', name: 'belonged'",
      "{ label: 'Người sửa cuối', name: 'LastModifierCode'",
      'url: "/LicenceManage/Licence/DeleteLicenceBelonged"',
      'postData: { keyWord: $("#txt_keyword").val() }',
    ]) expect(belonged).toContain(text);

    const type = readRepo(`${LIC}/LicenceType.cshtml`);
    for (const text of [
      'ViewBag.Title = "Bảo trì loại giấy phép";',
      'placeholder="Tên"',
      'url: "/LicenceManage/Licence/GetLicenceTypeGridJson"',
      "{ label: 'Tên loại', name: 'typeName'",
      "{ label: 'Chủ thể', name: 'belonged'",
      '{ label: "belongedId", name: "belongedId", hidden: true }',
      'url: "/LicenceManage/Licence/DeleteLicenceType"',
    ]) expect(type).toContain(text);
  });

  it('gốc form: ô bắt buộc + câu chặn DataValidate nguyên văn', () => {
    const belongedForm = readRepo(`${LIC}/LicenceBelongedForm.cshtml`);
    for (const text of [
      '<input id="belonged" name="belonged" type="text" class="form-control required" placeholder="Tên chủ thể" />',
      '<input id="zt" name="zt" type="checkbox" checked="checked">',
      '$.modalAlert("Phải nhập tên chủ thể", \'warning\');',
      'url: "/LicenceManage/Licence/SubmitLicenceBelongedForm?keyWord=" + keyWord,',
    ]) expect(belongedForm).toContain(text);

    const typeForm = readRepo(`${LIC}/LicenceTypeForm.cshtml`);
    for (const text of [
      '<option value="">Tất cả</option>',
      '<input id="typeName" name="typeName" type="text" class="form-control required" placeholder="Loại" />',
      'url: "/LicenceManage/Licence/Getbelonged"',
      '$.modalAlert("Phải chọn chủ thể giấy phép", \'warning\');',
      '$.modalAlert("Phải nhập loại", \'warning\');',
      'url: "/LicenceManage/Licence/SubmitLicenceTypeForm?keyWord=" + keyWord,',
    ]) expect(typeForm).toContain(text);
  });

  it('backend: request entity/keyValue + validate + SQL belongedId/tìm tên', () => {
    const requests = readRepo(`${HERP}/Newtouch.Herp.API/Requests/HerpRequests.cs`);
    for (const text of [
      'public class LicenceTypeSubmitRequest : HerpRequestBase',
      'public LicLicenceTypeEntity entity { get; set; }',
      'public class LicenceBelongedSubmitRequest : HerpRequestBase',
      'public LicLicenceBelongedEntity entity { get; set; }',
    ]) expect(requests).toContain(text);

    const api = readRepo(`${HERP}/Newtouch.Herp.API/Controllers/HerpController.cs`);
    for (const text of [
      'Route("LicenceBelongedList")', 'Route("LicenceBelongedSubmit")',
      'Route("LicenceBelongedDelete")', 'Route("LicenceTypeList")',
      'Route("LicenceTypeSubmit")', 'Route("LicenceTypeDelete")',
      'throw Fail("Phải nhập tên chủ thể")',
      'throw Fail("Phải chọn chủ thể giấy phép")',
      'throw Fail("Phải nhập loại")',
      '_licLicenceBelongedRepo.SubmitForm(entity, keyWord)',
      '_licLicenceTypeRepo.SubmitForm(entity, keyWord)',
    ]) expect(api).toContain(text);

    const dmn = readRepo(
      `${HERP}/Newtouch.Herp.Infrastructure/DomainServices/Licence/LicLicenceDmnService.cs`,
    );
    expect(dmn).toContain('lib.belonged, lit.belongedId, lit.zt');
    expect(dmn).toContain(
      "WHERE ''=@keyWord OR lit.Id=@keyWord OR lit.typeName LIKE '%'+@keyWord+'%'",
    );
    const vent = readRepo(
      `${HERP}/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_LicLicenceTypeEntity.cs`,
    );
    expect(vent).toContain('public string belongedId { get; set; }');

    expect(HERP_READ_ACTIONS.LicenceBelongedList).toBe('paged');
    expect(HERP_READ_ACTIONS.LicenceTypeList).toBe('paged');
    expect(HERP_WRITE_ACTIONS.LicenceBelongedSubmit).toBe('ack');
    expect(HERP_WRITE_ACTIONS.LicenceBelongedDelete).toBe('ack');
    expect(HERP_WRITE_ACTIONS.LicenceTypeSubmit).toBe('ack');
    expect(HERP_WRITE_ACTIONS.LicenceTypeDelete).toBe('ack');
  });

  it('cột tường minh đúng colModel, belongedId không hiện', () => {
    expect(LICENCE_BELONGED_COLUMNS.map((c) => c.key)).toEqual([
      'belonged', 'zt', 'CreatorCode', 'CreateTime',
      'LastModifierCode', 'LastModifyTime',
    ]);
    expect(LICENCE_TYPE_COLUMNS.map((c) => c.key)).toEqual([
      'typeName', 'belonged', 'zt', 'CreatorCode', 'CreateTime',
      'LastModifierCode', 'LastModifyTime',
    ]);
    expect(LICENCE_TYPE_COLUMNS.map((c) => c.key)).not.toContain('belongedId');
    expect(LICENCE_BELONGED_COLUMNS[1].format).toEqual({
      '1': 'Hiệu lực', '0': 'Không hiệu lực',
    });
  });

  it('trang giấy phép: 2 panel CRUD đúng action/form/câu chặn gốc', () => {
    const page = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    for (const text of [
      "title: 'Bảo trì chủ thể giấy phép', headingLevel: 2,",
      "action: 'LicenceBelongedList', columns: LICENCE_BELONGED_COLUMNS,",
      "submitAction: 'LicenceBelongedSubmit',",
      "deleteAction: 'LicenceBelongedDelete',",
      "{ name: 'belonged', label: 'Tên chủ thể', required: true, placeholder: 'Tên chủ thể', requiredMessage: 'Phải nhập tên chủ thể' }",
      "title: 'Bảo trì loại giấy phép', headingLevel: 2,",
      "action: 'LicenceTypeList', columns: LICENCE_TYPE_COLUMNS,",
      "submitAction: 'LicenceTypeSubmit',",
      "deleteAction: 'LicenceTypeDelete',",
      "optionsEmptyLabel: 'Tất cả', requiredMessage: 'Phải chọn chủ thể giấy phép'",
      "{ name: 'typeName', label: 'Loại', required: true, placeholder: 'Loại', requiredMessage: 'Phải nhập loại' }",
      "searchFields: [{ name: 'keyWord', label: 'Từ khóa', placeholder: 'Tên' }]",
    ]) expect(page).toContain(text);
    // Panel phụ không thêm h1 thứ hai/trang.
    expect(page.match(/headingLevel: 2/g)).toHaveLength(2);
  });

  it('HerpViews requiredMessage opt-in + payload entity/keyValue, xóa {id}', () => {
    const view = read('src/components/HerpViews.tsx');
    expect(view).toContain('requiredMessage?: string;');
    expect(view).toContain(
      'setError(f.requiredMessage ?? `Trường ${f.label} không được để trống`);',
    );
    expect(view).toContain(
      "config.entityKey === '' ? { ...entity } : { [config.entityKey ?? 'entity']: entity };",
    );
    expect(view).toContain('if (editingId) payload.keyValue = editingId;');
    expect(view).toContain('params: { id: idField }');
    // Prefill Sửa lấy belongedId từ row (backend đã select);
    // dot-1755 qua fallback casing như ô lưới dot-1731.
    expect(view).toContain(
      "f[fld.name] = fmt(herpFallbackCellValue(r, fld.name) ?? '')",
    );
  });

  it('productCode dot-1310 BLOCKED giữ nguyên', () => {
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain('// productCode giữ nguyên (dot-1310 BLOCKED không mở lại).');
  });
});
