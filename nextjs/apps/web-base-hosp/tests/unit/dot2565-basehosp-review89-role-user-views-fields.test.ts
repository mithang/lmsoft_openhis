import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2565 review89 slice2 (X-02): đối chiếu field/label/placeholder/
 * validation từng view họ Role + User (tiếp Staff dot-2560,
 * Department/Organize dot-2563; disjoint dot-2562 role-assignment
 * submit/relations). 12 view gốc: Role Index/Form/Details/Users,
 * User Index/Form/Details/PersonalInfo/RevisePassword/Roles/
 * Selector/CorrelationPharmacy. Đích Next: /to-chuc/vai-tro +
 * /to-chuc/nguoi-dung. Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này (trang quản trị người dùng BaseCrudClient):
 * keyword thiếu keywordPlaceholder nên rơi mặc định "Tìm theo mã /
 * tên" thay vì nguyên văn User/Index "Họ tên/Tài khoản/Mã nhân
 * viên/Điện thoại"; Account thiếu placeholder (mặc định trùng nhãn
 * "Tài khoản") thay vì "Vui lòng nhập tài khoản" (User/Form +
 * Details); px placeholder trùng nhãn "Thứ tự" thay vì rỗng như gốc.
 * Senior tự approve: placeholder/keyword là gợi ý nguyên văn gốc,
 * không trùng nhãn (pattern form admin HIS hiện đại, tiền lệ
 * dot-2560/2563); nhãn rõ nghĩa đã khóa cũ ("Mật khẩu ban đầu",
 * createOnly) giữ; required fail-closed giữ nguyên.
 * Residual ghi docs/views-matrix.md mục Role/User: OrganizeId Role
 * Form ép org phiên; thứ tự cột User gộp một fields[]; UsersClient
 * đọc riêng placeholder khác gốc; RevisePassword đặt lại mật khẩu
 * người khác không mở qua API dịch vụ (A346 PARTIAL giữ nguyên);
 * Role/Users DEAD-AT-ORIGIN + Details hai họ Details-superset/56
 * không tự promote.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const roleClient = src('src/app/to-chuc/vai-tro/RoleClient.tsx');
const userPage = src('src/app/to-chuc/nguoi-dung/page.tsx');
const changePw = src('src/app/to-chuc/nguoi-dung/ChangePasswordClient.tsx');
const matrix = src('docs/views-matrix.md');

const VIEWS = [
  'Views/Role/Index.cshtml',
  'Views/Role/Form.cshtml',
  'Views/Role/Details.cshtml',
  'Views/Role/Users.cshtml',
  'Views/User/Index.cshtml',
  'Views/User/Form.cshtml',
  'Views/User/Details.cshtml',
  'Views/User/PersonalInfo.cshtml',
  'Views/User/RevisePassword.cshtml',
  'Views/User/Roles.cshtml',
  'Views/User/Selector.cshtml',
  'Views/User/CorrelationPharmacy.cshtml',
];

function formLabels(cshtml: string): string[] {
  return [...cshtml.matchAll(/class="formTitle"[^>]*>([\s\S]*?)<\/(?:th|td)>/g)].map(
    (m) =>
      m[1]
        .replace(/<[^>]+>/g, '')
        .replace(/\*/g, '')
        .trim()
        .replace(/:$/, ''),
  );
}

