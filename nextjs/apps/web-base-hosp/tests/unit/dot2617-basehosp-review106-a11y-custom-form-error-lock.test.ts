import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2617 (review106 X-21 a11y residual, slice3): residual ghi rõ ở
 * dot-2614 — form riêng ngoài BaseCrudClient chưa gắn lỗi từng ô.
 * Audit tại base aabbbc9cb (trừ Shell.tsx): chỉ BaseCrudClient +
 * AntibioticTypeClient có aria-invalid. LoginForm/ChangePasswordClient/
 * ModuleButtonClient/RoleClient đều validate dừng ở lỗi đầu tiên rồi
 * chỉ hiện banner role="alert", focus ở nút gửi, ô sai không
 * aria-invalid/aria-describedby (WCAG 2.2 AA 3.3.1/3.3.2/1.3.1);
 * ChangePassword dấu " *" chưa required chương trình; ConsultClient
 * ô Số phòng khám * có required nhưng hint chưa aria-describedby/
 * aria-required; NoticeSendForm 2 ô bắt buộc (nút gửi khóa khi trống)
 * chưa required/aria-required.
 *
 * Nghiên cứu app tương tự: GOV.UK/NHS design system + tiền lệ
 * BaseCrudClient dot-2614 — giữ banner, thêm lỗi inline cạnh ô,
 * aria-invalid + aria-describedby trỏ thông báo, focus ô sai đầu
 * tiên, xóa lỗi khi sửa ô đó. Senior UI/UX tự approve: không đổi
 * nhãn/validate/payload/flow; lỗi máy chủ không gắn ô cụ thể.
 * Residual: form riêng còn lại (CommonLibraryTabs/ItemsDataByType/
 * BaseDot160Tools…), Shell aside (parent), live desktop/mobile +
 * screen reader thật thuộc web-checker — X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const login = read('src/components/LoginForm.tsx');
const changePw = read('src/app/to-chuc/nguoi-dung/ChangePasswordClient.tsx');
const moduleButton = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
const consult = read('src/app/he-thong/tu-van/ConsultClient.tsx');
const notice = read('src/components/NoticeSendForm.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-2617 X-21 form riêng: lỗi từng ô + focus', () => {
  it('LoginForm: validate trống qua failField, 2 ô id/aria-invalid/describedby/inline', () => {
    expect(login).toContain("failField('username', 'Vui lòng nhập tên đăng nhập')");
    expect(login).toContain("failField('password', 'Vui lòng nhập mật khẩu')");
    expect(login).not.toContain("setError('Vui lòng nhập tên đăng nhập')");
    expect(count(login, 'aria-invalid={fieldError?.name ===')).toBe(2);
    expect(count(login, 'aria-describedby={fieldError?.name ===')).toBe(2);
    expect(login).toContain('id="login-username-error"');
    expect(login).toContain('id="login-password-error"');
    expect(count(login, 'aria-required="true"')).toBe(2);
    expect(login).toContain('requestAnimationFrame');
  });

  it('ChangePassword: required chương trình + lỗi gắn đúng ô mới/xác nhận + focus', () => {
    expect(count(changePw, 'aria-required="true"')).toBe(2);
    expect(count(changePw, 'required')).toBeGreaterThanOrEqual(2);
    expect(changePw).toContain('failField(');
    expect(changePw).toContain("'renewpwd'");
    expect(count(changePw, 'aria-invalid={fieldError?.name ===')).toBe(2);
    expect(changePw).toContain('id="change-password-newpwd-error"');
    expect(changePw).toContain('id="change-password-renewpwd-error"');
    expect(changePw).not.toContain('setError(invalid)');
  });

  it('ModuleButton: lỗi tên/mã/thứ tự gắn ô tương ứng, không banner trần', () => {
    expect(moduleButton).toContain('failField(');
    expect(moduleButton).not.toContain('setError(invalid)');
    expect(count(moduleButton, 'aria-invalid={fieldError?.name ===')).toBe(3);
    expect(moduleButton).toContain('id="module-button-name-error"');
    expect(moduleButton).toContain('id="module-button-code-error"');
    expect(moduleButton).toContain('id="module-button-px-error"');
    expect(count(moduleButton, 'aria-required="true"')).toBe(2);
  });

  it('Role: lỗi Tên/Thứ tự ở cả Bước tiếp + Hoàn thành qua failField', () => {
    expect(count(role, 'failStep1(')).toBeGreaterThanOrEqual(3); // định nghĩa + 2 điểm validate
    expect(role).not.toContain('setError(invalid)');
    expect(count(role, 'aria-invalid={fieldError?.name ===')).toBe(2);
    expect(role).toContain('id="role-name-error"');
    expect(role).toContain('id="role-px-error"');
  });

  it('mỗi form xóa lỗi ô khi sửa ô đó', () => {
    for (const src of [login, changePw, moduleButton, role]) {
      expect(src).toContain('clearFieldError(');
      expect(src).toContain('setFieldError(null)');
    }
  });

  it('Consult Số phòng khám + NoticeSendForm: required/aria-required/describedby hint', () => {
    expect(consult).toContain('aria-required="true"');
    // dot-2628: describedby gồm hint + lỗi inline khi zssl sai.
    expect(consult).toContain("'consult-zssl-hint consult-zssl-error' : 'consult-zssl-hint'");
    expect(consult).toContain('id="consult-zssl-hint"');
    expect(count(notice, 'aria-required="true"')).toBe(2);
    expect(count(notice, 'required')).toBeGreaterThanOrEqual(2);
  });
});
