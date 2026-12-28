import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3029 (slice9, hậu X-34): nâng cấp UX Shell/dashboard theo chuẩn
 * HIS/EMR hiện đại (admin console Epic/Oracle Health + rõ ràng kiểu
 * NHS/GOV.UK) — chỉ trình bày, không đổi nghiệp vụ/API/route.
 * Senior tự approve: docs/ux-upgrade-dot3029.md.
 */
const root = resolve(__dirname, '../..');
const src = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('dot-3029 UX globals: token + thẻ + bảng + trạng thái', () => {
  const css = src('src/app/globals.css');
  it('có lớp thẻ dùng chung his-surface/his-kpi và skeleton tải', () => {
    expect(css).toContain('.his-surface');
    expect(css).toContain('.his-kpi');
    expect(css).toContain('.his-skeleton');
    expect(css).toContain('@keyframes his-shimmer');
  });
  it('bảng có hover dòng + đầu bảng dính, giữ sàn 44px và focus-visible', () => {
    expect(css).toContain('tbody tr:hover');
    expect(css).toContain('thead th');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion');
  });
});

describe('dot-3029 UX dashboard: hero + KPI thật + thẻ mục', () => {
  const page = src('src/app/page.tsx');
  it('header hero + dải KPI suy từ dữ liệu kết nối thật (gated), không số bịa', () => {
    expect(page).toContain('his-hero');
    expect(page).toContain('data-testid="home-kpi"');
    expect(page).toContain('gated.map');
    expect(page).toContain('Kết nối được');
    expect(page).toContain('Chưa kết nối được');
  });
  it('các mục chính là thẻ his-surface, nhãn tiếng Việt có dấu giữ nguyên', () => {
    expect(page).toContain('his-surface');
    for (const label of [
      'Trang chủ — Quản trị bệnh viện',
      'Menu nhanh',
      'Luồng quản trị bệnh viện',
      'Trạng thái kết nối (kiểm tra trực tiếp)',
      'Dữ liệu tham chiếu thật — cách dùng thuốc',
    ]) {
      expect(page).toContain(label);
    }
  });
  it('không đổi route/API: href và endpoint giữ nguyên', () => {
    expect(page).toContain('href="/api/auth/return-sso-home"');
    expect(page).toContain("href: '/to-chuc/khoa-phong'");
    expect(page).not.toContain('fetch(');
  });
});

describe('dot-3029 UX sidebar + trang lỗi/rỗng', () => {
  it('nav: mục đang chọn có chỉ dấu, hover rõ, skeleton khi đang tải menu', () => {
    const nav = src('src/components/DynamicMenuNav.tsx');
    expect(nav).toContain('his-nav-active');
    expect(nav).toContain('his-skeleton');
    expect(nav).toContain('min-h-[44px]');
    expect(nav).toContain('aria-current');
  });
  it('trang lỗi/404 nằm trong thẻ his-surface, nút ≥44px, tiếng Việt có dấu', () => {
    for (const f of ['src/app/error.tsx', 'src/app/not-found.tsx']) {
      const s = src(f);
      expect(s).toContain('his-surface');
      expect(s).toContain('min-h-[44px]');
    }
    expect(src('src/app/error.tsx')).toContain('Đã xảy ra lỗi');
    expect(src('src/app/not-found.tsx')).toContain('Không tìm thấy trang');
  });
  it('biểu đồ lượt khám: thẻ + chú thích rõ, giữ testid cũ', () => {
    const chart = src('src/components/VisitNumChart.tsx');
    expect(chart).toContain('data-testid="visit-num-chart"');
    expect(chart).toContain('his-surface');
    expect(chart).toContain('Thống kê loại khám');
  });
});
