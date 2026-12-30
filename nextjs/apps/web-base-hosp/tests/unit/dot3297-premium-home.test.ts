import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3297 premium home dashboard: chỉ nâng trình bày trang chủ
 * (hero gradient sâu + họa tiết + số liệu kính mờ, thẻ KPI có ký
 * hiệu/vạch nhấn/bóng, menu nhanh dạng thẻ gradient, thẻ mô-đun
 * nâng khi rê chuột, panel bo góc 16px có bóng). Khóa giữ nguyên:
 * his-hero, data-testid home-kpi/home-quick-menu, gated.map,
 * MENU_GROUPS đủ 17 liên kết, menu nhanh đủ 5 mục, sàn chạm
 * min-h-[44px], effectivePage, nhãn tiếng Việt có dấu, href cũ.
 * Không dữ liệu/nút giả, không đổi cách lấy dữ liệu.
 */
const root = join(__dirname, '..', '..');
const page = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');

describe('dot-3297 premium hero', () => {
  it('đầu trang trắng full ngang, một xanh đậm, không gradient', () => {
    expect(page).toContain('his-hero mb-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6');
    expect(page).not.toContain('bg-gradient');
    expect(page).not.toContain('radial-gradient');
    expect(page).not.toContain('blur-3xl');
    expect(page).toContain('text-[#003087]');
  });

  it('số liệu thẻ trắng suy từ dữ liệu thật, không số bịa', () => {
    expect(page).not.toContain('backdrop-blur');
    expect(page).toContain('border border-[#D0D7DE] bg-white px-4 py-3');
    expect(page).toContain('${gated.length - blockedCount}/${gated.length}');
    expect(page).toContain('MENU_GROUPS.reduce((sum, g) => sum + g.items.length, 0)');
    expect(page).toContain('Nguồn dữ liệu kết nối được');
    expect(page).toContain('Chức năng quản trị trong luồng');
    expect(page).toContain('Nhóm quản trị bệnh viện');
  });
});

describe('dot-3297 premium KPI + menu nhanh', () => {
  it('KPI giữ home-kpi/gated.map, thẻ trắng viền xám một xanh', () => {
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('gated.map((g, i)');
    expect(page).toContain('data-mark={KPI_MARKS[i]}');
    expect(page).toContain('KPI_ICON_PATHS[i]');
    expect(page).toContain('border border-[#D0D7DE] bg-white text-[#003087]');
    expect(page).not.toContain('hover:-translate-y-1');
    expect(page).toContain('Kết nối được');
    expect(page).toContain('Chưa kết nối được');
  });

  it('menu nhanh giữ 5 mục gốc, thẻ trắng xanh biển bo 16px, không liên kết giả', () => {
    expect(page).toContain('data-testid="home-quick-menu"');
    for (const label of [
      'Ghi nợ ngoại trú',
      'Hoàn phí ngoại trú',
      'Ghi nợ nội trú',
      'Thực hiện ghi nợ nội trú',
      'Hoàn phí nội trú',
    ]) {
      expect(page).toContain(label);
    }
    // dot-3337 ocean: bỏ 5 màu cầu vồng, thẻ trắng viền xanh biển,
    // icon xanh biển đậm đặc.
    for (const color of ['#fc8675', '#6bafbd', '#f3ce85', '#949fb1', '#65cea7']) {
      expect(page).not.toContain(color);
    }
    expect(page).toContain('border-[#D0D7DE] bg-white');
    expect(page).toContain('bg-[#003087]');
    expect(page).toContain('text-white');
    expect(page).toContain('Chưa mở trong cổng này');
  });
});

describe('dot-3297 premium panel/mô-đun + khóa cũ', () => {
  it('panel trắng full ngang viền xám, không bóng mềm', () => {
    // 5 panel his-surface mẫu 3 (menu nhanh, biểu đồ, luồng, trạng thái, tham chiếu)
    expect(page.match(/his-surface mt-4 w-full border border-\[#D0D7DE\] bg-white/g)).toHaveLength(5);
    expect(page).not.toContain('shadow-[0_20px_48px');
    expect(page).toContain('hover:text-[#003087]');
    expect(page).toContain('{g.items.length} chức năng');
    expect(page).toContain('MENU_GROUPS.map');
  });

  it('MENU_GROUPS đủ 17 liên kết, href cũ và nhãn có dấu giữ nguyên', () => {
    const groups = page.slice(page.indexOf('const MENU_GROUPS'), page.indexOf('const KPI_MARKS'));
    expect(groups.match(/\{ href: '\//g)).toHaveLength(17);
    for (const href of [
      '/to-chuc', '/to-chuc/khoa-phong', '/to-chuc/nhan-vien', '/du-lieu-co-ban/thuoc',
      '/thanh-toan/hang-muc-phi', '/phuc-hoi/phan-loai-phi', '/san-pham/loai-san-pham',
    ]) {
      expect(page).toContain(`href: '${href}'`);
    }
    expect(page).toContain('href="/api/auth/return-sso-home"');
    for (const label of [
      'Trang chủ — Quản trị bệnh viện',
      'Luồng quản trị bệnh viện',
      'Trạng thái kết nối (kiểm tra trực tiếp)',
      'Dữ liệu tham chiếu thật — cách dùng thuốc',
      'Tổng quan kết nối dữ liệu',
    ]) {
      expect(page).toContain(label);
    }
  });

  it('không đổi lấy dữ liệu/phân trang, sàn chạm 44px và không tràn ngang trên di động', () => {
    expect(page).toContain('const effectivePage = Math.min(page, totalPages)');
    expect(page).toContain('Promise.allSettled');
    expect(page).not.toContain('fetch(');
    expect(page).toContain('min-h-[44px]');
    expect(page).not.toMatch(/min-[hw]-\[(?:[0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-3])px\]/);
    // lưới co giãn + min-w-0/break-words để không tràn khổ nhỏ
    expect(page).toContain('grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5');
    expect(page).toContain('grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5');
    expect(page).toContain('w-full min-w-0');
    expect(page).not.toMatch(/<(div|span|li)[^>]*onClick/);
  });
});
