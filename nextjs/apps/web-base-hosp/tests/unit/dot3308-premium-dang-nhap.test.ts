import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3308 PREMIUM đăng nhập/giới thiệu/chọn cơ sở/đổi mật khẩu
 * (senior tự approve, mẫu cổng quản trị HIS/EMR cao cấp): hero đọc
 * rõ tương phản cao, panel thương hiệu + điểm nhấn hổ phách, thẻ
 * tính năng kính, biểu mẫu kính mờ đổ bóng sâu, điện thoại đẹp,
 * tiếng Việt có dấu. Chỉ trình bày trong phạm vi được giao:
 * không đổi nghiệp vụ/API/auth/route/form-binding.
 *
 * Bằng chứng contrast tính trực tiếp từ mã nguồn theo WCAG 2.x:
 * trước dot-3308 gradient bị background-size 28px lát ô và điểm
 * sáng nhất #0f766e cho teal-200 4,34:1 / teal-50/85 4,28:1
 * (dưới AA 4,5:1 cho chữ thường); nay mọi chữ hero ≥4,5:1 ngay
 * tại điểm sáng nhất của gradient.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const login = read('src/components/LoginForm.tsx');
const loginLoading = read('src/app/login/loading.tsx');
const about = read('src/app/gioi-thieu/page.tsx');
const orgs = read('src/app/chon-co-so/page.tsx');
const changePassword = read('src/app/doi-mat-khau/page.tsx');

type Rgb = [number, number, number];
const hex = (s: string): Rgb => [
  parseInt(s.slice(0, 2), 16),
  parseInt(s.slice(2, 4), 16),
  parseInt(s.slice(4, 6), 16),
];
const blend = (fg: Rgb, bg: Rgb, alpha: number): Rgb =>
  fg.map((c, i) => Math.round(c * alpha + bg[i] * (1 - alpha))) as Rgb;
function luminance([r, g, b]: Rgb): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(fg: Rgb, bg: Rgb): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE = hex('ffffff');
const SKY_50 = hex('f0f9ff');
const SKY_100 = hex('e0f2fe');
const SKY_300 = hex('7dd3fc');
const SLATE_500 = hex('64748b');
const SLATE_600 = hex('475569');

