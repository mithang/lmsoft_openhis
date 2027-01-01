import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 49 — S3 tiếp cận (a11y), nền 1cbd1176d, phạm vi DUY
 * NHẤT LoginForm + LogoutButton + Shell (component khác vòng
 * 47-48 của S2/S3). Không globals.css, không HO71, không secret
 * dạng thật, không đổi endpoint/payload/logic nghiệp vụ, không
 * disabled gốc, không login/đăng xuất thật.
 *
 * Khuyết thật còn sót:
 * (1) LoginForm: khối lỗi dùng AppAlert dùng chung (role="alert"
 *     trong gói ui-web) chỉ mount kèm nội dung khi đã có lỗi —
 *     vùng sống chèn kèm chữ không được thông báo tin cậy, nhất
 *     là lỗi máy chủ/mạng khi focus vẫn ở nút gửi (lỗi ô trống
 *     còn có focus về ô sai + aria-describedby đỡ). Mẫu vòng
 *     33/48: khối lỗi tự vẽ LUÔN mounted (trống sr-only), giữ
 *     nguyên id mrqc-login-error cho aria-describedby, giữ tiêu
 *     đề + chữ lỗi + lớp bẻ chuỗi dài. Gửi lại cùng lỗi máy chủ
 *     thì error bị xóa lúc bắt đầu gửi rồi điền lại vào chính
 *     vùng đã hiện diện nên thông báo lại được.
 * (2) Label-in-Name khi bận: nút gửi LoginForm và nút Đăng xuất
 *     LogoutButton khi đang xử lý chỉ hiện "Đang xử lý…" trơ,
 *     tên truy cập mất ngữ cảnh đăng nhập/đăng xuất (các màn anh
 *     em vòng 37/41/45/48 đã có aria-label bắt đầu bằng đúng chữ
 *     đang hiện). Thêm aria-label khi bận bắt đầu bằng
 *     "Đang xử lý…" + ngữ cảnh; lúc rảnh không aria-label, tên
 *     là đúng chữ đang hiện.
 * (3) Shell: ghi chú "Đang dùng menu cố định" chỉ mount kèm nội
 *     dung sau khi /api/menu lỗi và không có vai trò vùng sống —
 *     người dùng trình đọc màn hình không được biết menu hệ
 *     thống tải lỗi/đang dùng menu cố định. Đổi thành vùng
 *     role="status" luôn mounted (trống sr-only), giữ nguyên
 *     data-testid="static-menu-note" và chữ nhìn thấy.
 *
 * Assertion cũ parent cần cập nhật khi merge: mrqc-r30-s2-ui
 * khóa chuỗi nguyên văn
 * '<div id="mrqc-login-error" className="min-w-0 break-words
 * [overflow-wrap:anywhere]">' — div lỗi nay luôn mounted với
 * role="alert" + className điều kiện theo error (sr-only khi
 * trống) nên chuỗi đó không còn; cập nhật thành chuỗi div mới
 * trong test này (lớp bẻ chuỗi vẫn còn trong nhánh có lỗi).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus
 * trong mã.
 */

const login = readFileSync(join(process.cwd(), 'src/components/LoginForm.tsx'), 'utf8');
const logout = readFileSync(join(process.cwd(), 'src/components/LogoutButton.tsx'), 'utf8');
const shell = readFileSync(join(process.cwd(), 'src/components/Shell.tsx'), 'utf8');

