import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildDetailFormPayload, validateDetailForm, type DetailFormConfig,
} from '@/lib/herp-detail-form';
import { PRODUCT_UNIT_COLUMNS } from '@/lib/danh-muc-grid';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS } from '@/lib/herp-actions';

/**
 * dot-1620 (xếp chồng dot-1614): residual tab Đơn vị khả dụng
 * Product/Form gốc — trước đây Next chỉ xem ProductUnits
 * (distinct dwmc/zhyz, không Id), ProductUnitSubmit/Delete đã
 * có allowlist nhưng không UI. Nay panel vat-tu dùng
 * ProductUnitList (rel entity như GetProductUnitGridJson gốc)
 * + form unitId select/zhyz, Xóa/Xác nhận, sửa nạp dòng
 * (btn_edit), Xóa theo relId (DeleteProductUnit).
 * Gốc SubmitUnit kiểm nhầm #contactName/#telphone (copy
 * Supplier) nên câu chặn không chạy; Next kiểm đúng
 * unitId/zhyz, nguyên văn câu gốc.
 * Tab Thêm đơn vị gốc trùng vat-tu/don-vi (UnitSubmit).
 * productCode dot-1310 BLOCKED không mở lại (khóa ở dưới).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP_WEB = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas';

const UNIT_FORM: DetailFormConfig = {
  title: 'Đơn vị khả dụng', submitAction: 'ProductUnitSubmit',
  entityKey: 'rel', parentParam: 'keyWord', cleanLabel: 'Xóa',
  parentRequiredMessage:
    'Vui lòng gửi thông tin cơ bản của vật tư trước rồi mới sửa đơn vị vật tư',
  fields: [
    {
      name: 'unitId', label: 'Đơn vị', type: 'select', required: true,
      optionsAction: 'UnitSelect', optionsValueKey: 'Id',
      optionsTextKey: 'name', optionsEmptyLabel: '==Vui lòng chọn==',
      derivedTextField: 'unitName', derivedRowField: 'unit',
      requiredMessage: 'Đơn vịlà bắt buộc',
    },
    {
      name: 'zhyz', label: 'Hệ số chuyển đổi', type: 'number',
      required: true, requiredMessage: 'Hệ số chuyển đổi là bắt buộc',
    },
  ],
};

describe('dot-1620 Herp residual tab Đơn vị khả dụng', () => {
  it('gốc Product/Form có tab/ô/nút + SubmitUnit/DeleteUnit/btn_edit', () => {
    const form = readRepo(`${HERP_WEB}/ProductManage/Views/Product/Form.cshtml`);
    for (const id of ['unitId', 'hdId', 'zhyz', 'btn_clean', 'btn_submit']) {
      expect(form).toContain(`id="${id}"`);
    }
    for (const text of [
      'Đơn vị khả dụng', 'Hệ số chuyển đổi', '==Vui lòng chọn==',
      'GetProductUnitGridJson', 'DeleteProductUnit', 'SubmitUnit',
      'btn_edit', 'CleanUnitInput', 'LoadUnit',
      'Vui lòng gửi thông tin cơ bản của vật tư trước rồi mới sửa đơn vị vật tư',
      'Đơn vịlà bắt buộc', 'Hệ số chuyển đổi là bắt buộc',
      // Lỗi gốc: kiểm ô của Supplier, không có ở Product/Form.
      '$("#contactName")', '$("#telphone")',
    ]) {
      expect(form).toContain(text);
    }
    expect(form).not.toContain('id="contactName"');
    // Param gốc SubmitUnit: unitId/unitName/zhyz/keyWord/id.
    for (const key of ['unitId:', 'unitName:', 'zhyz:', 'keyWord:', 'id:']) {
      expect(form).toContain(key);
    }
    expect(form).toContain('data: { relId: p }');
    // Cột lưới gốc: unit + zhyz (Id/unitId hidden).
    expect(form).toContain("label: 'Đơn vị', name: 'unit'");
    expect(form).toContain("label: 'Hệ số chuyển đổi', name: 'zhyz'");

    const ctrl = readRepo(
      `${HERP_WEB}/ProductManage/Controllers/ProductController.cs`,
    );
    expect(ctrl).toContain('GetProductUnitGridJson(string keyWord)');
    expect(ctrl).toContain('DeleteProductUnit(string relId)');
    expect(ctrl).toContain('SubmitUnit(ProductUnitRelVo productUnitRelVo)');

    const api = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Requests/HerpRequests.cs');
    expect(api).toContain('public ProductUnitRelVo rel');
    expect(api).toContain('public string relId');
    expect(HERP_READ_ACTIONS.ProductUnitList).toBe('rows');
    expect(HERP_WRITE_ACTIONS.ProductUnitSubmit).toBe('ack');
    expect(HERP_WRITE_ACTIONS.ProductUnitDelete).toBe('ack');
    expect(PRODUCT_UNIT_COLUMNS.map((c) => c.key)).toEqual(['unit', 'zhyz']);
  });

  it('validate/payload đúng gốc: chặn cha/đơn vị/hệ số, zhyz số, unitName kèm', () => {
    expect(validateDetailForm(UNIT_FORM, {}, ''))
      .toBe(UNIT_FORM.parentRequiredMessage);
    expect(validateDetailForm(UNIT_FORM, { zhyz: '2' }, 'prod1'))
      .toBe('Đơn vịlà bắt buộc');
    expect(validateDetailForm(UNIT_FORM, { unitId: 'u1' }, 'prod1'))
      .toBe('Hệ số chuyển đổi là bắt buộc');
    expect(validateDetailForm(
      UNIT_FORM, { unitId: 'u1', zhyz: '1.5' }, 'prod1',
    )).toBe('Hệ số chuyển đổi phải là số nguyên');
    expect(validateDetailForm(
      UNIT_FORM, { unitId: 'u1', zhyz: '2' }, 'prod1',
    )).toBeNull();
    // Thêm mới: không id, zhyz là số (int gốc), unitName từ option.
    expect(buildDetailFormPayload(
      UNIT_FORM, { unitId: 'u1', unitName: 'Hộp', zhyz: ' 2 ' }, 'prod1', '',
    )).toEqual({
      rel: { unitId: 'u1', unitName: 'Hộp', zhyz: 2, keyWord: 'prod1' },
    });
    // Sửa: kèm id (#hdId); unitName rỗng thì bỏ để backend lấy
    // tên theo unitId (unitName ?? unit.name, '' sẽ lưu tên rỗng).
    expect(buildDetailFormPayload(
      UNIT_FORM, { unitId: 'u1', zhyz: '3' }, 'prod1', 'rel1',
    )).toEqual({
      rel: { unitId: 'u1', zhyz: 3, keyWord: 'prod1', id: 'rel1' },
    });
  });

  it('vat-tu khai detailForm + Xóa relId, HerpViews render select opt-in', () => {
    const page = read('src/app/vat-tu/page.tsx');
    expect(page).toContain(
      "detailAction: 'ProductUnitList', detailParam: 'productId', detailColumns: PRODUCT_UNIT_COLUMNS,",
    );
    expect(page).toContain("detailTitle: 'Đơn vị khả dụng', detailTitleField: 'name'");
    expect(page).toContain("submitAction: 'ProductUnitSubmit'");
    expect(page).toContain("entityKey: 'rel', parentParam: 'keyWord', cleanLabel: 'Xóa'");
    expect(page).toContain("optionsAction: 'UnitSelect', optionsValueKey: 'Id', optionsTextKey: 'name'");
    expect(page).toContain("derivedTextField: 'unitName', derivedRowField: 'unit'");
    expect(page).toContain(
      "detailRowActions: [{ label: 'Xóa', action: 'ProductUnitDelete', params: { relId: 'Id' } }]",
    );
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('key: `detail:${f.name}`');
    expect(views).toContain("f.type === 'select'");
    expect(views).toContain('derivedRowField ?? fld.derivedTextField');
    expect(views).toContain("config.detailForm.cleanLabel ?? 'Xóa trắng'");
    // Tab Thêm đơn vị gốc đã có trang riêng đúng UnitSubmit.
    const donVi = read('src/app/vat-tu/don-vi/page.tsx');
    expect(donVi).toContain("submitAction: 'UnitSubmit'");
    expect(donVi).toContain("{ name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên' }");
  });

  it('productCode dot-1310 BLOCKED giữ nguyên', () => {
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain("{ name: 'productCode', label: 'Mã vật tư', required: true }");
    expect(vatTu).toContain('dot-1310 BLOCKED');
  });
});
