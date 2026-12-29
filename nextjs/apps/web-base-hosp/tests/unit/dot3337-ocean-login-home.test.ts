import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3337 OCEAN login+home: xanh biển đậm #073B5C/#0A4D73 +
// trắng sạch, accent #1283C3; bỏ teal/emerald/gradient cầu vồng,
// premium điềm đạm nghiêm túc bệnh viện. Chỉ trình bày trong
// page.tsx + login/ + home-premium.module.css: chức năng đăng
// nhập (LoginForm), dữ liệu thật, href/testid/aria giữ nguyên.
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const home = read('src/app/page.tsx');
const homeCss = read('src/app/home-premium.module.css');
const loginPage = read('src/app/login/page.tsx');
const loginLoading = read('src/app/login/loading.tsx');
const all = [home, homeCss, loginPage, loginLoading].join('\n');

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3337 OCEAN login+home', () => {
  it('palette xanh biển đậm + trắng + accent có mặt ở hero/KPI/login', () => {
    for (const hex of ['#073B5C', '#0A4D73', '#1283C3']) {
      expect(home).toContain(hex);
      expect(homeCss).toContain(hex);
    }
    expect(home).toContain('from-[#073B5C] via-[#0A4D73] to-[#073B5C]');
    expect(homeCss).toContain(
      'linear-gradient(128deg, #073B5C 0%, #0A4D73 58%, #073B5C 100%)',
    );
    // KPI trắng sạch, số xanh đậm, vạch accent mảnh.
    expect(home).toContain("card: 'from-white to-[#F7FBFD]");
    expect(home).toContain("bar: 'from-[#1283C3] to-[#0A4D73]'");
    expect(home).toContain('text-[#073B5C]">{g.detail}');
    // Menu nhanh thẻ trắng, icon xanh đậm, không màu cầu vồng gốc.
    expect(home).toContain('border-[#D7E8F2] bg-white p-4 text-slate-900');
    expect(home).toContain('bg-[#073B5C] text-white shadow-');
    // Login: cột thương hiệu xanh đậm, cột biểu mẫu trắng trong.
    expect(loginLoading).toContain(
      "backgroundImage: 'linear-gradient(150deg, #073B5C 0%, #0A4D73 100%)'",
    );
    expect(loginLoading).toContain("backgroundColor: '#FFFFFF'");
    expect(loginPage).toContain('bg-[#F2F8FC]');
  });

  it('không còn teal/emerald/cyan/indigo/violet/fuchsia/orange trong phạm vi', () => {
    expect(all).not.toMatch(
      /(teal|emerald|cyan|indigo|violet|fuchsia|purple|orange)-/,
    );
    for (const hex of ['#fc8675', '#6bafbd', '#f3ce85', '#949fb1', '#65cea7']) {
      expect(home).not.toContain(hex);
    }
    // rgba teal/emerald cũ trong CSS module đã chuyển hết sang ocean.
    expect(homeCss).not.toMatch(
      /rgba\((45, 212, 191|16, 185, 129|13, 148, 136|13, 84, 80|4, 47, 46|34, 211, 238)/,
    );
  });

  it('tương phản AA cho chữ; accent chỉ vạch/icon/focus', () => {
    expect(contrast('#FFFFFF', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#E6F2F9', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#E6F2F9', '#0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#073B5C', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0A4D73', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0A4D73', '#EEF6FB')).toBeGreaterThanOrEqual(4.5);
    // Accent đạt 3:1 phi văn bản (vạch/focus), không đặt chữ nhỏ trắng lên.
    expect(contrast('#1283C3', '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('#FFFFFF', '#1283C3')).toBeLessThan(4.5);
    expect(home).not.toContain('bg-[#1283C3] px-');
    expect(home).toContain('focus-visible:ring-[#1283C3]');
  });

  it('giữ chức năng đăng nhập + dữ liệu thật + tiếng Việt có dấu', () => {
    expect(loginPage).toContain("title: 'Đăng nhập | Base HOSP'");
    expect(loginPage).toContain('<LoginForm />');
    expect(loginPage).toContain('label="Đang tải trang đăng nhập…"');
    expect(loginLoading).toContain('role="status"');
    expect(loginLoading).toContain('Đang chuẩn bị biểu mẫu đăng nhập');
    for (const fn of [
      'getOrgList(operator)',
      'getDepartList(operator)',
      'getSysUserPage(1, 1, undefined, operator)',
      'getMenuList(operator)',
      'getRegAppList(operator)',
      'fetchVisitNum(operator)',
    ]) {
      expect(home).toContain(fn);
    }
    expect(home).toContain('href="/api/auth/return-sso-home"');
    expect(home).toContain('data-testid="home-kpi"');
    expect(home).toContain('data-testid="home-quick-menu"');
    expect(home).toContain('Trang chủ — Quản trị bệnh viện');
    expect(home).toContain('Chưa mở trong cổng này');
  });

  it('mobile đẹp: lưới co giãn, chạm 44px, giảm chuyển động', () => {
    expect(home).toContain('grid grid-cols-2 gap-3 sm:grid-cols-3');
    expect(home).toContain('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5');
    expect(home).toContain('min-h-[44px]');
    expect(loginLoading).toContain('max-w-5xl');
    expect(loginLoading).toContain('lg:grid-cols-[1.08fr_1fr]');
    expect(homeCss).toContain('@media (max-width: 640px)');
    expect(homeCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
