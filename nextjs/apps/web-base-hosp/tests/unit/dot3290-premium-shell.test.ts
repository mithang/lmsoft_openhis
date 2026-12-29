import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3290 premium redesign slice B (Shell): sidebar tối gradient +
 * khối thương hiệu/logo mark, nav phân đoạn + pill active/vạch
 * accent/hover, header sticky kính mờ + breadcrumb cấp portal +
 * chip người dùng, mobile drawer cuộn riêng + safe-area. Chỉ sửa
 * Shell.tsx + test này: CSS tự chứa phạm vi .bh-shell trong file,
 * không sửa globals.css/DynamicMenuNav, không đổi logic menu/phiên/
 * route. Portal không có route tìm kiếm toàn cục nên không nút/ô
 * tìm kiếm giả; liên kết header chỉ tới Trang chủ/Thông báo thật.
 */
const appRoot = join(__dirname, '..', '..');
const shell = readFileSync(
  join(appRoot, 'src', 'components', 'Shell.tsx'),
  'utf8',
);

describe('dot-3290 Shell premium: sidebar + thương hiệu', () => {
  it('sidebar gradient tối, logo mark SVG currentColor, không emoji', () => {
    expect(shell).toContain('from-teal-950');
    expect(shell).toContain('to-slate-900');
    expect(shell).toContain('Viet HIS — Base HOSP');
    expect(shell).toContain('Quản trị bệnh viện');
    expect(shell).toContain('stroke="currentColor"');
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('nav phân đoạn rõ, active pill gradient + vạch accent, hover', () => {
    expect(shell).toContain('Điều hướng theo quyền');
    expect(shell).toContain('.bh-shell aside nav li > p');
    expect(shell).toContain('.bh-shell aside nav a.his-nav-active');
    expect(shell).toContain('inset 4px 0 0 #5eead4');
    expect(shell).toContain('.bh-shell aside nav a:hover');
    expect(shell).toContain('border-radius: 12px');
    // CSS nav phạm vi aside để không nhuộm breadcrumb header.
    expect(shell).not.toContain('.bh-shell nav a {');
  });

  it('chip người dùng chỉ dùng userCode thật, không bịa tổ chức', () => {
    expect(shell).toContain('Đã đăng nhập');
    expect(shell).toContain('<strong>{userCode}</strong>');
    expect(shell).toContain('Base HOSP · Quản trị bệnh viện');
    expect(shell).toContain('userCode.trim().slice(0, 2).toUpperCase()');
  });
});

describe('dot-3290 Shell premium: header + mobile', () => {
  it('header sticky kính mờ, breadcrumb cấp portal có dấu', () => {
    expect(shell).toContain('sticky top-0 z-30');
    expect(shell).toContain('backdrop-blur-md');
    expect(shell).toContain('bg-white/75');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('Trang chủ');
    expect(shell).toContain('Thông báo');
  });

  it('chỉ liên kết thật Trang chủ/Thông báo, không tìm kiếm giả', () => {
    expect(shell).toContain('href="/"');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).not.toContain('type="search"');
    expect(shell).not.toContain('placeholder="Tìm');
    expect(shell).not.toMatch(/href="\/tim-kiem/);
  });

  it('đích bấm header >=44px, mobile drawer + safe-area, không tràn', () => {
    const targets = shell.match(/min-h-\[44px\]/g) ?? [];
    expect(targets.length).toBeGreaterThanOrEqual(3);
    expect(shell).toContain('#base-hosp-menu-panel');
    expect(shell).toContain('max-height: min(70dvh, 560px)');
    expect(shell).toContain('env(safe-area-inset-bottom)');
    expect(shell).toContain('env(safe-area-inset-top)');
    expect(shell).toContain('min-w-0 flex-1');
    expect(shell).not.toMatch(/className=\"[^\"]*overflow-x-auto/);
  });
});

describe('dot-3290 Shell premium: giữ hợp đồng cũ', () => {
  it('menu động/phiên/landmark/skip-link/đăng xuất nguyên vẹn', () => {
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toMatch(
      /<aside\s+aria-label="Thanh bên quản trị Base HOSP"/,
    );
    expect(shell).toMatch(
      /<main\s+id="base-hosp-main-content"\s+tabIndex=\{-1\}\s+aria-label="Nội dung chính Base HOSP"/,
    );
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(2);
    expect(shell).not.toContain('usePathname');
    expect(shell).not.toContain('const NAV');
  });

  it('CSS tự chứa trong Shell, không import globals', () => {
    expect(shell).toContain('<style>{SHELL_CSS}</style>');
    expect(shell).not.toMatch(/import[^;]*globals/);
  });
});
