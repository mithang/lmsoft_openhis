import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dot-3327 PREMIUM typography/token: Be Vietnam Pro nạp thật bằng
// next/font ở layout.tsx (tự host lúc build, subset vietnamese,
// runtime không tải mạng) + lớp token/thang chữ cuối globals.css.
// Test đọc file thật, kiểm font nối đúng biến CSS, thang chữ cấp
// bậc rõ, số liệu tabular-nums, tương phản AA tính từ hex trong
// file và guard cũ còn nguyên (không khẳng định bằng mắt).
const layout = readFileSync('src/app/layout.tsx', 'utf8');
const css = readFileSync('src/app/globals.css', 'utf8');
const marker = 'dot-3327 (PREMIUM typography/token';
const layer = css.slice(css.indexOf(marker));
const before = css.slice(0, css.indexOf(marker));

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
function tokenHex(name: string): string {
  const m = layer.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`));
  if (!m) throw new Error(`thiếu token ${name}`);
  return m[1];
}

describe('dot-3327 typography/token premium', () => {
  it('nạp Be Vietnam Pro thật bằng next/font, subset vietnamese, không tải mạng lúc runtime', () => {
    expect(layout).toContain("import { Be_Vietnam_Pro } from 'next/font/google'");
    expect(layout).toContain("subsets: ['vietnamese', 'latin']");
    expect(layout).toContain("weight: ['400', '500', '600', '700', '800']");
    expect(layout).toContain("display: 'swap'");
    expect(layout).toContain("variable: '--font-be-vietnam-pro'");
    expect(layout).toContain('className={beVietnamPro.variable}');
    expect(layout).toContain('<html lang="vi"');
    // Không link font ngoài lúc runtime (Google Fonts CDN/@import).
    for (const src of [layout, layer]) {
      expect(src).not.toContain('fonts.googleapis.com');
      expect(src).not.toContain('fonts.gstatic.com');
      expect(src).not.toContain('@import');
    }
  });

  it('token họ chữ nối biến next/font và áp lên body + điều khiển biểu mẫu', () => {
    expect(layer).toContain('--his-font-sans:');
    expect(layer).toContain('var(--font-be-vietnam-pro)');
    expect(layer).toContain("'Be Vietnam Pro'");
    expect(layer).toContain('--his-font-mono:');
    expect(layer).toMatch(/body \{[^}]*font-family: var\(--his-font-sans\)/);
    expect(layer).toMatch(
      /:where\(button, input, select, textarea\) \{[^}]*font-family: inherit/,
    );
  });

  it('thang chữ/leading/weight/tracking rõ cấp, display co giãn clamp', () => {
    for (const token of [
      '--his-text-xs: 0.75rem',
      '--his-text-sm: 0.8125rem',
      '--his-text-base: 0.9375rem',
      '--his-text-md: 1rem',
      '--his-text-lg: 1.125rem',
      '--his-text-xl: 1.25rem',
      '--his-text-2xl: 1.5rem',
      '--his-leading-tight:',
      '--his-leading-heading:',
      '--his-leading-body: 1.6',
      '--his-weight-regular: 400',
      '--his-weight-medium: 500',
      '--his-weight-semibold: 600',
      '--his-weight-bold: 700',
      '--his-weight-extrabold: 800',
      '--his-tracking-tight:',
      '--his-tracking-eyebrow:',
    ]) {
      expect(layer).toContain(token);
    }
    expect(layer).toMatch(/--his-text-3xl: clamp\(/);
    expect(layer).toMatch(/--his-text-display: clamp\(/);
    // Tiêu đề mặc định specificity 0 để utility Tailwind luôn thắng.
    expect(layer).toMatch(/:where\(h1\) \{[^}]*--his-text-3xl/);
    expect(layer).toMatch(/:where\(h2\) \{[^}]*--his-text-xl/);
    expect(layer).toMatch(/:where\(h3\) \{[^}]*--his-text-lg/);
  });

  it('số liệu tabular-nums cho bảng/thời gian/KPI/badge', () => {
    expect(layer).toMatch(
      /:where\(table, time, output, \.his-num\) \{[^}]*font-variant-numeric: tabular-nums/,
    );
    expect(layer).toMatch(/\.his-kpi-value \{[^}]*tabular-nums/);
    expect(layer).toContain('.his-display');
    expect(layer).toContain('.his-lede');
    expect(layer).toContain('.his-eyebrow');
    expect(layer).toContain('.his-caption');
  });

  it('token màu ngữ nghĩa + spacing/radius/shadow bổ sung, tương phản AA', () => {
    for (const token of [
      '--his-success:',
      '--his-success-bg:',
      '--his-warning:',
      '--his-warning-bg:',
      '--his-danger:',
      '--his-danger-bg:',
      '--his-info:',
      '--his-info-bg:',
      '--his-link: #003087',
      '--his-space-8: 2rem',
      '--his-space-12: 3rem',
      '--his-radius-xs: 6px',
      '--his-shadow-xs:',
      '--his-shadow-card:',
      '--his-shadow-card-hover:',
    ]) {
      expect(layer).toContain(token);
    }
    for (const [fg, bg] of [
      ['--his-success', '--his-success-bg'],
      ['--his-warning', '--his-warning-bg'],
      ['--his-danger', '--his-danger-bg'],
      ['--his-info', '--his-info-bg'],
    ] as const) {
      expect(contrast(tokenHex(fg), tokenHex(bg))).toBeGreaterThanOrEqual(4.5);
    }
    // Chữ liên kết xanh biển chính trên trắng đạt AA chữ thường (dot-3335).
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('giữ nguyên guard cũ trước lớp typography (44px/focus/clip/motion/forced/print)', () => {
    expect(before).toContain('min-height: 44px');
    expect(before).toContain('outline: 2px solid #003087');
    expect(before).toContain('overflow-x: clip');
    expect(before).toContain('@media (prefers-reduced-motion: reduce)');
    expect(before).toContain('@media (forced-colors: active)');
    expect(before).toContain('@media print');
    expect(css.indexOf(marker)).toBeGreaterThan(0);
    // Lớp mới có print riêng: badge in trắng chữ đen, body 11pt.
    expect(layer).toContain('@media print');
    expect(layer).toContain('font-size: 11pt');
  });
});
