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
const shellCss = readFileSync(
  join(root, 'src/components/shell-premium.module.css'),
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
  it('lớp aurora/quỹ đạo/vệt sáng/góc ngắm qua CSS module cục bộ', () => {
    expect(page).toContain("import styles from './home-premium.module.css'");
    expect(page).toContain('styles.heroAurora');
    expect(page).toContain('styles.heroOrbit');
    expect(page).toContain('styles.heroSheen');
    expect(page).toContain('styles.heroCorners');
    expect(page).toContain('Trang chủ — Quản trị bệnh viện');
    expect(homeCss).toContain('@keyframes heroAuroraDrift');
    expect(homeCss).toContain('@keyframes heroOrbitSpin');
    expect(homeCss).toContain('backdrop-filter: blur(18px) saturate(1.45)');
    expect(page).not.toContain('globals.css');
  });

  it('dải đoạn trạng thái + huy hiệu KPI lấy nguyên gated thật', () => {
    expect(page).toContain('styles.statusSegments');
    expect(page).toContain('styles.statusSegmentOk');
    expect(page).toContain('styles.statusSegmentBad');
    expect(page).toContain('Kiểm tra trực tiếp');
    expect(page).toContain('styles.kpiLiveBadge');
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('{g.detail}');
    expect(page).not.toContain('fetch(');
    // Không xu hướng phần trăm bịa trên thẻ KPI.
    expect(page).not.toMatch(/\+\d+(\.\d+)?%/);
  });

  it('thẻ mô-đun watermark + vệt nhấn, giữ 17 liên kết và 5 panel', () => {
    expect(page).toContain('styles.moduleWatermark');
    expect(page).toContain('styles.moduleLink');
    expect(page).toContain('styles.quickTile');
    expect(page).toContain('styles.searchPanel');
    const groups = page.slice(
      page.indexOf('const MENU_GROUPS'),
      page.indexOf('const KPI_STYLES'),
    );
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page.match(/his-surface mt-8 rounded-\[16px\]/g)).toHaveLength(5);
    expect(page).toContain('id="q"');
    expect(page).toContain('data-testid="home-drug-usage-count"');
    expect(page).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});

describe('dot-3317 Shell kính gradient đợt 5', () => {
  it('sidebar nhiều lớp + vệt sáng nav + chip kính qua CSS module', () => {
    expect(shell).toContain("import styles from './shell-premium.module.css'");
    expect(shell).toContain('styles.sidebar');
    expect(shell).toContain('styles.brandCard');
    expect(shell).toContain('styles.logoMark');
    expect(shellCss).toContain('.sidebar :global(nav a)::after');
    expect(shellCss).toContain('.sidebar :global(nav a.his-nav-active)');
    expect(shellCss).toContain('@keyframes navActiveGlow');
    expect(shellCss).toContain('color: #a5f3fc');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toMatch(/import[^;]*globals/);
  });

  it('header kính bão hòa + vệt sáng hành động, chỉ liên kết thật', () => {
    expect(shell).toContain('styles.header');
    expect(shellCss).toContain('.header :global(a)');
    expect(shell).toContain('styles.accountChip');
    expect(shellCss).toContain('backdrop-filter: blur(18px) saturate(1.55)');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).not.toContain('type="search"');
    expect((shell.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('giữ hợp đồng cũ: landmark, skip-link, đăng xuất, userCode thật', () => {
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toMatch(/<aside\s+aria-label="Thanh bên quản trị Base HOSP"/);
    expect(shell).toMatch(/<main\s+id="base-hosp-main-content" tabIndex=\{-1\}/);
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(2);
    expect(shell).toContain('<strong>{userCode}</strong>');
    expect(shell).not.toContain('usePathname');
  });
});

describe('dot-3317 CSS module an toàn', () => {
  it('cân bằng ngoặc = 0, không dấu vết xung đột, có giảm chuyển động', () => {
    for (const css of [homeCss, shellCss]) {
      expect(braceBalance(css)).toBe(0);
      expect(css).not.toMatch(/^(<{7}|={7}|>{7})/m);
      expect(css).toContain('@media (prefers-reduced-motion: reduce)');
      expect(css).toContain('@media print');
    }
    expect(homeCss).toContain('@media (max-width: 640px)');
    expect(shellCss).toContain('@media (max-width: 1023.5px)');
  });
});
