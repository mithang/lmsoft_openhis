import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3311 premium đợt 4 (trang chủ + Shell): hero trung tâm điều
 * hành hai cột (lưới kỹ thuật + vòng conic + đường nhịp trang trí,
 * panel kính trạng thái lấy nguyên gated thật), KPI watermark icon
 * + nhãn phụ endpoint thật + thanh trạng thái, menu nhanh vân chéo,
 * thẻ mô-đun nhấn màu riêng từng nhóm + mũi tên chip, panel vạch
 * nhấn trên, ô tìm kiếm có biểu tượng; Shell: sidebar lưới mờ +
 * thương hiệu phát sáng, nav active gradient sâu trượt rõ, header
 * kính gradient + chip ngữ cảnh/tài khoản gradient tối. Chỉ trình
 * bày — chữ tiếng Việt có dấu, href/testid/aria, số liệu thật
 * (gated/MENU_GROUPS), logic lấy dữ liệu/phân trang/menu động giữ
 * nguyên; không số liệu/nút/tìm kiếm giả, không emoji.
 */
const root = join(__dirname, '..', '..');
const page = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');

describe('dot-3311 hero trung tâm điều hành', () => {
  it('đầu trắng full ngang hai cột, không họa tiết/gradient', () => {
    expect(page).toContain('his-hero mb-4 w-full border border-[#D0D7DE] bg-white');
    expect(page).toContain('xl:grid-cols-[minmax(0,1fr)_360px]');
    expect(page).not.toContain('conic-gradient');
    expect(page).not.toContain('bg-gradient');
    expect(page).toContain('Trang chủ — Quản trị bệnh viện');
    expect(page).toContain('aria-label="Luồng quản trị năm bước"');
  });

  it('panel trắng trạng thái lấy nguyên gated thật, không số bịa', () => {
    expect(page).not.toContain('backdrop-blur');
    expect(page).toContain('styles.statusPanel');
    expect(page).toContain('${gated.length - blockedCount}/${gated.length}');
    expect(page).toContain('((gated.length - blockedCount) / gated.length) * 100');
    expect(page).toContain('{g.name}');
    expect(page).toContain('{g.detail}');
    expect(page).toContain('Kết nối được');
    expect(page).toContain('Chưa kết nối được');
    expect(page).not.toContain('fetch(');
  });
});

describe('dot-3311 KPI + menu nhanh + mô-đun', () => {
  it('KPI thẻ trắng, nhãn phụ endpoint thật, thanh trạng thái', () => {
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('gated.map((g, i)');
    expect(page).toContain('{g.endpoint}');
    expect(page).toContain('data-mark={KPI_MARKS[i]}');
    expect(page).toContain('h-full bg-[#003087]');
    expect(page).toContain('tabular-nums');
  });

  it('menu nhanh thẻ trắng, giữ 5 mục, một xanh, không liên kết giả', () => {
    expect(page).toContain('data-testid="home-quick-menu"');
    expect(page).not.toContain('repeating-linear-gradient');
    expect(page).toContain('styles.quickTile');
    for (const label of ['Ghi nợ ngoại trú', 'Hoàn phí nội trú', 'Chưa mở trong cổng này']) {
      expect(page).toContain(label);
    }
  });

  it('thẻ mô-đun trắng thống nhất, giữ 17 liên kết', () => {
    expect(page).toContain('styles.moduleCard');
    expect(page).toContain('GROUP_ICON_PATHS[gi]');
    expect(page).toContain('styles.moduleLink');
    const groups = page.slice(page.indexOf('const MENU_GROUPS'), page.indexOf('const KPI_MARKS'));
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page.match(/his-surface mt-4 w-full border border-\[#D0D7DE\] bg-white/g)).toHaveLength(5);
    expect(page).toContain('min-h-[44px]');
    expect(page).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('ô tìm kiếm cách dùng thuốc có biểu tượng, giữ id/name/phân trang', () => {
    expect(page).toContain('id="q"');
    expect(page).toContain('name="q"');
    expect(page).toContain('pl-11');
    expect(page).toContain('const effectivePage = Math.min(page, totalPages)');
    expect(page).toContain('data-testid="home-drug-usage-count"');
  });
});

describe('dot-3311 Shell premium đợt 4', () => {
  it('thanh trên xanh đậm phẳng, menu ngang, không sidebar', () => {
    expect(shell).not.toContain('bh-sidebar-mesh');
    expect(shell).toContain('.bh-topbar { background: #003087; }');
    expect(shell).toContain('background: #ffffff; border-bottom: 1px solid #d8dde0;');
    expect(shell).toContain('Viet HIS');
    expect(shell).toContain('— Base HOSP');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
  });

  it('menu ngang trắng + breadcrumb, chỉ liên kết thật', () => {
    expect(shell).toContain('bh-menubar no-print sticky top-0 z-30 w-full');
    expect(shell).not.toContain('backdrop-blur');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('· Quản trị bệnh viện');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).not.toContain('type="search"');
    expect((shell.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('giữ hợp đồng cũ: landmark, skip-link, đăng xuất, userCode thật', () => {
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toMatch(/<header className="bh-topbar/);
    expect(shell).not.toContain('<aside');
    expect(shell).toMatch(/<main\s+id="base-hosp-main-content"\s+tabIndex=\{-1\}/);
    expect((shell.match(/<LogoutButton \/>/g) ?? []).length).toBe(1);
    expect(shell).toContain('<strong className="font-semibold">{userCode}</strong>');
    expect(shell).not.toContain('usePathname');
  });
});
