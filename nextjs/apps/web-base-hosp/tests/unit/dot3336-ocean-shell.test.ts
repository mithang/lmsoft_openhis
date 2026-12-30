import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3336 OCEAN shell (chỉ Shell.tsx + DynamicMenuNav.tsx + test):
 * sidebar/header/breadcrumb/banner chip/mobile nav chuyển từ
 * teal/xanh lá sang xanh biển đậm #003087/#003087 + trắng sạch,
 * accent #003087, nền trắng trong, điềm đạm nghiêm túc, giảm
 * gradient rực (bỏ aurora CSS module teal khỏi Shell). Giữ
 * breadcrumb 1 dòng mobile, banner chip, điều hướng/chức năng/
 * aria/đích bấm >=44px, tiếng Việt có dấu, tương phản AA.
 */
const root = join(__dirname, '..', '..');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const nav = readFileSync(
  join(root, 'src/components/DynamicMenuNav.tsx'),
  'utf8',
);

/** Bỏ comment lịch sử (nhắc teal cũ) trước khi khóa màu code thật. */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '');
}
const shellCode = stripComments(shell);
const navCode = stripComments(nav);

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3336 ocean Shell: sidebar + header + breadcrumb', () => {
  it('sidebar xanh biển đậm, active trắng sạch vạch accent, bỏ module teal', () => {
    // Mẫu 3: thanh trên xanh đậm phẳng, menu ngang trắng, không sidebar.
    expect(shellCode).toContain('.bh-topbar { background: #003087; }');
    expect(shellCode).toContain('background: #ffffff; border-bottom: 1px solid #d8dde0;');
    expect(shellCode).not.toContain('linear-gradient');
    expect(shellCode).not.toContain('<aside');
    expect(shellCode).not.toContain("from './shell-premium.module.css'");
    expect(shellCode).not.toContain('styles.');
    expect(shell).toContain('Viet HIS');
    expect(shell).toContain('— Base HOSP');
    expect(shell).toContain('Quản trị bệnh viện');
  });

  it('header/breadcrumb trắng trong, vạch ocean, breadcrumb 1 dòng mobile', () => {
    expect(shellCode).toContain('bh-menubar no-print sticky top-0 z-30 w-full');
    expect(shellCode).not.toContain('backdrop-blur');
    expect(shell).toContain('flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap');
    expect(shell).toContain('[scrollbar-width:none]');
    expect(shell).toContain(
      '<li className="hidden shrink-0 sm:block">Viet HIS</li>',
    );
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('aria-current="page"');
    expect(shell).toContain('font-medium text-[#003087]');
  });

  it('thanh đáy điện thoại nhuộm ocean qua Shell, đích/aria giữ nguyên', () => {
    expect(shell).toContain('<MobileBottomNav />');
    expect(shellCode).toContain('w-full min-w-0 flex-1 px-4 py-4');
  });
});

describe('dot-3336 ocean menu: mục chọn + banner chip + mobile', () => {
  it('mục đang chọn trắng, mục thường chữ xanh nhạt trên sidebar đậm', () => {
    // Mẫu 3: menu ngang trắng, mục chọn gạch chân xanh đậm chữ đậm.
    expect(navCode).toContain(
      "'his-nav-active border-[#003087] font-bold text-[#003087]'",
    );
    expect(navCode).toContain('outline: 3px solid #ffdd00');
    expect(nav).toContain("aria-current={active ? 'page' : undefined}");
  });

  it('nút mở menu mobile + banner chip thẻ trắng, chức năng giữ nguyên', () => {
    expect(navCode).toContain('border border-[#d8dde0] bg-white px-3 py-2');
    expect(nav).toContain('data-testid="menu-partial-chip"');
    expect(nav).toContain('data-testid="menu-partial-notice"');
    // Mẫu 3: banner menu một phần trắng vạch trái #003087,
    // tách đúng khối — không còn nền vàng/hổ phách.
    const bannerStart = navCode.indexOf('data-testid="menu-partial-notice"');
    const bannerEnd = navCode.indexOf('{state.message && !partialNotice ? (', bannerStart);
    expect(bannerStart).toBeGreaterThan(-1);
    expect(bannerEnd).toBeGreaterThan(bannerStart);
    const banner = navCode.slice(bannerStart, bannerEnd);
    expect(banner).toContain(
      'border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white',
    );
    expect(banner).not.toContain('bg-[#FFFBEB]');
    expect(banner).not.toMatch(/amber|#78350F|#92400E|#FEF3C7|#B45309/);
    expect(nav).toContain('Chi tiết');
    expect(nav).toContain('Ẩn');
    expect(nav).toContain('mục menu chưa hiển thị');
    // Đang tải trung tính; alert lỗi thật giữ vàng có chủ đích
    // (ngoại lệ duy nhất, chỉ trong khối state.message).
    expect(navCode).toContain('border border-[#d8dde0] bg-[#f0f4f5]');
    const alert = navCode.slice(bannerEnd, bannerEnd + 1200);
    expect(alert).toContain('border border-amber-300 bg-[#FFFBEB]');
    expect(alert).toContain('text-[#78350F]');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
  });

  it('điều hướng/chức năng không đổi: fetch, active, Escape, nhãn có dấu', () => {
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).toContain('Trang chủ');
    expect(shell).toContain('Thông báo');
    expect(nav).toContain(
      'fetchDynamicMenu(fetch, { expectedUserCode: userCode })',
    );
    expect(nav).toContain('activeMenuItem(items, pathname)');
    expect(nav).toContain("event.key === 'Escape' && mobileOpen");
    expect(nav).toContain(
      "mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'",
    );
    expect((shell.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect((nav.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
});

describe('dot-3336 ocean: hết teal/xanh lá, tương phản AA', () => {
  it('code thật (ngoài comment) không còn teal/emerald/cyan/indigo', () => {
    // Shell cấm cả amber/green; nav chỉ alert lỗi thật được giữ
    // amber (khóa riêng ở trên) nên không cấm amber toàn file.
    expect(shellCode).not.toMatch(
      /\b(?:teal|emerald|cyan|indigo|green|amber)-[0-9]/,
    );
    for (const code of [shellCode, navCode]) {
      expect(code).not.toMatch(
        /\b(?:teal|emerald|cyan|indigo|green)-[0-9]/,
      );
      expect(code).not.toMatch(
        /#(?:5eead4|99f6e4|0f766e|115e59|0d9488|14b8a6|06b6d4|22d3ee|0b5e56)/i,
      );
      expect(code).not.toMatch(/rgba\((?:45, ?212, ?191|94, ?234, ?212|13, ?148, ?136)/);
    }
  });

  it('cặp chữ/nền chính đạt AA >= 4.5, accent đạt ngưỡng phi văn bản', () => {
    const pairs: Array<[string, string]> = [
      ['#ffffff', '#003087'],
      ['#ffffff', '#003087'],
      ['#003087', '#ffffff'],
      ['#003087', '#ffffff'],
      ['#DCEEF7', '#003087'],
      ['#BFE3F5', '#003087'],
      ['#003087', '#EAF4FA'],
      ['#78350F', '#FFFBEB'],
      ['#475569', '#ffffff'],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // #003087 chỉ accent/viền: >= 3:1 trên trắng (WCAG phi văn bản).
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(3);
  });
});
