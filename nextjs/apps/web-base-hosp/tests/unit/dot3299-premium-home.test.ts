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

describe('dot-3299 KPI mẫu 3 + icon SVG', () => {
  it('KPI thẻ trắng một xanh, icon thật, số tabular, giữ gated thật', () => {
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('gated.map((g, i)');
    expect(page).toContain('his-kpi group relative min-w-0 border bg-white');
    expect(page).toContain('KPI_ICON_PATHS[i]');
    expect(page).toContain('PremiumIcon');
    expect(page).toContain('tabular-nums');
    expect(page).not.toContain('bg-gradient');
    expect(page).not.toContain('hover:-translate-y');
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
    const groups = page.slice(page.indexOf('const MENU_GROUPS'), page.indexOf('const KPI_MARKS'));
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    expect(page).toContain('min-h-[44px]');
    expect(page).not.toContain('fetch(');
  });
});

describe('dot-3299 Shell premium đợt 2', () => {
  it('thanh trên xanh đậm phẳng, menu ngang, focus rõ', () => {
    expect(shell).toContain('Viet HIS');
    expect(shell).toContain('— Base HOSP');
    expect(shell).not.toContain('backdrop-blur');
    expect(shell).toContain('.bh-topbar { background: #003087; }');
    expect(shell).toContain('outline: 3px solid #ffdd00');
    expect(shell).toContain('<DynamicMenuNav userCode={userCode} />');
    expect(shell).not.toContain('<aside');
  });

  it('menu ngang trắng + breadcrumb, chỉ liên kết thật, sàn 44px', () => {
    expect(shell).toContain('bh-menubar');
    expect(shell).not.toContain('linear-gradient');
    expect(shell).toContain('aria-label="Đường dẫn vị trí"');
    expect(shell).toContain('href="/thong-bao"');
    expect(shell).not.toContain('type="search"');
    expect((shell.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(shell).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});
