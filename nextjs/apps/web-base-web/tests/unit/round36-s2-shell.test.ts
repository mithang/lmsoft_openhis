import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 36 S2 web-base-web: rà soát khung mẫu 3 (thanh trên xanh
 * biển đậm phẳng, menu ngang, không thanh bên, nội dung full màn
 * hình không gom giữa, trắng chủ đạo, không gradient) và khóa ba
 * defect đã sửa: nhiều nhóm menu mở chồng nhau, bấm ngoài/phím
 * Escape không đóng menu, danh mục thả xuống phình quá mép màn
 * hình. Giữ nguyên đủ mục menu, phiên, đổi mật khẩu, đăng xuất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shellRaw = read('src/components/Shell.tsx');
const layoutRaw = read('src/app/layout.tsx');
// Bỏ chú thích để chữ trong chú thích không bị tính là lớp thật.
const strip = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const shell = strip(shellRaw);
const layout = strip(layoutRaw);
const navBlock = shell.slice(
  shell.indexOf('const NAV'),
  shell.indexOf('const BOTTOM_NAV'),
);

describe('vòng 36 S2 — khung Shell/Layout mẫu 3', () => {
  it('thanh trên xanh biển đậm phẳng, menu ngang trắng, không thanh bên/gradient', () => {
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).not.toContain('<aside');
    expect(shell).not.toContain('his-sidebar');
    expect(shell).not.toContain('bg-gradient');
    expect(shell).not.toContain('linear-gradient');
    expect(layout).not.toContain('bg-gradient');
  });

  it('nội dung full màn hình, thân trang trắng phẳng không gom giữa', () => {
    expect(shell).toContain(
      'his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6',
    );
    expect(shell).not.toContain('mx-auto');
    expect(shell).not.toContain('max-w-[1600px]');
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain(
      'className="min-h-screen w-full bg-white bg-none text-[#212b32]"',
    );
    expect(layout).not.toContain('mx-auto');
  });

  it('mở một nhóm menu thì đóng các nhóm còn lại', () => {
    expect(shell).toContain('const closeOtherMenus');
    expect(shell).toContain('if (!opened.open) return;');
    expect(shell).toContain('if (d !== opened)');
    expect(shell).toContain(
      '<details className="his-menu-details" onToggle={closeOtherMenus}>',
    );
  });

  it('bấm ra ngoài thanh menu hoặc nhấn Escape thì đóng menu, có gỡ lắng nghe', () => {
    expect(shell).toContain("event.key === 'Escape'");
    expect(shell).toContain('!menubarRef.current.contains(event.target as Node)');
    expect(shell).toContain("document.addEventListener('keydown', onKeyDown)");
    expect(shell).toContain(
      "document.addEventListener('pointerdown', onPointerDown)",
    );
    expect(shell).toContain(
      "document.removeEventListener('keydown', onKeyDown)",
    );
    expect(shell).toContain(
      "document.removeEventListener('pointerdown', onPointerDown)",
    );
    // Vẫn tự đóng khi chuyển trang và khi bấm một mục như cũ.
    expect(shell).toContain("querySelectorAll('details[open]')");
    expect(shell).toContain('onClick={closeMenu}');
  });

  it('danh mục thả xuống rộng cố định, không vượt quá chiều ngang màn hình', () => {
    expect(shell).toContain('w-80 max-w-[calc(100vw-2rem)]');
    expect(shell).not.toContain('min-w-72');
    expect(shell).toContain('max-h-[70vh]');
  });

  it('giữ nguyên đủ 33 mục menu, phiên, đổi mật khẩu và đăng xuất', () => {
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
    expect(shell).toContain("SHELL_CHANGE_PASSWORD_HREF = '/doi-mat-khau'");
    expect(shell).toContain('showChangePassword ? <ChangePasswordLink /> : null');
    expect(shell).toContain('<LogoutButton />');
    expect(shell).toContain('Đã đăng nhập:');
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(shell).toContain('aria-label="Điều hướng chính Base Web"');
    expect(shell).toContain('aria-label="Điều hướng nhanh"');
  });

  it('tiếng Việt có dấu trong khung và bố cục gốc', () => {
    expect(shellRaw).toContain('Quản trị dữ liệu cơ sở');
    expect(shellRaw).toContain('Danh mục điều hướng');
    expect(shellRaw).not.toContain('Quan tri du lieu');
    expect(shellRaw).not.toContain('Danh muc dieu huong');
    expect(layoutRaw).toContain('Quản trị dữ liệu cơ sở');
    expect(layoutRaw).not.toContain('Quan tri du lieu');
  });
});
