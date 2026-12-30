import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { shellDropdownNeedsFlip } from '@/components/Shell';

/**
 * Vòng 40 S1 web-base-web: rà soát khung mẫu 3 (thanh trên xanh
 * biển đậm phẳng #003087, menu ngang trắng, không thanh bên, nội
 * dung full màn hình không gom giữa, trắng trong nghiêm túc ít
 * màu) và khóa ba defect đã sửa trong Shell.tsx: danh mục thả
 * xuống nhóm cuối tràn mép phải ở bề rộng máy tính vừa, cuộn
 * danh mục lan sang trang phía sau, trạng thái mở của menu bị ẩn
 * bật lại khi qua ngưỡng máy tính-điện thoại.
 */
const shellRaw = readFileSync(
  join(process.cwd(), 'src/components/Shell.tsx'),
  'utf8',
);
// Bỏ chú thích để chữ trong chú thích không bị tính là lớp thật.
const shell = shellRaw
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/.*$/gm, '');

describe('vòng 40 S1 — khung Shell mẫu 3', () => {
  it('lật neo danh mục thả xuống khi mép phải vượt cửa sổ trừ đệm 16px', () => {
    // Nhóm cuối menu ngang ở bề rộng 1024px: mép trái khoảng
    // 746px cộng khung rộng 320px thành 1066px, vượt mép phải.
    expect(shellDropdownNeedsFlip(1066, 1024)).toBe(true);
    // Đúng đệm an toàn thì chưa cần lật, hơn một điểm ảnh thì lật.
    expect(shellDropdownNeedsFlip(1008, 1024)).toBe(false);
    expect(shellDropdownNeedsFlip(1009, 1024)).toBe(true);
    // Màn hình rộng, danh mục nằm gọn trong khung thì giữ neo trái.
    expect(shellDropdownNeedsFlip(1066, 1440)).toBe(false);
    expect(shellDropdownNeedsFlip(336, 390)).toBe(false);
  });

  it('đo và lật neo khi mở nhóm, đo lại khi đổi kích thước cửa sổ', () => {
    expect(shell).toContain('positionShellDropdown(opened)');
    expect(shell).toContain("dropdown.style.left = 'auto'");
    expect(shell).toContain("dropdown.style.right = '0'");
    expect(shell).toContain('resetShellDropdown(details)');
    expect(shell).toContain("window.addEventListener('resize', onResize)");
    expect(shell).toContain(
      "window.removeEventListener('resize', onResize)",
    );
    // Khung thả xuống vẫn rộng cố định và không vượt màn hình.
    expect(shell).toContain('w-80 max-w-[calc(100vw-2rem)]');
  });

  it('qua ngưỡng máy tính-điện thoại thì đóng hết menu đang mở', () => {
    expect(shell).toContain(
      "window.matchMedia('(min-width: 1024px)')",
    );
    expect(shell).toContain(
      "desktopQuery.addEventListener('change', onBreakpointChange)",
    );
    expect(shell).toContain(
      "desktopQuery.removeEventListener('change', onBreakpointChange)",
    );
    expect(shell).toContain('const onBreakpointChange = () => closeAllMenus()');
  });

  it('cuộn trong danh mục không lan sang trang phía sau', () => {
    const contained = shell.match(/overscroll-contain/g) ?? [];
    // Một cho danh mục thả xuống máy tính, một cho menu điện thoại.
    expect(contained).toHaveLength(2);
    expect(shell).toContain('max-h-[70vh] overflow-y-auto overscroll-contain');
  });

  it('giữ nguyên mẫu 3: thanh trên xanh biển đậm, menu ngang, không thanh bên, nội dung full màn hình', () => {
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain(
      'his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6',
    );
    expect(shell).not.toContain('<aside');
    expect(shell).not.toContain('his-sidebar');
    expect(shell).not.toContain('bg-gradient');
    expect(shell).not.toContain('mx-auto');
    expect(shell).toContain('<LogoutButton />');
  });

  it('tiếng Việt có dấu đầy đủ trong nội dung hiển thị của khung', () => {
    expect(shellRaw).toContain('Quản trị dữ liệu cơ sở');
    expect(shellRaw).toContain('Danh mục điều hướng');
    expect(shellRaw).toContain('Đổi mật khẩu');
    expect(shellRaw).not.toContain('Quan tri du lieu');
    expect(shellRaw).not.toContain('Danh muc dieu huong');
  });
});
