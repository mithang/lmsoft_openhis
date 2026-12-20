import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildDetailFormPayload, validateDetailForm, type DetailFormConfig,
} from '@/lib/herp-detail-form';
import { HERP_WRITE_ACTIONS } from '@/lib/herp-actions';

/**
 * dot-1614 (xếp chồng dot-1605): residual tab Người liên hệ
 * Supplier/Form gốc — trước đây Next chỉ xem SupplierContacts,
 * ContactSubmit/ContactDelete đã có allowlist nhưng không UI.
 * Nay panel chi tiết nha-cung-cap có form Họ tên* / Di động* /
 * Chức vụ/Điện thoại cố định/Email + Xóa trắng/Xác nhận, sửa
 * nạp dòng lên ô (btn_edit), cột Thao tác Xóa (DeleteContacts).
 * productCode dot-1310 BLOCKED không mở lại (khóa ở dưới).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP_WEB = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas';

const CONTACT_FORM: DetailFormConfig = {
  title: 'Người liên hệ', submitAction: 'ContactSubmit',
  entityKey: 'contact', parentParam: 'keyWord',
  parentRequiredMessage:
    'Vui lòng lưu thông tin cơ bản của nhà cung cấp trước khi sửa thông tin người liên hệ',
  fields: [
    { name: 'contactName', label: 'Họ tên', required: true, placeholder: 'Vui lòng nhập tên', requiredMessage: 'Họ tên người liên hệ là bắt buộc' },
    { name: 'telphone', label: 'Di động', required: true, requiredMessage: 'Số di động của người liên hệ là bắt buộc' },
    { name: 'duties', label: 'Chức vụ' },
    { name: 'phone', label: 'Điện thoại cố định' },
    { name: 'email', label: 'Email' },
  ],
};

describe('dot-1614 Herp residual tab Người liên hệ', () => {
  it('gốc Supplier/Form có tab/ô/nút + SubmitContact/DeleteContacts', () => {
    const form = readRepo(`${HERP_WEB}/SupplierManage/Views/Supplier/Form.cshtml`);
    for (const id of ['contactName', 'hdId', 'telphone', 'duties', 'phone', 'email', 'btn_clean', 'btn_submit']) {
      expect(form).toContain(`id="${id}"`);
    }
    for (const text of [
      'Người liên hệ', 'Họ tên', 'Di động', 'Chức vụ', 'Điện thoại cố định',
      'Xóa trắng', 'Xác nhận', 'DeleteContacts', 'btn_edit',
      'Vui lòng lưu thông tin cơ bản của nhà cung cấp trước khi sửa thông tin người liên hệ',
      'Họ tên người liên hệ là bắt buộc',
      'Số di động của người liên hệ là bắt buộc',
    ]) {
      expect(form).toContain(text);
    }
    // Param gốc SubmitContact: đủ 5 ô + keyWord + id (#hdId).
    for (const key of ['contactName:', 'telphone:', 'duties:', 'phone:', 'email:', 'keyWord:', 'id:']) {
      expect(form).toContain(key);
    }
    const api = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Requests/HerpRequests.cs');
    expect(api).toContain('public SupplierContactVO contact');
    expect(HERP_WRITE_ACTIONS.ContactSubmit).toBe('ack');
    expect(HERP_WRITE_ACTIONS.ContactDelete).toBe('ack');
  });

  it('validate/payload đúng gốc: chặn cha rỗng, Họ tên, Di động; đủ ô kể cả rỗng', () => {
    expect(validateDetailForm(CONTACT_FORM, {}, ''))
      .toBe(CONTACT_FORM.parentRequiredMessage);
    expect(validateDetailForm(CONTACT_FORM, { contactName: ' ', telphone: '090' }, 'sup1'))
      .toBe('Họ tên người liên hệ là bắt buộc');
    expect(validateDetailForm(CONTACT_FORM, { contactName: 'A' }, 'sup1'))
      .toBe('Số di động của người liên hệ là bắt buộc');
    expect(validateDetailForm(CONTACT_FORM, { contactName: 'A', telphone: '090' }, 'sup1'))
      .toBeNull();
    // Thêm mới: không id, ô phụ rỗng vẫn gửi '' (xóa trắng được khi sửa).
    expect(buildDetailFormPayload(
      CONTACT_FORM, { contactName: ' A ', telphone: '090' }, 'sup1', '',
    )).toEqual({
      contact: {
        contactName: 'A', telphone: '090', duties: '', phone: '', email: '',
        keyWord: 'sup1',
      },
    });
    // Sửa: kèm id (#hdId) để backend rẽ UpdateContact.
    expect(buildDetailFormPayload(
      CONTACT_FORM,
      { contactName: 'A', telphone: '090', duties: 'TP', phone: '024', email: 'a@b.c' },
      'sup1', 'ct1',
    )).toEqual({
      contact: {
        contactName: 'A', telphone: '090', duties: 'TP', phone: '024',
        email: 'a@b.c', keyWord: 'sup1', id: 'ct1',
      },
    });
  });

  it('nha-cung-cap khai detailForm + Xóa ContactDelete, HerpViews render opt-in', () => {
    const page = read('src/app/nha-cung-cap/page.tsx');
    expect(page).toContain("detailTitle: 'Người liên hệ', detailTitleField: 'name'");
    expect(page).toContain("submitAction: 'ContactSubmit'");
    expect(page).toContain("entityKey: 'contact', parentParam: 'keyWord'");
    const order = ['contactName', 'telphone', 'duties', 'phone', 'email'].map(
      (n) => page.indexOf(`{ name: '${n}'`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page).toContain(
      "detailRowActions: [{ label: 'Xóa', action: 'ContactDelete', params: { id: 'Id' } }]",
    );
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('validateDetailForm(cfg, detailForm, parentId)');
    expect(views).toContain('buildDetailFormPayload(cfg, detailForm, parentId, detailEditingId)');
    expect(views).toContain('Xóa trắng');
    expect(views).toContain('Xác nhận');
    // Panel không khai detailForm giữ nguyên chỉ xem (opt-in).
    expect(views).toContain('{config.detailForm ? (');
  });

  it('productCode dot-1310 BLOCKED giữ nguyên', () => {
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain("{ name: 'productCode', label: 'Mã vật tư', required: true }");
    expect(vatTu).toContain('dot-1310 BLOCKED');
  });
});
