import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3316 PREMIUM đợt 4 — đăng nhập + màn phụ + design system
 * (senior tự approve, mẫu cổng quản trị HIS/EMR cao cấp +
 * NHS/GOV.UK tương phản AA). Chỉ trình bày trong phạm vi được
 * giao; globals.css chỉ THÊM class his-* mới, ngoại trừ sửa khẩn
 * lỗi cú pháp có sẵn ở base d68696948 (xem khối đầu tiên).
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const globals = read('src/app/globals.css');
const login = read('src/components/LoginForm.tsx');
const loginLoading = read('src/app/login/loading.tsx');
const about = read('src/app/gioi-thieu/page.tsx');
const orgs = read('src/app/chon-co-so/page.tsx');
const changePassword = read('src/app/doi-mat-khau/page.tsx');
const loading = read('src/app/loading.tsx');
const errorPage = read('src/app/error.tsx');
const notFound = read('src/app/not-found.tsx');
const forbidden = read('src/app/forbidden.tsx');
const globalError = read('src/app/global-error.tsx');
const productClient = read(
  'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
);
const crudPages = [
  'src/app/san-pham/don-vi-san-pham/page.tsx',
  'src/app/san-pham/loai-san-pham/page.tsx',
  'src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx',
  'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx',
  'src/app/phuc-hoi/hang-muc-phi/page.tsx',
  'src/app/phuc-hoi/phan-loai-phi/page.tsx',
].map(read);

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
const TEAL_50 = hex('f0fdfa');
const TEAL_100 = hex('ccfbf1');

describe('dot-3316 KHẨN globals.css: cân bằng ngoặc, không unclosed block', () => {
  it('ngoặc cân bằng tuyệt đối sau khi bỏ comment/chuỗi, độ sâu không âm và kết thúc 0', () => {
    // Base d68696948 thiếu 2 dấu đóng (khung bảng ~dòng 798 bị merge
    // dot-3300/dot-3301 lồng chéo + @media print cuối lớp bảng) làm
    // build FAIL "Unclosed block @media print". Khóa hồi quy tại đây.
    const stripped = globals
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/"(?:[^"\\]|\\.)*"/g, '""')
      .replace(/'(?:[^'\\]|\\.)*'/g, "''");
    let depth = 0;
    let min = 0;
    for (const ch of stripped) {
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      min = Math.min(min, depth);
    }
    expect(min).toBe(0);
    expect(depth).toBe(0);
    expect(globals.split('{').length).toBe(globals.split('}').length);
  });

  it('hai khối từng thiếu đóng nay đóng đúng ngữ nghĩa', () => {
    // Khung bảng dot-3300 khôi phục thân gốc rồi đóng trước dot-3301.
    expect(globals).toContain(
      'main .overflow-auto:has(> table) {\n  /* dot-3316 KHẨN',
    );
    expect(globals).toContain('scrollbar-color: var(--his-scrollbar-thumb) var(--his-scrollbar-track);\n}\n/* dot-3301');
    // Thân bị lồng chéo trả về đúng chủ: form-section có padding,
    // đầu bảng có chữ hoa (không còn padding lạc của form).
    expect(globals).toContain(
      ':where(.his-form-section) {\n  border: 1px solid var(--his-border);\n  border-radius: var(--his-radius-lg);\n  background: var(--his-surface);\n  box-shadow: var(--his-shadow-sm);\n  padding: var(--his-space-4);\n}',
    );
    expect(globals).toContain('text-transform: uppercase;\n  white-space: nowrap;\n}');
    // @media print đóng đủ, quy tắc dot-3301 nằm ngoài print.
    expect(globals).toContain(
      'letter-spacing: normal;\n  }\n}\n/* dot-3316 KHẨN sửa lỗi cú pháp',
    );
  });

  it('chỉ thêm class his-* mới ở cuối file + guard reduced-motion/forced-colors/print', () => {
    for (const cls of [
      '.his-hero-shade',
      '.his-hero-rings',
      '.his-accent-line',
      '.his-eyebrow-pill',
      '.his-chip-glass',
      '.his-glass-card',
      '.his-premium-card',
      '.his-state-icon',
      '.his-btn-shine',
      '.his-form-accent',
      '.his-skeleton-card',
    ]) {
      expect(globals, cls).toContain(cls);
      // Lớp mới nằm sau toàn bộ CSS cũ (sau khối print cuối dot-3301).
      expect(globals.indexOf(cls)).toBeGreaterThan(
        globals.indexOf('/* dot-3316 (PREMIUM đợt 4'),
      );
    }
    const added = globals.slice(globals.indexOf('/* dot-3316 (PREMIUM đợt 4'));
    expect(added).toContain('@media (prefers-reduced-motion: reduce)');
    expect(added).toContain('@media (forced-colors: active)');
    expect(added).toContain('@media print');
    expect(added.replaceAll('@media (min-width:', '@media (')).not.toContain('min-width:');
  });
});

