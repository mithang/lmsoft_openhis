import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 34 — S3 tiếp cận (a11y), nền e77f92e8e, phạm vi duy
 * nhất src/components/LoginForm.tsx (chọn component này để tránh
 * trùng file S2 đang sửa tràn mobile).
 *
 * Khuyết thật còn sót thuộc họ focus khi lỗi nhập: gửi biểu mẫu
 * với ô bắt buộc trống chỉ gắn aria-invalid + aria-describedby
 * tới khối lỗi role="alert" mà KHÔNG chuyển focus về ô sai đầu
 * tiên — bấm Enter ở ô mật khẩu khi tên đăng nhập trống thì
 * focus vẫn ở ô mật khẩu, người dùng bàn phím/trình đọc màn
 * hình không được đưa tới ô cần sửa và không nghe nhãn + mô tả
 * lỗi của chính ô đó (aria-describedby chỉ đọc khi ô nhận
 * focus); gửi lại cùng một lỗi thì nội dung role="alert" không
 * đổi nên cũng không thông báo lại. Các biểu mẫu anh em đã sửa
 * đúng mẫu này (SysConfigClient codeRef/valueRef.focus(),
 * TinNhanClient getElementById(...).focus()), LoginForm là nơi
 * còn sót. Kèm theo: hai ô thiếu thuộc tính name nên trình quản
 * lý mật khẩu/trình duyệt khó nhận diện mục đích ô dù đã có
 * autoComplete (WCAG 1.3.5 Identify Input Purpose).
 *
 * Sửa tối thiểu trong LoginForm: ref cho từng ô, lỗi trống
 * chuyển focus về đúng ô sai đầu tiên ngay trong onSubmit
 * (không gửi đăng nhập như cũ, không đổi điều kiện kiểm tra),
 * thêm name="username"/name="password". Không đổi endpoint,
 * payload, khóa chống gửi trùng loadingRef, aria-disabled/
 * aria-busy của nút, hay cách xóa lỗi khi gõ lại.
 *
 * Residual trung thực: trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED trong VM — không nhận đã kiểm
 * bằng screen reader, không giả PASS; test chỉ khóa cấu trúc
 * ARIA/focus trong mã nguồn. HangMucClient/ChamDiemClient còn
 * mẫu lỗi-nhập-không-chuyển-focus tương tự, ngoài phạm vi vòng
 * này (tránh trùng file S2), để vòng sau.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const login = read('src/components/LoginForm.tsx');

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r34 S3 a11y — LoginForm lỗi trống chuyển focus về ô sai', () => {
  it('có ref cho cả hai ô và gắn vào đúng ô nhập', () => {
    expect(login).toContain('const usernameRef = useRef<HTMLInputElement>(null);');
    expect(login).toContain('const passwordRef = useRef<HTMLInputElement>(null);');
    expect(login).toContain('ref={usernameRef}');
    expect(login).toContain('ref={passwordRef}');
  });

  it('tên đăng nhập trống: gắn lỗi + focus ô tên đăng nhập, không gửi', () => {
    expect(login).toContain(
      "if (!username.trim()) { setFieldError('username'); setError('Vui lòng nhập tên đăng nhập'); usernameRef.current?.focus(); return; }",
    );
  });

  it('mật khẩu trống: gắn lỗi + focus ô mật khẩu, không gửi', () => {
    expect(login).toContain(
      "if (!password) { setFieldError('password'); setError('Vui lòng nhập mật khẩu'); passwordRef.current?.focus(); return; }",
    );
  });

  it('ô sai vẫn aria-invalid + describedby tới khối lỗi, vòng focus mẫu 3', () => {
    expect(login).toContain("aria-invalid={fieldError === 'username' ? true : undefined}");
    expect(login).toContain("aria-invalid={fieldError === 'password' ? true : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'username' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'password' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain('id="mrqc-login-error"');
    expect(login.split(FOCUS).length - 1).toBeGreaterThanOrEqual(3);
  });

  it('nhận diện mục đích ô: name + autoComplete cho cả hai ô', () => {
    expect(login).toContain('name="username"');
    expect(login).toContain('name="password"');
    expect(login).toContain('autoComplete="username"');
    expect(login).toContain('autoComplete="current-password"');
    expect(login).toContain('type="password"');
  });

  it('giữ nguyên nghiệp vụ: endpoint, payload, khóa gửi trùng, nút aria-disabled', () => {
    expect(login).toContain("fetch('/api/auth/login'");
    expect(login).toContain('body: JSON.stringify({ username, password })');
    expect(login).toContain('if (loadingRef.current) return;');
    expect(login).toContain('aria-disabled={loading || undefined}');
    expect(login).toContain('aria-busy={loading || undefined}');
    expect(login).not.toMatch(/(?<!aria-)disabled=\{/);
    // Gõ lại vẫn xóa lỗi của chính ô đó.
    expect(login).toContain("if (fieldError === 'username') { setFieldError(null); setError(null); }");
    expect(login).toContain("if (fieldError === 'password') { setFieldError(null); setError(null); }");
  });
});
