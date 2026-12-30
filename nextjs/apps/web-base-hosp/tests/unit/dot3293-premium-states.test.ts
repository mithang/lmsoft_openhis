import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3293 (PREMIUM REDESIGN slice E states/login, base aede682b5):
 * redesign premium DataStates + loading + LoginForm, style tự chứa,
 * không đổi auth/session logic, không fake. Khóa nguồn theo tiền lệ
 * dot-3035/dot-3055: skeleton shimmer + reduced-motion, empty-state
 * minh họa SVG + CTA thật do nơi gọi truyền, error-state rõ + nút
 * thử lại chỉ khi có onRetry thật, loading thương hiệu không nút/
 * liên kết, login chia cột gradient + dấu hiệu tin cậy thật + nút
 * hiện/ẩn mật khẩu, vùng bấm ≥44px, tiếng Việt có dấu.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const states = read('src/components/DataStates.tsx');
const loading = read('src/app/loading.tsx');
const login = read('src/components/LoginForm.tsx');

describe('dot-3293 DataStates premium', () => {
  it('khung chờ màu đặc nhịp mờ + reduced-motion + giữ role/chữ mặc định', () => {
    expect(states).toContain('ds-shimmer');
    expect(states).toContain('@keyframes ds-pulse');
    expect(states).not.toContain('linear-gradient');
    expect(states).toContain('prefers-reduced-motion:reduce');
    expect(states).toContain("label = 'Đang tải dữ liệu…'");
    expect(states).toContain('role="status"');
    expect(states).toContain('aria-busy="true"');
    expect(states).toContain('ds-shimmer h-10 w-full');
  });

  it('empty-state: minh họa SVG trang trí + CTA thật từ nơi gọi, không nút giả', () => {
    expect(states).toContain('EmptyIllustration');
    expect(states).toContain('<svg');
    expect(states).toContain('aria-hidden="true"');
    expect(states).toContain('{action}');
    expect(states).toContain('[&_button]:min-h-[48px]');
    expect(states).not.toContain('ZZFAKE');
  });

  it('error-state: biểu tượng + nguyên văn lỗi + Thử lại chỉ khi có onRetry', () => {
    expect(states).toContain("title = 'Không tải được dữ liệu'");
    expect(states).toContain('role="alert"');
    expect(states).toContain('{onRetry ? (');
    expect(states).toContain('onClick={onRetry}');
    expect(states).toContain('min-h-[48px]');
    expect(states).toContain('Thử lại');
    expect(states).toContain('không phải danh sách trống');
  });

  it('tóm tắt lỗi form giữ liên kết ≥44px tới đúng ô sai', () => {
    expect(states).toContain("title = 'Có lỗi cần sửa'");
    expect(states).toContain('min-h-[44px]');
    expect(states).toContain('document.getElementById(e.fieldId)?.focus()');
  });
});

describe('dot-3293 loading thương hiệu premium', () => {
  it('thanh trên xanh đậm + menu ngang + khung chờ, không nút/liên kết', () => {
    expect(loading).toContain('Đang tải trang…');
    expect(loading).toContain('Viet HIS — Base HOSP');
    expect(loading).toContain('w-full bg-[#003087] px-4 py-3 text-white');
    expect(loading).not.toContain('bg-gradient');
    expect(loading).not.toContain('lg:w-72');
    expect(loading).toContain('ld-bar');
    expect(loading).toContain('ld-skeleton');
    expect(loading).toContain('prefers-reduced-motion:reduce');
    expect(loading).toContain('role="status"');
    expect(loading).toContain('src="/icon.svg"');
    expect(loading).not.toContain('<button');
    expect(loading).not.toContain('<a ');
    expect(loading).not.toContain('ZZFAKE');
  });
});

describe('dot-3293 LoginForm premium, logic xác thực nguyên vẹn', () => {
  it('thẻ trắng hẹp vạch xanh đậm + dấu hiệu tin cậy thật + tiếng Việt có dấu', () => {
    expect(login).toContain('max-w-[26rem] border border-slate-200 border-t-4 border-t-[#003087] bg-white');
    expect(login).not.toContain('linear-gradient');
    expect(login).toContain('Xác thực qua hệ thống gốc thật');
    expect(login).toContain('Phiên đăng nhập trượt 30 phút');
    expect(login).toContain('Đăng nhập chung một lần');
    expect(login).toContain('Viet HIS — Quản trị bệnh viện (Base HOSP)');
    expect(login).toContain('prefers-reduced-motion:reduce');
    expect(login).not.toContain('ZZFAKE');
  });

  it('ô nhập/nút premium ≥44px + hiện/ẩn mật khẩu thật tại chỗ', () => {
    expect(login).toContain('min-h-[52px]');
    expect(login).toContain('min-h-[44px]');
    expect(login).toContain("type={showPassword ? 'text' : 'password'}");
    expect(login).toContain('aria-pressed={showPassword}');
    expect(login).toContain("{showPassword ? 'Ẩn' : 'Hiện'}");
    expect(login).toContain('placeholder="Tài khoản đăng nhập"');
    expect(login).toContain('placeholder="Mật khẩu đăng nhập"');
  });

  it('không đổi auth/session: endpoint, must-change, đích next, SSO fail-closed', () => {
    expect(login).toContain("fetch('/api/auth/login'");
    expect(login).toContain("method: 'POST'");
    expect(login).toContain('mustChangePassword');
    expect(login).toContain("router.push('/doi-mat-khau')");
    expect(login).toContain('resolveAdoptTarget(searchParams.get(\'next\'))');
    expect(login).toContain('resolveSsoLoginUrl(');
    expect(login).toContain("failField('username', 'Vui lòng nhập tên đăng nhập')");
    expect(login).toContain("failField('password', 'Vui lòng nhập mật khẩu')");
    expect(login).toContain('Không dùng mã xác minh');
    expect(login).toContain('<span className="sr-only"> (mở tab mới)</span>');
  });
});