describe('dot2565 X-02 họ Role/User views fields', () => {
  it('12 view gốc tồn tại và matrix có mục X-02 họ Role/User', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain('## X-02 họ Role/User (review89, dot-2565)');
    for (const v of VIEWS) {
      expect(matrix, v).toContain(v.replace('Views/', ''));
    }
  });

  it('Role Form: nhãn/required/placeholder gốc khớp RoleClient', () => {
    const form = view('Views/Role/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Tên',
      'Mã',
      'Thứ tự hiển thị',
      'Tùy chọn',
      'Ghi chú',
    ]);
    expect(form).toContain('placeholder="Vui lòng nhập tên"');
    expect(form).toMatch(/id="Name"[^>]*class="form-control required"/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    for (const label of ['Tên', 'Mã', 'Thứ tự hiển thị', 'Hiệu lực', 'Ghi chú']) {
      expect(roleClient, label).toContain(label);
    }
    expect(roleClient).toContain('placeholder="Vui lòng nhập tên"');
    expect(roleClient).toContain('1. Thông tin vai trò');
    expect(roleClient).toContain('2. Quyền chức năng');
  });

  it('Role Index: keyword + cột gốc khớp lưới RoleClient', () => {
    const index = view('Views/Role/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã"');
    const cols = [...index.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(cols).toEqual([
      'Khóa chính',
      'Tên',
      'Mã',
      'Ghi chú',
      'Hiệu lực',
      'Người tạo',
      'Thời gian tạo',
      'Sửa cuối',
      'Thời gian sửa cuối',
      'Thứ tự',
    ]);
    expect(roleClient).toContain('placeholder="Tên/Mã"');
    for (const col of cols.slice(1)) {
      expect(roleClient, col).toContain(`>${col}</th>`);
    }
  });

  it('User Form: required + placeholder gốc khớp config quản trị', () => {
    const form = view('Views/User/Form.cshtml');
    // 'Tùy chọn' đầu là row LanguageType bị comment @* *@ ở gốc.
    expect(formLabels(form)).toEqual([
      'Tài khoản',
      'Tùy chọn',
      'Mật khẩu',
      'Tùy chọn',
      'Thứ tự',
    ]);
    expect(form).toContain('@*<tr>');
    expect(form).toContain('placeholder="Vui lòng nhập tài khoản"');
    expect(form).toContain('placeholder="Vui lòng nhập mật khẩu"');
    expect(form).toMatch(/id="px"[^>]*placeholder=""/);
    expect(userPage).toContain(
      "name: 'Account', label: 'Tài khoản', required: true, placeholder: 'Vui lòng nhập tài khoản'",
    );
    expect(userPage).toContain("placeholder: 'Vui lòng nhập mật khẩu'");
    expect(userPage).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(userPage).toContain("name: 'zt', label: 'Hiệu lực'");
  });

  it('User Index: keyword nguyên văn gốc + cột có trong fields[]', () => {
    const index = view('Views/User/Index.cshtml');
    expect(index).toContain(
      'placeholder="Họ tên/Tài khoản/Mã nhân viên/Điện thoại"',
    );
    expect(userPage).toContain(
      "keywordPlaceholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại'",
    );
    const cols = [...index.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const col of cols.filter((c) => c !== 'Khóa chính' && c !== 'OrganizeId')) {
      expect(userPage, col).toContain(`label: '${col}'`);
    }
  });

  it('PersonalInfo/RevisePassword: nhãn + validation gốc khớp Next', () => {
    const personal = view('Views/User/PersonalInfo.cshtml');
    for (const label of ['Tài khoản', 'Mật khẩu mới', 'Xác nhận mật khẩu mới']) {
      expect(personal, label).toContain(`<label>${label}</label>`);
      expect(changePw, label).toContain(label);
    }
    expect(personal).toContain('6-16 ký tự, phải bao gồm chữ cái và số');
    expect(changePw).toContain('6-16 ký tự, phải bao gồm chữ cái và số');
    expect(changePw).toContain('validatePersonalPassword');
    const revise = view('Views/User/RevisePassword.cshtml');
    expect(revise).toContain('placeholder="Vui lòng nhập mật khẩu mới"');
    expect(matrix).toContain('RevisePassword');
    expect(matrix).toContain('A346 PARTIAL giữ nguyên');
  });

  it('residual + không tự promote Details/56/dead ghi trong matrix', () => {
    for (const s of [
      'OrganizeId Role Form ép org phiên',
      'một fields[]',
      'Role/Users DEAD-AT-ORIGIN giữ nguyên',
      'Details Role/User Details-superset/56 giữ nguyên',
      'Mật khẩu ban đầu',
    ]) {
      expect(matrix, s).toContain(s);
    }
  });
});
