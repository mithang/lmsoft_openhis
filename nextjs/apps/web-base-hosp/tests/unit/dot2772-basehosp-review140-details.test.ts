import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detailsFieldsOf,
  type BaseField,
} from '../../src/components/BaseCrudClient';

/**
 * dot-2772 (review140 slice3) — A401 Module/Details + A499
 * User/Details theo docs/decisions-vn-group34.md muc 1, siet
 * dung goc hon dot-2765 (senior tu approve, quy trinh 6 buoc):
 * - Details chi xem DUNG tap field + nhan cua view Details goc
 *   (Module 12 field gom audit, khong EnName/OrganizeId;
 *   User Account/zt/px, khong mat khau), field disabled,
 *   khong nut Luu, khong dau * bat buoc.
 * - Sua qua Form rieng (A400/A498): nut Sua trong Details mo lai
 *   openEdit(mode 'edit') nap lai GetFormJson, KHONG flip
 *   setFormMode('edit') tai cho tren panel Details.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const menuPage = read('src/app/to-chuc/menu/page.tsx');
const userPage = read('src/app/to-chuc/nguoi-dung/page.tsx');

const MODULE_DETAILS = [
  'ParentId',
  'Name',
  'UrlAddress',
  'Target',
  'Icon',
  'px',
  'zt',
  'Description',
  'CreatorCode',
  'CreateTime',
  'LastModifierCode',
  'LastModifyTime',
];
const USER_DETAILS = ['Account', 'zt', 'px'];

describe('dot-2772 A401/A499 Details dung goc, Sua qua Form rieng', () => {
  it('detailsFieldsOf: dung thu tu khai, gom hideInForm audit, loai password/createOnly/unknown', () => {
    const fields: BaseField[] = [
      { name: 'Name', label: 'Tên' },
      { name: 'EnName', label: 'Tên tiếng Anh' },
      { name: 'UserPassword', label: 'Mật khẩu', type: 'password', createOnly: true },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
      { name: 'zt', label: 'Hiệu lực' },
    ];
    expect(
      detailsFieldsOf(fields, ['zt', 'Name', 'CreatorCode', 'UserPassword', 'KhongCo']).map(
        (f) => f.name,
      ),
    ).toEqual(['zt', 'Name', 'CreatorCode']);
    // khong khai detailsFields = formFields bo hideInForm;
    // dot-2785 siet: password/createOnly khong bao gio o Details
    // ke ca khi khong khai (truoc day assert nay gom UserPassword).
    expect(detailsFieldsOf(fields).map((f) => f.name)).toEqual([
      'Name',
      'EnName',
      'zt',
    ]);
  });

  it('menu A401 khai dung 12 field Details goc + nhan goc, khong EnName trong details', () => {
    expect(menuPage).toContain(
      `detailsFields: [${MODULE_DETAILS.map((n) => `'${n}'`).join(', ')}]`,
    );
    expect(menuPage).toContain("ParentId: 'Cấp trên'");
    expect(menuPage).toContain("UrlAddress: 'Kết nối'");
    expect(menuPage).toContain("Target: 'Mục tiêu'");
    expect(menuPage).toContain("LastModifierCode: 'Người sửa'");
    expect(menuPage).toContain("LastModifyTime: 'Thời gian sửa'");
  });

  it('nguoi-dung A499 khai dung Account/zt/px + zt select Co/Khong nhan Cho phep dang nhap', () => {
    expect(userPage).toContain(
      `detailsFields: [${USER_DETAILS.map((n) => `'${n}'`).join(', ')}]`,
    );
    expect(userPage).toContain('detailsZtSelect: true');
    expect(userPage).toContain("zt: 'Cho phép đăng nhập'");
    expect(crud).toContain('detailsZtSelect?: boolean');
    expect(crud).toContain('<option value="1">Có</option>');
    expect(crud).toContain('<option value="0">Không</option>');
  });

  it('panel details render detailsFieldsOf + nhan detailsLabels, khong dau *', () => {
    expect(crud).toContain('detailsFields?: string[]');
    expect(crud).toContain('detailsLabels?: Record<string, string>');
    expect(crud).toContain(
      "formMode === 'details'\n              ? detailsFieldsOf(config.fields, config.detailsFields, config.detailsExtraFields)",
    );
    expect(crud).toContain("config.detailsLabels?.[f.name]");
    expect(crud).toContain("f.required && formMode !== 'details' ? ' *' : ''");
  });

  it('Sua tu Details mo Form rieng qua openEdit edit, khong flip tai cho', () => {
    expect(crud).not.toContain("setFormMode('edit')");
    expect(crud).toContain('detailsRowRef');
    expect(crud).toContain("if (mode === 'edit' && formMode === 'details') setForm(null);");
    expect(crud).toContain("void openEdit(detailsRowRef.current, panelOpenerRef.current.form ?? undefined, 'edit')");
    // submit van bi chan o details
    expect(crud).toContain(
      "if (!config.submitAction || !form || formMode === 'details' || writeBusyRef.current) return;",
    );
  });

  it('preload nap ca field details (audit) vao form state, payload van formFields', () => {
    expect(crud).toContain('config.detailsExtraFields,');
    expect(crud).toContain('for (const f of formFields(config.fields)) {');
  });
});
