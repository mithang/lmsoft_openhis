import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 35 S1 web-base-web: áp mẫu 3 người dùng đã chọn cho
 * web-base-hosp vào khung Base Web — thanh trên xanh biển đậm
 * phẳng #003087, menu ngang trắng ngay dưới, không thanh bên,
 * trắng trong nghiêm túc, nội dung full màn hình không gom giữa,
 * cấm gradient/thẻ nhiều màu/chip màu mè ở khung. Khóa: đủ 33 mục
 * menu tĩnh trong 5 nhóm như cũ, điện thoại có danh mục gọn +
 * điều hướng nhanh, giữ nguyên breadcrumb/phiên/đổi mật khẩu/
 * đăng xuất/chân trang, tiếng Việt có dấu.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shellRaw = read('src/components/Shell.tsx');
const globals = read('src/app/globals.css');
// Bỏ chú thích trước khi kiểm tra lớp trình bày, để chữ trong chú
// thích (ví dụ nhắc "không mx-auto") không bị tính là lớp thật.
const shell = shellRaw
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/.*$/gm, '');

const navBlock = shell.slice(shell.indexOf('const NAV'), shell.indexOf('const BOTTOM_NAV'));
const bottomBlock = shell.slice(
  shell.indexOf('const BOTTOM_NAV'),
  shell.indexOf('export function Shell'),
);
const mau3Block = globals.slice(globals.indexOf('Vòng 35 S1 web-base-web MẪU 3'));

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 35 S1 — khung Base Web mẫu 3', () => {
  it('thanh trên xanh biển đậm phẳng #003087, không thanh bên, không gradient', () => {
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).not.toContain('<aside');
    expect(shell).not.toContain('his-sidebar');
    expect(shell).not.toContain('bg-gradient');
    expect(shell).not.toContain('lg:flex-row');
    expect(shell).not.toContain('lg:w-72');
    expect(mau3Block).toContain('background-color: #003087;');
    expect(mau3Block).toContain('.his-topbar {');
    expect(mau3Block).not.toContain('linear-gradient');
    expect(mau3Block).not.toContain('radial-gradient');
  });

  it('menu ngang trắng dưới thanh trên chứa đủ 33 mục trong 5 nhóm như cũ', () => {
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain('aria-label="Điều hướng chính Base Web"');
    expect(navBlock.match(/href: '\//g)).toHaveLength(33);
    for (const group of [
      'Trang chủ',
      'Quản trị hệ thống',
      'Tổ chức',
      'Dữ liệu cơ bản',
      'Chức năng bổ sung',
    ]) {
      expect(navBlock).toContain(`group: '${group}'`);
    }
    // Mẫu mục đầu/cuối mỗi vùng nghiệp vụ, chống mất mục khi đổi khung.
    for (const href of [
      "'/'",
      "'/tu-dien'",
      "'/quan-tri/nguoi-dung'",
      "'/co-so/ung-dung'",
      "'/du-lieu-co-ban/chung-hau-dong-y'",
      "'/danh-muc-thu-phi'",
      "'/cau-hinh-toan-cuc'",
      "'/phuc-hoi/khoan-thu'",
    ]) {
      expect(navBlock).toContain(`href: ${href}`);
    }
    // Máy tính: nhóm thả xuống từ menu ngang; mục đang xem có chữ.
    expect(shell).toContain('his-menu-details');
    expect(shell).toContain('shadow-[inset_0_-4px_0_#003087]');
    expect(shell).toContain('Đang xem');
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
  });

  it('điện thoại dùng được: danh mục gọn cuộn trong khung + điều hướng nhanh 5 mục', () => {
    expect(shell).toContain('his-nav-details px-2 lg:hidden');
    expect(shell).toContain('Danh mục điều hướng');
    expect(shell).toContain('max-h-[70vh] overflow-y-auto');
    expect(shell).toContain('his-bottom-nav lg:hidden');
    expect(bottomBlock.match(/href: '\//g)).toHaveLength(5);
    // Danh mục tự đóng khi chuyển trang và khi bấm mục.
    expect(shell).toContain("querySelectorAll('details[open]')");
    expect(shell).toContain('onClick={closeMenu}');
  });

  it('nội dung full màn hình: không max-width gom giữa ở main/chân trang', () => {
    expect(shell).toContain('his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6');
    expect(shell).not.toContain('max-w-[1600px]');
    expect(shell).not.toContain('mx-auto');
    expect(mau3Block).toContain('.his-main {');
    expect(mau3Block).toContain('max-width: none;');
    expect(mau3Block).toContain('background-color: #f0f4f5;');
  });

  it('giữ nguyên phiên, đổi mật khẩu, đăng xuất, breadcrumb và chân trang', () => {
    expect(shell).toContain("SHELL_CHANGE_PASSWORD_HREF = '/doi-mat-khau'");
    expect(shell).toContain('showChangePassword ? <ChangePasswordLink /> : null');
    expect(shell).toContain('<LogoutButton />');
    expect(shell).toContain('Đã đăng nhập:');
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(shell).toContain('aria-label="Thông tin cổng quản trị"');
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(shell).toContain('href="#base-web-main-content"');
    expect(shell).toContain('Bỏ qua điều hướng — tới nội dung chính');
  });

  it('tương phản AA và tiếng Việt có dấu trong khung', () => {
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(7);
    expect(contrast('212B32', 'F0F4F5')).toBeGreaterThanOrEqual(7);
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(7);
    expect(shellRaw).toContain('Quản trị dữ liệu cơ sở');
    expect(shellRaw).not.toContain('Quan tri du lieu');
    expect(shellRaw).not.toContain('Danh muc dieu huong');
  });

  it('in ấn ẩn khung mẫu 3, chỉ in nội dung chính', () => {
    expect(mau3Block).toContain('.his-menubar,');
    expect(mau3Block).toContain('display: none !important;');
    expect(mau3Block).toContain('@media (forced-colors: active)');
  });
});
