import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3290 premium redesign slice B (Shell) — assertion cập nhật
 * sang mẫu 3 khi tích hợp (30/12/2026): thanh trên xanh đậm phẳng
 * #003087 + menu ngang trắng dính, không sidebar/gradient/kính mờ,
 * breadcrumb cấp portal, mã người dùng thật, safe-area. Chỉ sửa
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

describe('dot-3290 Shell mẫu 3: thanh trên + thương hiệu', () => {
  it('thanh trên xanh đậm phẳng một màu, biểu tượng SVG currentColor, không emoji', () => {
    expect(shell).toContain('.bh-topbar { background: #003087; }');
    expect(shell).not.toContain('linear-gradient');
    expect(shell).toContain('Viet HIS');
    expect(shell).toContain('— Base HOSP');
    expect(shell).toContain('Quản trị bệnh viện');
    expect(shell).toContain('stroke="currentColor"');
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('menu ngang trắng dưới thanh trên, không sidebar', () => {
    expect(shell).toContain('bh-menubar no-print sticky top-0 z-30 w-full');
    expect(shell).toContain('.bh-menubar {');
    expect(shell).toContain('background: #ffffff; border-bottom: 1px solid #d8dde0;');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toContain('<aside');
    expect(shell).not.toContain('backdrop-blur');
  });

  it('mã người dùng thật trên thanh trên, không bịa tổ chức', () => {
    expect(shell).toContain('<strong className="font-semibold">{userCode}</strong>');
    expect(shell).toContain('· Quản trị bệnh viện');
    expect(shell).toContain('Hệ thống quản trị bệnh viện');
    expect(shell).not.toContain('slice(0, 2)');
  });
});

describe('dot-3290 Shell premium: header + mobile', () => {
  it('menu ngang dính khi cuộn, breadcrumb cấp portal có dấu', () => {
    expect(shell).toContain('sticky top-0 z-30');
    expect(shell).not.toContain('backdrop-blur-md');
    expect(shell).toContain('bh-topbar no-print w-full text-white');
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

  it('đích bấm header >=44px, thanh đáy + safe-area, full màn hình', () => {
    const targets = shell.match(/min-h-\[44px\]/g) ?? [];
    expect(targets.length).toBeGreaterThanOrEqual(3);
    expect(shell).toContain('<MobileBottomNav />');
    expect(shell).toContain('env(safe-area-inset-bottom)');
    expect(shell).toContain('env(safe-area-inset-top)');
    expect(shell).toContain('min-w-0 flex-1');
    // Full màn hình: main trải hết ngang, đệm 16/24px, không gom giữa.
    expect(shell).toContain('className="w-full min-w-0 flex-1 px-4 py-4');
    expect(shell).toContain('sm:px-6');
    expect(shell).not.toContain('max-w-[1440px]');
    expect(shell).not.toMatch(/className="[^"]*mx-auto/);
  });
});

describe('dot-3290 Shell premium: giữ hợp đồng cũ', () => {
  it('menu động/phiên/landmark/skip-link/đăng xuất nguyên vẹn', () => {
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toMatch(/<header className="bh-topbar/);
    expect(shell).not.toContain('Thanh bên quản trị');
    expect(shell).toMatch(
      /<main\s+id="base-hosp-main-content"\s+tabIndex=\{-1\}\s+aria-label="Nội dung chính Base HOSP"/,
    );
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(1);
    expect(shell).not.toContain('usePathname');
    expect(shell).not.toContain('const NAV');
  });

  it('CSS tự chứa trong Shell, không import globals', () => {
    expect(shell).toContain('<style>{SHELL_CSS}</style>');
    expect(shell).not.toMatch(/import[^;]*globals/);
  });
});
