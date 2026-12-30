import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3317 premium đợt 5 (trang chủ + Shell): hero trung tâm điều
 * hành nhiều lớp (aurora/quỹ đạo/vệt sáng/góc ngắm), dải 5 đoạn
 * trạng thái từ gated thật, KPI huy hiệu kiểm tra trực tiếp +
 * biểu tượng trạng thái thật (không xu hướng/số liệu bịa), thẻ
 * mô-đun watermark + vệt nhấn liên kết, sidebar kính gradient +
 * vệt sáng nav + chip biểu tượng kính, header kính bão hòa.
 * Chỉ trình bày qua 2 CSS module cục bộ — không sửa globals.css,
 * giữ nguyên id/testid/aria/route/API/dữ liệu thật, tiếng Việt
 * có dấu, không nút/tìm kiếm giả, không emoji, giảm chuyển động
 * và khổ điện thoại đều được xử lý trong CSS module.
 */
const root = join(__dirname, '..', '..');
const page = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const homeCss = readFileSync(
  join(root, 'src/app/home-premium.module.css'),
  'utf8',
);

function braceBalance(css: string): number {
  let depth = 0;
  for (const ch of css) {
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;
    if (depth < 0) return depth;
  }
  return depth;
}

describe('dot-3317 hero trung tâm điều hành đợt 5', () => {
  it('CSS module mẫu 3 phẳng trắng, không aurora/kính mờ', () => {
    expect(page).toContain("import styles from './home-premium.module.css'");
    expect(page).toContain('styles.hero');
    expect(page).toContain('styles.statusPanel');
    expect(page).toContain('Trang chủ — Quản trị bệnh viện');
    expect(homeCss).toContain('.hero.hero');
    expect(homeCss).toContain('background: #ffffff;');
    expect(homeCss).not.toContain('linear-gradient');
    expect(homeCss).not.toContain('radial-gradient');
    expect(homeCss).not.toContain('backdrop-filter');
    expect(page).not.toContain('globals.css');
  });

  it('dải đoạn trạng thái + huy hiệu KPI lấy nguyên gated thật', () => {
    expect(page).toContain('styles.statusSegments');
    expect(page).toContain('styles.statusSegmentOk');
    expect(page).toContain('styles.statusSegmentBad');
    expect(page).toContain('Kiểm tra trực tiếp');
    expect(page).toContain('styles.kpiCard');
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('{g.detail}');
    expect(page).not.toContain('fetch(');
    // Không xu hướng phần trăm bịa trên thẻ KPI.
    expect(page).not.toMatch(/\+\d+(\.\d+)?%/);
  });

  it('thẻ mô-đun trắng, giữ 17 liên kết và 5 panel', () => {
    expect(page).toContain('styles.moduleCard');
    expect(page).toContain('styles.moduleLink');
    expect(page).toContain('styles.quickTile');
    expect(page).toContain('styles.searchPanel');
    const groups = page.slice(
      page.indexOf('const MENU_GROUPS'),
      page.indexOf('const KPI_MARKS'),
    );
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page.match(/his-surface mt-4 w-full border border-\[#D0D7DE\] bg-white/g)).toHaveLength(5);
    expect(page).toContain('id="q"');
    expect(page).toContain('data-testid="home-drug-usage-count"');
    expect(page).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});

describe('dot-3317 Shell (dot-3336 ocean thay kính gradient)', () => {
  it('thanh trên xanh đậm + menu ngang trong Shell, không sidebar', () => {
    expect(shell).not.toContain("from './shell-premium.module.css'");
    expect(shell).toContain('.bh-topbar { background: #003087; }');
    expect(shell).toContain('bh-menubar');
    expect(shell).not.toContain('bh-sidebar-mesh');
    expect(shell).not.toContain('<aside');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toMatch(/import[^;]*globals/);
  });

  it('menu ngang trắng sạch, chỉ liên kết thật', () => {
    expect(shell).toContain('bh-menubar no-print sticky top-0 z-30 w-full');
    expect(shell).not.toContain('backdrop-blur');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).not.toContain('type="search"');
    expect((shell.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('giữ hợp đồng cũ: landmark, skip-link, đăng xuất, userCode thật', () => {
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toMatch(/<header className="bh-topbar/);
    expect(shell).toMatch(/<main\s+id="base-hosp-main-content"\s+tabIndex=\{-1\}/);
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(1);
    expect(shell).toContain('<strong className="font-semibold">{userCode}</strong>');
    expect(shell).not.toContain('usePathname');
  });
});

describe('dot-3317 CSS module an toàn', () => {
  it('cân bằng ngoặc = 0, không dấu vết xung đột, có giảm chuyển động', () => {
    for (const css of [homeCss]) {
      expect(braceBalance(css)).toBe(0);
      expect(css).not.toMatch(/^(<{7}|={7}|>{7})/m);
      expect(css).toContain('@media (prefers-reduced-motion: reduce)');
      expect(css).toContain('@media print');
    }
    expect(homeCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