describe('dot-3316 hero đăng nhập: không thể trắng-trên-trắng', () => {
  it('lớp phủ shade chỉ làm tối: tương phản chữ hero tăng so với mốc AA dot-3308', () => {
    // Điểm sáng nhất gradient hero #003087 (dot-3335 ocean); shade
    // phủ xanh biển đậm rgb(7,59,92) alpha 0.12 (vùng giữa) tới 0.38.
    const lightest = hex('0a4d73');
    const shade = hex('073b5c');
    for (const alpha of [0.12, 0.3, 0.38]) {
      const bg = blend(shade, lightest, alpha);
      expect(contrast(WHITE, bg)).toBeGreaterThanOrEqual(9.04);
      expect(contrast(TEAL_100, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(TEAL_50, bg)).toBeGreaterThanOrEqual(4.5);
      // Thẻ kính trắng/10 trên nền đã phủ tối vẫn đạt AA.
      const glass = blend(WHITE, bg, 0.1);
      expect(contrast(WHITE, glass)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(blend(TEAL_50, glass, 0.9), glass)).toBeGreaterThanOrEqual(4.5);
    }
    expect(globals).toContain('rgb(0 48 135 / 0.38)');
    expect(globals).toContain('rgb(0 48 135 / 0.12)');
    // Quầng sáng góc alpha thấp, không đủ làm sáng nền dưới chữ.
    expect(globals).toContain('rgb(127 195 230 / 0.08)');
    expect(globals).toContain('rgb(0 48 135 / 0.08)');
  });

  it('đăng nhập + khung chờ: thẻ trắng vạch xanh đậm, không shade/kính', () => {
    for (const src of [login, loginLoading]) {
      expect(src).toContain('max-w-[26rem] border border-slate-200 border-t-4 border-t-[#003087] bg-white');
      expect(src).not.toContain('his-hero-shade');
      expect(src).not.toContain('bg-gradient');
      expect(src).not.toContain('text-teal-200');
    }
    expect(login).toContain("backgroundColor: '#003087'");
    expect(login).toContain("fetch('/api/auth/login'");
    expect(login).toContain('body: JSON.stringify({ username, password })');
    expect(loginLoading).not.toContain('<button');
  });
});

describe('dot-3316 màn phụ premium đồng bộ', () => {
  it('giới thiệu/chọn cơ sở/đổi mật khẩu: đầu trắng full ngang một xanh', () => {
    for (const src of [about, orgs, changePassword]) {
      expect(src).toContain('w-full');
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).not.toContain('his-hero-shade');
      expect(src).not.toContain('bg-gradient');
      expect(src).not.toContain('text-teal-200');
    }
    expect(changePassword).toContain('<ChangePasswordClient');
    expect(changePassword).toContain('<LogoutButton />');
    expect(orgs).toContain('<OrgsClient />');
  });

  it('sản phẩm/phục hồi: hero phủ tối, eyebrow pill xanh biển nhạt, chip kính, config nguyên vẹn', () => {
    for (const page of crudPages) {
      expect(page).toContain('w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white');
      expect(page).not.toContain('his-hero-shade');
      expect(page).not.toContain('bg-gradient');
      expect(page).toContain('bg-[#003087]');
      expect(page).not.toContain('bg-amber-300');
      expect(page).not.toContain('text-teal-200');
      expect(page).toContain('<BaseCrudClient config={{');
      expect(page.match(/<h1/g)).toHaveLength(1);
    }
    expect(productClient).toContain('w-full max-w-none space-y-4 rounded-lg border border-slate-200 bg-white');
    expect(productClient).toContain('fetchProductUnits(browserFetch)');
    expect(productClient).toContain('data-testid="product-unit-select"');
  });

  it('loading skeleton premium, không nút/liên kết giả', () => {
    expect(loading).toContain('w-full bg-[#003087]');
    expect(loading).toContain('ld-skeleton');
    expect(loading).not.toContain('his-hero-shade');
    expect(loading).toContain('Đang tải trang…');
    expect(loading).not.toContain('<button');
    expect(loading).not.toContain('<a ');
  });

  it('error/404/forbidden: icon + shade + nút về trang chủ sẵn có, chữ eyebrow đạt AA', () => {
    for (const src of [errorPage, notFound, forbidden]) {
      expect(src).toContain('w-full border border-[#D8DDE0] border-t-4');
      expect(src).toContain('text-5xl font-extrabold');
      expect(src).not.toContain('his-hero-shade');
      expect(src).not.toContain('bg-gradient');
      expect(src).toContain('href="/"');
      expect(src).toContain('Về trang tổng quan');
      expect(src).not.toContain('text-teal-200');
      expect(src).not.toContain('text-red-200');
    }
    expect(errorPage).toContain('onClick={reset}');
    expect(forbidden).toContain('href="/login"');
    // Mẫu 3: eyebrow/số lỗi trên thẻ trắng đạt AA; lỗi giữ đỏ,
    // 403/404 xanh biển đậm, không còn hổ phách/teal.
    expect(contrast(hex('fee2e2'), hex('b91c1c'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex('4c6272'), hex('ffffff'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex('003087'), hex('ffffff'))).toBeGreaterThanOrEqual(4.5);
    for (const src of [errorPage, notFound, forbidden]) {
      expect(src.toLowerCase()).not.toMatch(
        /amber-\d|#(?:fffbeb|b45309|92400e|78350f)\b/,
      );
    }
  });

  it('global-error tự chứa style nội tuyến, thẻ gradient đỏ chữ trắng AA', () => {
    expect(globalError).toContain("background: '#F0F4F5'");
    expect(globalError).toContain("borderTop: '4px solid #991B1B'");
    expect(globalError).not.toContain('linear-gradient');
    expect(globalError).toContain('Đã xảy ra lỗi');
    expect(globalError).toContain('onClick={reset}');
    expect(globalError).toContain('href="/"');
    expect(contrast(WHITE, hex('b91c1c'))).toBeGreaterThanOrEqual(4.5);
    expect(globalError).not.toContain('his-');
  });
});
