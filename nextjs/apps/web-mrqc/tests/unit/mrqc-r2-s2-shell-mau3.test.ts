import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 2 S2 mẫu 3 (web-mrqc, chỉ Shell/components nav): thanh trên
 * xanh biển đậm phẳng #003087, menu NGANG trắng ngay dưới, bỏ thanh
 * bên teal, nội dung full màn hình, menu điều hướng thật luôn hiện.
 * Khuyết thật trước sửa: Shell là sidebar teal (aside w-64, active
 * bg-teal-700, ghi chú amber), main bị max-w-6xl mx-auto gom giữa,
 * và khi menu hệ thống tải được thì menu điều hướng thật bị thay
 * hẳn bằng danh sách chỉ-để-xem (không bấm đi đâu được).
 */
const shell = readFileSync(join(process.cwd(), 'src/components/Shell.tsx'), 'utf8');

const NAV_HREFS = [
  '/',
  '/ho-so',
  '/ho-so/xem-truoc',
  '/ho-so/cham-diem',
  '/benh-nhan-trung-tam',
  '/chan-doan',
  '/cay-benh-an',
  '/y-lenh',
  '/cay-loai-mau-benh-an',
  '/loai-benh-an',
  '/mau-benh-an',
  '/nhom-drg',
  '/don-xin',
  '/tin-nhan',
  '/hang-muc',
  '/nguoi-dung',
  '/cai-dat',
  '/nhat-ky',
  '/chon-co-so',
  '/thong-bao',
  '/thong-bao-chua-doc',
];

describe('Shell mẫu 3 vòng 2 S2', () => {
  it('không còn sidebar/teal/amber/gradient, không gom nội dung giữa màn hình', () => {
    expect(shell).not.toContain('<aside');
    expect(shell).not.toMatch(/\b(teal|amber)-/);
    expect(shell).not.toContain('gradient');
    expect(shell).not.toContain('max-w-6xl');
    expect(shell).not.toContain('mx-auto');
  });

  it('thanh trên #003087 phẳng + menu ngang trắng + main full màn hình', () => {
    expect(shell).toContain('bg-[#003087]');
    expect(shell).toContain('aria-label="Điều hướng chính MRQC"');
    expect(shell).toContain('flex-wrap');
    // Không cuộn ngang: overflow sẽ cắt danh mục thả xuống của nhóm.
    expect(shell).not.toContain('overflow-x-auto');
    expect(shell).toContain('w-full max-w-none');
    expect(shell).toContain('id="mrqc-main-content"');
  });

  it('menu điều hướng thật đủ 21 mục, có aria-current và badge chưa đọc', () => {
    for (const href of NAV_HREFS) {
      expect(shell, href).toContain(`href: '${href}'`);
    }
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
    expect(shell).toContain('<UnreadNoticeBadge />');
    expect(shell).toContain('href="#mrqc-main-content"');
  });

  it('menu thật luôn hiện kể cả khi menu hệ thống tải được (không bị thay thế)', () => {
    const navIdx = shell.indexOf('aria-label="Điều hướng chính MRQC"');
    const adminIdx = shell.indexOf('data-testid="admin-menu-note"');
    expect(navIdx).toBeGreaterThan(-1);
    expect(adminIdx).toBeGreaterThan(navIdx);
    // Menu hệ thống giữ nguyên testid/ghi chú trung thực, chỉ đổi vị trí.
    expect(shell).toContain('data-testid="real-menu"');
    expect(shell).toContain('data-testid="org-status"');
    expect(shell).toContain('data-testid="static-menu-note"');
  });

  it('nhóm menu ngang thả xuống đóng/mở truy cập được (aria-expanded, Escape)', () => {
    expect(shell).toContain('aria-expanded');
    expect(shell).toContain('aria-haspopup');
    expect(shell).toContain("'Escape'");
  });
});
