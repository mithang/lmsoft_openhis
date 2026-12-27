import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detailsFieldsOf,
  type BaseField,
} from '../../src/components/BaseCrudClient';

/**
 * dot-2852 (review153 slice3) — A404/A436/A442 Details superset
 * readonly (decisions-vn-group34 mục 1, tiền lệ A401/A499/A407):
 * view Details gốc THẬT tồn tại cho cả 3 (không thuộc 56 route
 * chết đã ký bỏ) nhưng client custom (ModuleButton/Role) chưa có
 * Chi tiết chỉ-đọc và trang Staff chưa bật detailsReadonly.
 * - A404 ModuleButton/Details: Name/Code/UrlAddress/px/zt/
 *   Description + audit 4, nạp GetFormJson, readonly, Sửa riêng
 *   chỉ IsRoot như toolbar gốc.
 * - A436 Role/Details: wizard 2 bước, bước 1 Name/Code/px/zt/
 *   Description + audit 4, bước 2 cây quyền chỉ-đọc (disabled),
 *   không Hoàn thành/Lưu, Sửa riêng mở wizard sửa.
 * - A442 Staff/Details: 18 field gốc (OrganizeId/DepartmentCode/
 *   Name/Gender/gh/zc/HeadIcon/MobilePhone/Birthday/WeChat/Email/
 *   px/zt/Description + audit 4). Gốc Staff/Details quên set
 *   readonly (ModuleButton/Role có) — quyết định superset chốt
 *   readonly mặc định nên sửa cả điểm này. OrganizeId không có
 *   trong fields Form (BFF strip organizeid theo session, thêm
 *   vào Form là select giả) nên khai detailsExtraFields chỉ-đọc.
 *   Panel chữ ký/vị trí (ghi được) không hiện ở Details.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const moduleClient = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
const moduleLib = read('src/app/to-chuc/nut-chuc-nang/module-button.ts');
const roleClient = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
const roleLib = read('src/lib/role-permission.ts');
const staffPage = read('src/app/to-chuc/nhan-vien/page.tsx');
const crud = read('src/components/BaseCrudClient.tsx');

const STAFF_DETAILS = [
  'OrganizeId',
  'DepartmentCode',
  'Name',
  'Gender',
  'gh',
  'zc',
  'HeadIcon',
  'MobilePhone',
  'Birthday',
  'WeChat',
  'Email',
  'px',
  'zt',
  'Description',
  'CreatorCode',
  'CreateTime',
  'LastModifierCode',
  'LastModifyTime',
];

describe('dot-2852 A404 ModuleButton/Details chỉ-đọc', () => {
  it('nút Chi tiết mọi người xem + panel readonly đúng field gốc + Sửa riêng IsRoot', () => {
    expect(moduleClient).toContain('module-button-details-btn-');
    expect(moduleClient).toContain('Chi tiết nút');
    expect(moduleClient).toContain('module-button-details-panel');
    expect(moduleClient).toContain('fetchButtonDetails');
    // Đúng nhãn gốc Details.cshtml, gồm audit Người sửa/Thời gian sửa.
    for (const label of [
      'Tên',
      'Mã',
      'Kết nối',
      'Thứ tự',
      'Hiệu lực',
      'Mô tả',
      'Người tạo',
      'Thời gian tạo',
      'Người sửa',
      'Thời gian sửa',
    ]) {
      expect(moduleClient).toContain(label);
    }
    expect(moduleClient).toContain('readOnly');
    expect(moduleClient).toContain('Chế độ chỉ-đọc');
    // Sửa riêng trong panel chỉ khi IsRoot (fake root không sửa nút).
    expect(moduleClient).toContain('module-button-details-edit-btn');
  });

  it('lib nạp Details qua GetFormJson + validate id/module như Form', async () => {
    expect(moduleLib).toContain('export async function fetchButtonDetails');
    expect(moduleLib).toContain('export function buttonDetailsFromRow');
    const lib = await import(
      '../../src/app/to-chuc/nut-chuc-nang/module-button'
    );
    const row = {
      Id: 'b1',
      ModuleId: 'm1',
      Name: 'Thêm',
      Code: 'add',
      UrlAddress: '/add',
      Description: 'mô tả',
      px: 1,
      zt: '1',
      CreatorCode: '000000',
      CreateTime: '2026-01-01',
      LastModifierCode: '000000',
      LastModifyTime: '2026-01-02',
    };
    expect(lib.buttonDetailsFromRow(row, 'm1', 'b1')).toMatchObject({
      id: 'b1',
      name: 'Thêm',
      creatorCode: '000000',
      lastModifyTime: '2026-01-02',
    });
    expect(() => lib.buttonDetailsFromRow(row, 'm2', 'b1')).toThrow();
    expect(() => lib.buttonDetailsFromRow(row, 'm1', 'b2')).toThrow();
  });
});

describe('dot-2852 A436 Role/Details chỉ-đọc wizard 2 bước', () => {
  it('nút Chi tiết + panel readonly bước 1 đúng field gốc + cây quyền disabled + Sửa riêng', () => {
    expect(roleClient).toContain('role-details-btn-');
    expect(roleClient).toContain('Chi tiết vai trò');
    expect(roleClient).toContain('role-details-panel');
    expect(roleClient).toContain('Chế độ chỉ-đọc');
    expect(roleClient).toContain('role-details-edit-btn');
    // Bước 2 cây quyền chỉ-đọc: PermissionTree disabled, không lưu.
    expect(roleClient).toContain('disabled={true}');
    for (const label of [
      'Người tạo',
      'Thời gian tạo',
      'Người sửa',
      'Thời gian sửa',
    ]) {
      expect(roleClient).toContain(label);
    }
  });

  it('roleFormFromData giữ audit 4 cho Details (Form sửa bỏ qua)', async () => {
    expect(roleLib).toContain('CreatorCode: identityText(row.CreatorCode)');
    const lib = await import('../../src/lib/role-permission');
    const parsed = lib.roleFormFromData({
      Id: 'r1',
      OrganizeId: 'org1',
      Name: 'Quản trị',
      Code: 'admin',
      px: 1,
      zt: '1',
      Description: 'ghi chú',
      CreatorCode: '000000',
      CreateTime: '2026-01-01',
      LastModifierCode: '000001',
      LastModifyTime: '2026-01-02',
    });
    expect(parsed).toMatchObject({
      CreatorCode: '000000',
      CreateTime: '2026-01-01',
      LastModifierCode: '000001',
      LastModifyTime: '2026-01-02',
    });
  });
});

describe('dot-2852 A442 Staff/Details chỉ-đọc đúng 18 field gốc', () => {
  it('trang nhân viên bật detailsReadonly + đúng thứ tự field + nhãn gốc', () => {
    expect(staffPage).toContain('detailsReadonly: true');
    expect(staffPage).toContain(
      `detailsFields: [${STAFF_DETAILS.map((n) => `'${n}'`).join(', ')}]`,
    );
    expect(staffPage).toContain("OrganizeId: 'Cơ sở'");
    expect(staffPage).toContain("DepartmentCode: 'Khoa'");
    expect(staffPage).toContain("Name: 'Họ tên'");
    expect(staffPage).toContain("LastModifierCode: 'Người sửa'");
    expect(staffPage).toContain("LastModifyTime: 'Thời gian sửa'");
    // OrganizeId chỉ ở Details qua detailsExtraFields select gốc,
    // không lọt vào fields Form/payload.
    expect(staffPage).toContain('detailsExtraFields:');
    expect(staffPage).toContain("optionsAction: 'Organize_GetChildTreeSelectJson'");
    const fieldsDecl = staffPage.slice(staffPage.indexOf('fields: ['));
    expect(fieldsDecl).not.toContain("{ name: 'OrganizeId'");
  });

  it('detailsFieldsOf gồm extra field đúng vị trí, không đổi khi không khai', () => {
    const fields: BaseField[] = [
      { name: 'Name', label: 'Họ tên' },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
    ];
    const extra: BaseField[] = [
      {
        name: 'OrganizeId',
        label: 'Cơ sở',
        type: 'select',
        optionsAction: 'Organize_GetChildTreeSelectJson',
      },
    ];
    expect(
      detailsFieldsOf(fields, ['OrganizeId', 'Name', 'CreatorCode'], extra).map(
        (f) => f.name,
      ),
    ).toEqual(['OrganizeId', 'Name', 'CreatorCode']);
    expect(
      detailsFieldsOf(fields, ['OrganizeId', 'Name']).map((f) => f.name),
    ).toEqual(['Name']);
  });

  it('panel ghi được (chữ ký/vị trí) ẩn ở Details, Sửa riêng giữ nguyên', () => {
    expect(crud).toContain(
      "config.staffSignaturePreview && formMode !== 'details'",
    );
    expect(crud).toContain("config.staffDutyList && formMode !== 'details'");
    expect(crud).toContain('detailsExtraFields');
  });
});
