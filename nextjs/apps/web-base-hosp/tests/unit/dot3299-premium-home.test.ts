import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3299 premium đợt 2 (trang chủ + Shell): thẻ KPI gradient đầy
 * màu + icon SVG thật, stepper 5 bước luồng quản trị trong hero,
 * icon menu nhanh/nhóm mô-đun, hàng liên kết mô-đun có mũi tên,
 * ô tìm kiếm panel kính; Shell: thương hiệu thẻ kính, nav chữ/padding
 * rõ + hover trượt + focus-visible, vạch gradient đầu header,
 * breadcrumb dạng pill. Chỉ trình bày — số liệu thật (gated),
 * href/nhãn có dấu, logic lấy dữ liệu/phân trang/menu động nguyên vẹn,
 * không nút/số liệu giả.
 */
const root = join(__dirname, '..', '..');
const page = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');

describe('dot-3299 KPI gradient + icon SVG', () => {
  it('KPI thẻ gradient đầy màu, icon currentColor, số tabular, giữ gated thật', () => {
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('gated.map((g, i)');
    expect(page).toContain('KPI_STYLES[i].card');
    expect(page).toContain('KPI_ICON_PATHS[i]');
    expect(page).toContain('stroke="currentColor"');
    expect(page).toContain('tabular-nums');
    expect(page).toContain('rounded-[20px] bg-gradient-to-br');
    expect(page).toContain('hover:-translate-y-1.5');
    expect(page).toContain('Kết nối được');
    expect(page).toContain('Chưa kết nối được');
    expect(page).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });

  it('hero stepper 5 bước luồng quản trị có dấu, số kính mờ giữ nguyên nguồn thật', () => {
    expect(page).toContain('aria-label="Luồng quản trị năm bước"');
    for (const step of ['Tổ chức', 'Khoa / Phòng', 'Nhân viên', 'Vai trò / Quyền', 'Danh mục dùng chung']) {
      expect(page).toContain(step);
    }
    expect(page).toContain('${gated.length - blockedCount}/${gated.length}');
    expect(page).toContain('Trang chủ — Quản trị bệnh viện');
  });

  it('menu nhanh/nhóm mô-đun icon thật, giữ 5 mục + màu gốc + 17 liên kết', () => {
    expect(page).toContain('QUICK_ICON_PATHS[i]');
    expect(page).toContain('GROUP_ICON_PATHS[gi]');
    expect(page).toContain('Chưa mở trong cổng này');
    const groups = page.slice(page.indexOf('const MENU_GROUPS'), page.indexOf('const KPI_STYLES'));
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page).toContain('min-h-[44px]');
    expect(page).not.toContain('fetch(');
  });
});

describe('dot-3299 Shell premium đợt 2', () => {
  it('thương hiệu thẻ kính, nav hover trượt + focus-visible, active glow', () => {
    expect(shell).toContain('Viet HIS — Base HOSP');
    expect(shell).toContain('backdrop-blur');
    expect(shell).toContain('transform: translateX(2px)');
    expect(shell).toContain('.bh-shell aside nav a:focus-visible');
    expect(shell).toContain('inset 4px 0 0 #5eead4');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
  });

  it('header vạch gradient + breadcrumb pill, chỉ liên kết thật, sàn 44px', () => {
    expect(shell).toContain('bh-header-accent');
    expect(shell).toContain('linear-gradient(90deg, #0f766e, #14b8a6 35%, #06b6d4 65%, #6366f1)');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).not.toContain('type="search"');
    expect((shell.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});