describe('MRQC r49 S3 a11y — LoginForm: vùng alert lỗi luôn mounted', () => {
  it('không còn AppAlert dùng chung chèn kèm nội dung cho lỗi đăng nhập', () => {
    expect(login).not.toContain('<AppAlert');
    expect(login).not.toContain("from '@his-next/ui-web';\nimport { AppButton }");
  });

  it('div lỗi luôn mounted: trống sr-only, có lỗi hiện hộp đỏ bẻ chuỗi dài', () => {
    expect(login).toContain('<div');
    expect(login).toContain('id="mrqc-login-error"');
    expect(login).toContain('role="alert"');
    expect(login).toContain(
      "error\n                ? 'flex min-w-0 items-start gap-3 break-words [overflow-wrap:anywhere] rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800'\n                : 'sr-only'",
    );
    expect(login).toContain('<p className="font-semibold">Đăng nhập thất bại</p>');
    // Khối lỗi không còn mount theo điều kiện {error ? <div ...> : null}
    // (điều kiện chữ bên trong vùng sống luôn mounted thì còn).
    expect(login).not.toContain('{error ? (\n            <div');
  });

  it('hồi quy: focus về ô sai đầu tiên + aria-invalid/describedby + name/autoComplete giữ nguyên', () => {
    expect(login).toContain("setFieldError('username'); setError('Vui lòng nhập tên đăng nhập'); usernameRef.current?.focus();");
    expect(login).toContain("setFieldError('password'); setError('Vui lòng nhập mật khẩu'); passwordRef.current?.focus();");
    expect(login).toContain("aria-describedby={fieldError === 'username' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'password' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain('name="username"');
    expect(login).toContain('autoComplete="username"');
    expect(login).toContain('name="password"');
    expect(login).toContain('autoComplete="current-password"');
  });

  it('Label-in-Name khi bận: aria-label bắt đầu bằng chữ đang hiện + ngữ cảnh đăng nhập', () => {
    expect(login).toContain("aria-label={loading ? 'Đang xử lý… đăng nhập' : undefined}");
    expect(login).toContain("{loading ? 'Đang xử lý…' : 'Đăng nhập'}");
    expect(login).toContain('aria-disabled={loading || undefined}');
    expect(login).toContain('aria-busy={loading || undefined}');
  });
});

describe('MRQC r49 S3 a11y — LogoutButton: Label-in-Name khi bận', () => {
  it('aria-label khi bận bắt đầu bằng chữ đang hiện + ngữ cảnh đăng xuất', () => {
    expect(logout).toContain("aria-label={busy ? 'Đang xử lý… đăng xuất' : undefined}");
    expect(logout).toContain("{busy ? 'Đang xử lý…' : 'Đăng xuất'}");
    expect(logout).toContain('aria-disabled={busy || undefined}');
    expect(logout).toContain('aria-busy={busy || undefined}');
  });

  it('hồi quy: vùng alert lỗi đăng xuất vẫn luôn mounted, trống sr-only', () => {
    expect(logout).toContain(
      "<span role=\"alert\" className={error ? 'max-w-full min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800' : 'sr-only'}>",
    );
  });
});

describe('MRQC r49 S3 a11y — Shell: ghi chú menu cố định là vùng status luôn mounted', () => {
  it('vùng status luôn mounted, trống sr-only, giữ data-testid và chữ nhìn thấy', () => {
    expect(shell).toContain('role="status"');
    expect(shell).toContain('data-testid="static-menu-note"');
    expect(shell).toContain(
      "menuFailed && !realMenu\n            ? 'border-b border-slate-300 border-l-4 border-l-[#003087] bg-white px-4 py-2 text-sm leading-relaxed text-slate-700'\n            : 'sr-only'",
    );
    expect(shell).toContain('<p className="font-semibold">Đang dùng menu cố định.</p>');
    // Không còn mount khối ghi chú theo điều kiện ngoài cùng
    // {menuFailed && !realMenu ? <div ...> : null} (điều kiện chữ
    // bên trong vùng status luôn mounted thì còn).
    expect(shell).not.toContain('{menuFailed && !realMenu ? (\n        <div');
  });

  it('hồi quy: bỏ qua điều hướng + aria-current + Escape trả focus nút nhóm giữ nguyên', () => {
    expect(shell).toContain('href="#mrqc-main-content"');
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
    expect(shell).toContain('groupButtonRefs.current[openGroup]?.focus();');
  });
});
