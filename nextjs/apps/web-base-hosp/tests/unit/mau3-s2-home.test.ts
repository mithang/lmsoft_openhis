import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Mẫu 3 slice S2 (trang chủ + giới thiệu + biểu đồ lượt khám):
 * trắng chủ đạo, xanh biển đậm một màu #003087, KPI trắng viền
 * xám mảnh số xanh đậm, cấm gradient/chip sặc sỡ, full màn hình
 * (không max-width/mx-auto gom giữa, lưới/bảng dùng hết bề ngang,
 * đệm 16–24px). Giữ dữ liệu thật/API/testid/href/nhãn có dấu.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const page = read('src/app/page.tsx');
const css = read('src/app/home-premium.module.css');
const about = read('src/app/gioi-thieu/page.tsx');
const chart = read('src/components/VisitNumChart.tsx');

describe('mẫu 3 S2 — không gradient/chip sặc sỡ', () => {
  it('trang chủ/giới thiệu/biểu đồ/CSS không còn gradient trình bày', () => {
    for (const src of [page, about, chart]) {
      expect(src).not.toContain('bg-gradient');
      expect(src).not.toContain('radial-gradient');
      expect(src).not.toContain('conic-gradient');
      expect(src).not.toContain('backdrop-blur');
      expect(src).not.toContain('blur-3xl');
    }
    expect(css).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('background: #ffffff');
    expect(css).toContain('#003087');
  });

  it('KPI trắng viền xám mảnh, số xanh đậm, mọi thẻ một màu', () => {
    expect(page).toContain('his-kpi group relative min-w-0 border bg-white');
    expect(page).toContain("'border-[#D0D7DE]'");
    expect(page).toContain('text-[28px] font-bold');
    expect(page).toContain('text-[#003087]');
    expect(page).not.toContain('KPI_STYLES');
    expect(page).not.toContain('GROUP_ACCENTS');
  });
});

describe('mẫu 3 S2 — full màn hình', () => {
  it('trang chủ bỏ max-width/mx-auto, trải hết bề ngang, đệm 16–24px', () => {
    expect(page).not.toMatch(/max-w-(?!none)/);
    expect(page).not.toContain('mx-auto');
    expect(page).toContain('<div className="w-full min-w-0">');
    expect(page).toContain('grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5');
    expect(page).toContain('p-4 sm:p-6');
    expect(about).not.toMatch(/max-w-(?!none)/);
    expect(about).not.toContain('mx-auto');
    expect(chart).toContain('className="mt-3 w-full bg-white"');
  });
});

describe('mẫu 3 S2 — giữ dữ liệu thật/testid/nhãn', () => {
  it('giữ testid, gated thật, biểu đồ và liên kết cũ', () => {
    for (const id of [
      'jwt-blocked-banner',
      'home-kpi',
      'home-zzfake-note',
      'home-quick-menu',
      'connection-status',
      'home-drug-usage-count',
    ]) {
      expect(page).toContain(`data-testid="${id}"`);
    }
    expect(page).toContain('gated.map');
    expect(page).toContain('fetchVisitNum(operator)');
    expect(page).toContain('Trang chủ — Quản trị bệnh viện');
    expect(page).toContain('href="/api/auth/return-sso-home"');
    expect(chart).toContain('data-testid="visit-num-chart"');
    expect(chart).toContain('stroke="#003087"');
    expect(chart).toContain('stroke="#005EB8"');
    expect(about).toContain('Giới thiệu nền tảng — Base HOSP');
    expect(about).toContain('Luồng trình diễn sáu chặng');
  });
});
