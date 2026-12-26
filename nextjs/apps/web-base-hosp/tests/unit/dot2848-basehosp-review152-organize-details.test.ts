import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detailsFieldsOf,
  type BaseField,
} from '../../src/components/BaseCrudClient';

/**
 * dot-2848 (review152 slice6) — A407 Organize/Details: view Details
 * gốc thật (Views/Organize/Details.cshtml, không thuộc 56 route
 * kế thừa chết đã ký bỏ) nhưng trang /to-chuc chưa bật
 * detailsReadonly nên chưa có nút Chi tiết chỉ-đọc như quyết định
 * docs/decisions-vn-group34.md mục 1 (tiền lệ A401/A499 dot-2772).
 * Khai đúng 17 field + nhãn gốc, loại field chỉ-có-ở-Form
 * (gjjgdm/AllowEdit/ybxzqh*), giữ editGateAllowEdit cho Sửa.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const page = read('src/app/to-chuc/page.tsx');

const ORGANIZE_DETAILS = [
  'ParentId',
  'Name',
  'ShortName',
  'Code',
  'CategoryCode',
  'Email',
  'TelePhone',
  'WeChat',
  'Fax',
  'px',
  'zt',
  'Address',
  'Description',
  'CreatorCode',
  'CreateTime',
  'LastModifierCode',
  'LastModifyTime',
];

describe('dot-2848 A407 Organize/Details chỉ-đọc đúng gốc', () => {
  it('trang tổ chức bật detailsReadonly + đúng 17 field Details gốc', () => {
    expect(page).toContain('detailsReadonly: true');
    expect(page).toContain(
      `detailsFields: [${ORGANIZE_DETAILS.map((n) => `'${n}'`).join(', ')}]`,
    );
    expect(page).toContain("ParentId: 'Cấp trên'");
    expect(page).toContain("Name: 'Tên'");
    expect(page).toContain("Code: 'Mã'");
    expect(page).toContain("CategoryCode: 'Phân loại'");
    expect(page).toContain("LastModifierCode: 'Người sửa'");
    expect(page).toContain("LastModifyTime: 'Thời gian sửa'");
  });

  it('field chỉ-có-ở-Form không lọt vào Details, gate Sửa giữ nguyên', () => {
    const detailsDecl = page.slice(
      page.indexOf('detailsFields:'),
      page.indexOf('detailsLabels:'),
    );
    for (const formOnly of ['gjjgdm', 'AllowEdit', 'ybxzqhCode', 'ybxzqhName']) {
      expect(detailsDecl).not.toContain(`'${formOnly}'`);
    }
    expect(page).toContain('editGateAllowEdit: true');
    expect(page).toContain("formAction: 'Organize_GetFormJson'");
  });

  it('detailsFieldsOf giữ thứ tự gốc + gồm audit hideInForm', () => {
    const fields: BaseField[] = [
      { name: 'ParentId', label: 'Cơ sở cha' },
      { name: 'gjjgdm', label: 'Mã quốc gia' },
      { name: 'Name', label: 'Tên cơ sở' },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
    ];
    expect(
      detailsFieldsOf(fields, ['ParentId', 'Name', 'CreatorCode']).map(
        (f) => f.name,
      ),
    ).toEqual(['ParentId', 'Name', 'CreatorCode']);
  });
});