describe('dot-3308 hero đăng nhập: gradient phủ kín + contrast AA', () => {
  it('gradient không còn bị lát ô 28px, chỉ lưới trang trí lặp', () => {
    expect(login).toContain(
      'background-size:100% 100%,28px 28px,28px 28px',
    );
    expect(login).toContain('background-repeat:no-repeat,repeat,repeat');
    expect(login).not.toContain('background-size:28px 28px}');
  });

  it('mọi chữ hero đạt AA ≥4,5:1 tại điểm sáng nhất #0a5c8c (dot-3341 ocean)', () => {
    const stops = [...login.matchAll(/linear-gradient\(160deg,#([0-9a-f]{6}),#([0-9a-f]{6}) 42%,#([0-9a-f]{6}) 74%,#([0-9a-f]{6})\)/g)];
    expect(stops.length).toBeGreaterThan(0);
    const [, , , , lightest] = stops[0];
    expect(lightest).toBe('0a5c8c');
    const bg = hex(lightest);
    // Tiêu đề trắng, huy hiệu sky-100, giới thiệu sky-50, chấm sky-300.
    expect(contrast(WHITE, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(SKY_100, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(SKY_50, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(SKY_300, bg)).toBeGreaterThanOrEqual(3); // chấm trang trí aria-hidden
    // Thẻ tính năng kính trắng/10 chồng lên điểm sáng nhất.
    const glass = blend(WHITE, bg, 0.1);
    expect(contrast(WHITE, glass)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(blend(SKY_50, glass, 0.9), glass)).toBeGreaterThanOrEqual(4.5);
    // Không còn chữ mờ dưới AA trên hero.
    expect(login).not.toContain('tracking-widest text-teal-200');
    expect(login).not.toContain('leading-relaxed text-teal-50/85');
    expect(login).not.toContain('leading-relaxed text-teal-50/95');
  });

  it('panel thương hiệu premium + thẻ tính năng hiện cả trên điện thoại', () => {
    expect(login).toContain('Cổng quản trị bệnh viện');
    expect(login).toContain('bg-sky-300');
    expect(login).not.toContain('bg-amber-300');
    expect(login).toContain('his-trust-card');
    // Trước đây thẻ tin cậy ẩn hẳn dưới lg; nay chip gọn trên điện thoại.
    expect(login).toContain('flex flex-wrap gap-2 lg:flex-col lg:gap-3');
    expect(login).not.toContain('hidden flex-col gap-4 lg:flex');
    expect(login).toContain('lg:p-4');
    expect(login).toContain('Xác thực qua hệ thống gốc thật');
    expect(login).toContain('Phiên đăng nhập trượt 30 phút');
    expect(login).toContain('Đăng nhập chung một lần');
  });

  it('biểu mẫu kính mờ đổ bóng sâu, chữ phụ/placeholder đạt AA', () => {
    // Thẻ kính mờ + bóng sâu nay ở globals .his-login-card (dot-3335 ocean).
    expect(login).toContain('his-login-card');
    expect(login).toContain('his-form-panel');
    expect(login).toContain('placeholder:text-slate-500');
    expect(login).not.toContain('leading-relaxed text-slate-500');
    expect(contrast(SLATE_500, WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(SLATE_600, WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(login).toContain('min-h-dvh');
    expect(login).toContain('env(safe-area-inset-bottom)');
    expect(login).toContain('prefers-reduced-motion:reduce');
  });

  it('không đổi auth/phiên/đích chuyển/form-binding', () => {
    expect(login).toContain("fetch('/api/auth/login'");
    expect(login).toContain("method: 'POST'");
    expect(login).toContain('body: JSON.stringify({ username, password })');
    expect(login).toContain("router.push('/doi-mat-khau')");
    expect(login).toContain("resolveAdoptTarget(searchParams.get('next'))");
    expect(login).toContain('resolveSsoLoginUrl(');
    expect(login).toContain("failField('username', 'Vui lòng nhập tên đăng nhập')");
    expect(login).toContain("failField('password', 'Vui lòng nhập mật khẩu')");
    expect(login).toContain('autoComplete="username"');
    expect(login).toContain('autoComplete="current-password"');
    expect(login).not.toContain('ZZFAKE');
  });
});

describe('dot-3308 khung chờ đăng nhập đồng bộ thẻ thật', () => {
  it('hai cột gradient đậm + kính mờ, nhãn có dấu, không nút giả', () => {
    expect(loginLoading).toContain('linear-gradient(150deg, #073B5C 0%, #0A4D73 100%)');
    expect(loginLoading).toContain('lg:grid-cols-[1.08fr_1fr]');
    expect(loginLoading).toContain('Đang tải trang đăng nhập…');
    expect(loginLoading).toContain('role="status"');
    expect(loginLoading).not.toContain('<button');
    expect(loginLoading).not.toContain('text-teal-200');
  });
});

describe('dot-3308 giới thiệu/chọn cơ sở/đổi mật khẩu premium đồng bộ', () => {
  const heroGradient = 'his-hero-premium'; // dot-3340 ocean: hero xanh biển ở globals

  it('cả ba màn dùng hero xanh biển đậm + huy hiệu kính + chấm xanh biển nhạt', () => {
    for (const src of [about, orgs, changePassword]) {
      expect(src).toContain(heroGradient);
      expect(src).toContain('his-eyebrow-pill his-chip-glass');
      expect(src).toContain('bg-[#9CC6DE]');
      expect(src).not.toContain('bg-amber-300');
      expect(src).not.toContain('text-teal-200');
      expect(src).not.toContain('bg-teal-300/20');
    }
    expect(about).toContain('Nền tảng quản trị · Base HOSP');
    expect(orgs).toContain('Tổ chức · Base HOSP');
    expect(changePassword).toContain('Bảo mật tài khoản · Base HOSP');
  });

  it('giới thiệu: thẻ chặng + chip liên kết thật + lưới phạm vi', () => {
    expect(about).toContain('his-stage-card');
    expect(about).toContain('hover:border-[#9CC6DE]');
    expect(about).toContain('bg-[#0A4D73]');
    expect(about).toContain('min-h-[48px]');
    expect(about).toContain('href: \'/to-chuc/khoa-phong\'');
    expect(about).toContain('href: \'/thong-bao\'');
    expect(about).toContain('before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF]');
    expect(about).toContain('Giới thiệu nền tảng — Base HOSP');
  });

  it('chọn cơ sở/đổi mật khẩu: giữ nguyên luồng và giới hạn trung thực', () => {
    expect(orgs).toContain('<OrgsClient />');
    expect(orgs).toContain('href="/to-chuc"');
    expect(orgs).toContain('min-h-[48px] min-w-[44px]');
    expect(changePassword).toContain('<ChangePasswordClient');
    expect(changePassword).toContain('<LogoutButton />');
    expect(changePassword).toContain("redirect('/login')");
    expect(changePassword).not.toContain('<Shell');
    expect(changePassword).not.toContain('MobileBottomNav');
  });
});
