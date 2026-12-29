import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3336 OCEAN shell (chỉ Shell.tsx + DynamicMenuNav.tsx + test):
 * sidebar/header/breadcrumb/banner chip/mobile nav chuyển từ
 * teal/xanh lá sang xanh biển đậm #073B5C/#0A4D73 + trắng sạch,
 * accent #1283C3, nền trắng trong, điềm đạm nghiêm túc, giảm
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
    expect(shellCode).toContain(
      'bg-[linear-gradient(180deg,#073B5C_0%,#073B5C_58%,#0A4D73_100%)]',
    );
    expect(shellCode).toContain('background: #ffffff;');
    expect(shellCode).toContain('color: #073b5c; font-weight: 600;');
    expect(shellCode).toContain('inset 4px 0 0 #1283c3');
    expect(shellCode).not.toContain("from './shell-premium.module.css'");
    expect(shellCode).not.toContain('styles.');
    expect(shell).toContain('Viet HIS — Base HOSP');
    expect(shell).toContain('Quản trị bệnh viện');
    expect(shell).toContain('Điều hướng theo quyền');
  });

  it('header/breadcrumb trắng trong, vạch ocean, breadcrumb 1 dòng mobile', () => {
    expect(shellCode).toContain('bg-white/95');
    expect(shellCode).toContain(
      'linear-gradient(90deg, #073B5C, #0A4D73 55%, #1283C3)',
    );
    expect(shellCode).toContain(
      'background: linear-gradient(180deg, #ffffff 0%, #f4f8fb 100%);',
    );
    // Breadcrumb 1 dòng: nowrap + ellipsis + ẩn cấp Viet HIS dưới sm.
    expect(shell).toContain('flex-nowrap items-center gap-x-2');
    expect(shell).toContain('overflow-x-auto overflow-y-hidden whitespace-nowrap');
    expect(shell).toContain('[scrollbar-width:none]');
    expect(shell).toContain(
      '<li className="hidden shrink-0 font-medium sm:block">Viet HIS</li>',
    );
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('aria-current="page"');
    expect(shell).toContain('text-[#0A4D73] hover:text-[#073B5C]');
    // Chip ngữ cảnh trắng + chip tài khoản xanh biển đậm.
    expect(shellCode).toContain('text-[#073B5C] shadow-sm ring-1 ring-[#0A4D73]/15');
    expect(shellCode).toContain('rounded-full bg-[#073B5C]');
    expect(shellCode).toContain('bg-[#1283C3] shadow-[0_0_0_3px_rgba(18,131,195,0.22)]');
  });

  it('thanh đáy điện thoại nhuộm ocean qua Shell, đích/aria giữ nguyên', () => {
    expect(shell).toContain('<MobileBottomNav />');
    expect(shellCode).toContain(
      '.bh-shell nav[data-testid="mobile-bottom-nav"] a[aria-current="page"]',
    );
    expect(shellCode).toContain('background: #0a4d73; color: #ffffff;');
    expect(shellCode).toContain(
      '.bh-shell nav[data-testid="mobile-bottom-nav"] a:focus-visible { outline: 2px solid #1283c3;',
    );
  });
});

describe('dot-3336 ocean menu: mục chọn + banner chip + mobile', () => {
  it('mục đang chọn trắng, mục thường chữ xanh nhạt trên sidebar đậm', () => {
    expect(navCode).toContain(
      "'bh-menu-active his-nav-active bg-white font-semibold text-[#073B5C]'",
    );
    expect(navCode).toContain(
      "'text-[#DCEEF7] hover:bg-white/10 hover:text-white",
    );
    expect(navCode).toContain('inset 4px 0 0 #1283c3');
    expect(navCode).toContain('bg-white/10 text-[#BFE3F5]');
    expect(nav).toContain("aria-current={active ? 'page' : undefined}");
  });

  it('nút mở menu mobile + banner chip thẻ trắng, chức năng giữ nguyên', () => {
    expect(navCode).toContain('border-white/20 bg-white');
    expect(navCode).toContain('text-[#073B5C] shadow-sm hover:bg-[#EAF4FA]');
    expect(navCode).toContain('bg-[#0A4D73] text-white');
    expect(nav).toContain('data-testid="menu-partial-chip"');
    expect(nav).toContain('data-testid="menu-partial-notice"');
    expect(navCode).toContain(
      'rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#073B5C]',
    );
    // dot-3378: banner cấu hình nền vàng nhạt chữ đậm hex tường
    // minh (thẻ trắng + text-slate-800 bị aside ghi đè chữ sáng,
    // tương phản ~1,12:1) — khóa AA ở dot3378-banner-contrast.
    expect(navCode).toContain('rounded-2xl bg-[#FFFBEB] px-2.5');
    expect(navCode).toContain('text-[#78350F]');
    expect(nav).toContain('Chi tiết');
    expect(nav).toContain('Ẩn');
    expect(nav).toContain('mục menu chưa hiển thị');
    // Đang tải trung tính, lỗi/rỗng hổ phách rất nhạt chữ đậm.
    expect(navCode).toContain('ring-white/20');
    expect(navCode).toContain('bg-[#FFFBEB]');
    expect(navCode).toContain('text-[#78350F]');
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
      ['#ffffff', '#073B5C'],
      ['#ffffff', '#0A4D73'],
      ['#073B5C', '#ffffff'],
      ['#0A4D73', '#ffffff'],
      ['#DCEEF7', '#073B5C'],
      ['#BFE3F5', '#073B5C'],
      ['#0A4D73', '#EAF4FA'],
      ['#78350F', '#FFFBEB'],
      ['#475569', '#ffffff'],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // #1283C3 chỉ accent/viền: >= 3:1 trên trắng (WCAG phi văn bản).
    expect(contrast('#1283C3', '#ffffff')).toBeGreaterThanOrEqual(3);
  });
});
