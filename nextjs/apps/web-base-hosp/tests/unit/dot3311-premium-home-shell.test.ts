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
  it('lưới kỹ thuật + vòng conic + đường nhịp + dải nhấn, giữ his-hero', () => {
    expect(page).toContain('his-hero relative');
    expect(page).toContain('xl:grid-cols-[minmax(0,1fr)_340px]');
    expect(page).toContain('conic-gradient(from 210deg');
    expect(page).toContain('backgroundSize: \'56px 56px\'');
    expect(page).toContain('from-[#1283C3] via-[#7FC4E8] to-[#1283C3]'); // dot-3337 ocean, bỏ cầu vồng
    expect(page).toContain('Trang chủ — Quản trị bệnh viện');
    expect(page).toContain('aria-label="Luồng quản trị năm bước"');
  });

  it('panel kính trạng thái lấy nguyên gated thật, không số bịa', () => {
    expect(page).toContain('backdrop-blur-xl');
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
  it('KPI watermark icon, nhãn phụ endpoint thật, thanh trạng thái', () => {
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('gated.map((g, i)');
    expect(page).toContain('{g.endpoint}');
    expect(page).toContain('text-[#0A4D73]/[0.07]');
    expect(page).toContain('w-full bg-gradient-to-r from-[#1283C3] to-[#0A4D73]');
    expect(page).toContain('tabular-nums');
  });

  it('menu nhanh vân chéo + icon nâng, giữ 5 mục, màu xanh biển, không liên kết giả', () => {
    expect(page).toContain('data-testid="home-quick-menu"');
    expect(page).toContain('repeating-linear-gradient(135deg');
    expect(page).toContain('group-hover/tile:scale-105');
    for (const label of ['Ghi nợ ngoại trú', 'Hoàn phí nội trú', 'Chưa mở trong cổng này']) {
      expect(page).toContain(label);
    }
  });

  it('thẻ mô-đun nhấn xanh biển thống nhất + mũi tên chip, giữ 17 liên kết', () => {
    expect(page).toContain('GROUP_ACCENTS[gi].bar');
    expect(page).toContain('GROUP_ACCENTS[gi].icon');
    expect(page).toContain('group-hover/link:bg-[#0A4D73]');
    const groups = page.slice(page.indexOf('const MENU_GROUPS'), page.indexOf('const KPI_STYLES'));
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page.match(/his-surface mt-8 rounded-\[16px\]/g)).toHaveLength(5);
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
  it('sidebar lưới mờ, thương hiệu phát sáng, nav active sâu + giảm chuyển động', () => {
    expect(shell).toContain('bh-sidebar-mesh');
    expect(shell).toContain('bh-brand-glow');
    expect(shell).toContain('background: #ffffff;');
    expect(shell).toContain('transform: translateX(2px)');
    expect(shell).toContain('prefers-reduced-motion: reduce');
    expect(shell).toContain('Viet HIS — Base HOSP');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
  });

  it('header kính gradient, chip ngữ cảnh + tài khoản gradient tối, chỉ liên kết thật', () => {
    expect(shell).toContain('bg-white/95');
    expect(shell).toContain('backdrop-blur-md');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('Base HOSP · Quản trị bệnh viện');
    expect(shell).toContain('bg-[#073B5C]');
    expect(shell).toContain('hover:bg-[#0A4D73] hover:text-white');
    expect(shell).toContain('href="/thong-bao"');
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
