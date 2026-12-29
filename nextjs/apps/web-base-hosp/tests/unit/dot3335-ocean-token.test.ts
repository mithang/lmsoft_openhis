import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dot-3335 (OCEAN token): palette chuẩn toàn portal ở globals.css +
// layout.tsx — xanh biển đậm #073b5c/#0a4d73 (sidebar/hero/header),
// xanh biển chính #0a5c8c, accent sáng #1283c3, nền trắng/#f4f9fc,
// viền #d7e6ef, chữ #102a3c, chữ phụ #476274. Bỏ teal/emerald/xanh
// lá + hổ phách làm màu chủ đạo, giảm gradient rực, nghiêm túc y tế;
// xanh lá/vàng/đỏ chỉ còn ở trạng thái success/warning/danger.
// Giữ Be Vietnam Pro, token cũ dạng alias, input 48px, focus guard
// 2px (đổi màu xanh biển chính) và mọi guard a11y/print. Test đọc
// file thật + tính tương phản từ hex, không khẳng định bằng mắt.
const css = readFileSync('src/app/globals.css', 'utf8');
const layout = readFileSync('src/app/layout.tsx', 'utf8');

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

describe('dot-3335 ocean token', () => {
  it('có đủ token ocean chuẩn và alias token cũ trỏ về ocean', () => {
    for (const token of [
      '--his-ocean-deep: #073b5c',
      '--his-ocean-header: #0a4d73',
      '--his-ocean-primary: #0a5c8c',
      '--his-ocean-accent: #1283c3',
      '--his-ocean-bg: #f4f9fc',
      '--his-ocean-border: #d7e6ef',
      '--his-ocean-text: #102a3c',
      '--his-ocean-text-muted: #476274',
      // Alias cũ: component/slice chưa đổi tên vẫn nhận màu ocean.
      '--his-teal-50: #f4f9fc',
      '--his-teal-100: #dceef7',
      '--his-teal-600: #1283c3',
      '--his-teal-700: #0a5c8c',
      '--his-teal-800: #0a4d73',
      '--his-teal-900: #073b5c',
      '--his-navy-700: #0a4d73',
      '--his-navy-800: #073b5c',
      '--his-navy-900: #073b5c',
      '--his-accent: #1283c3',
      '--his-accent-strong: #0a5c8c',
      '--his-surface: #ffffff',
      '--his-surface-muted: #f4f9fc',
      '--his-border: #d7e6ef',
      '--his-text: #102a3c',
      '--his-text-muted: #476274',
      '--his-focus: #0a5c8c',
      '--his-link: #0a5c8c',
      '--his-link-hover: #0a4d73',
      '--his-hero-deep: #073b5c',
      '--his-hero-bright: #0a4d73',
    ]) {
      expect(css).toContain(token);
    }
  });

  it('không còn hex teal/emerald/hổ phách chủ đạo trong globals', () => {
    for (const hex of [
      '#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6',
      '#f0fdfa', '#ccfbf1', '#99f6e4', '#5eead4', '#7fd1c0',
      '#042f2e', '#031f2e', '#0b3b4a', '#0f3d4a', '#d1fae5',
      '#d97706', '#fcd34d',
      'rgb(20 184 166', 'rgb(45 212 191', 'rgb(94 234 212',
      'rgb(15 118 110', 'rgb(252 211 77', 'rgb(245 158 11',
      'from-teal-', 'via-teal-', 'to-teal-', 'ring-teal-',
    ]) {
      expect(css.toLowerCase()).not.toContain(hex);
    }
    // Selector legacy bg-teal/text-teal giữ để nhuộm lại DOM chưa
    // đổi class, nhưng màu hiển thị là gradient/chữ ocean.
    expect(css).toMatch(
      /button\.bg-teal-700,[\s\S]*?background: var\(--his-gradient-primary\)/,
    );
    expect(css).toMatch(/aside \.text-teal-800 \{\s*color: #9ccfe8/);
  });

  it('success/warning/danger chỉ còn ở trạng thái, giữ nguyên cặp AA', () => {
    for (const token of [
      '--his-success: #047857',
      '--his-success-bg: #ecfdf5',
      '--his-warning: #92400e',
      '--his-warning-bg: #fffbeb',
      '--his-danger: #b91c1c',
      '--his-danger-bg: #fef2f2',
      '--his-info: #0a5c8c',
      '--his-info-bg: #edf5fa',
    ]) {
      expect(css).toContain(token);
    }
    expect(contrast('#047857', '#ecfdf5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#92400e', '#fffbeb')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b91c1c', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    // Hover/chọn dòng bảng là tint ocean, không phải xanh lá thành công.
    expect(css).toMatch(/main tbody tr:hover \{\s*background-color: #eaf3f9/);
    expect(css).toMatch(
      /main tbody tr:has\(> td input\[type='checkbox'\]:checked\) \{\s*background-color: #d2e8f4/,
    );
  });

  it('gradient gọn 2 điểm dừng xanh biển, nền trang trắng/#f4f9fc trong sạch', () => {
    for (const gradient of [
      '--his-gradient-primary: linear-gradient(135deg, #0a5c8c, #0a4d73)',
      '--his-gradient-primary-hover: linear-gradient(135deg, #0a4d73, #073b5c)',
      '--his-gradient-sidebar: linear-gradient(180deg, #073b5c, #0a4d73)',
      '--his-gradient-thead: linear-gradient(180deg, #0a4d73, #073b5c)',
      '--his-gradient-page: linear-gradient(180deg, #ffffff, #f4f9fc)',
      '--his-gradient-hero: linear-gradient(135deg, #073b5c, #0a4d73)',
      '--his-gradient-brand: linear-gradient(160deg, #073b5c, #0a4d73)',
      '--his-gradient-btn: linear-gradient(180deg, #0a5c8c, #0a4d73)',
      'background: linear-gradient(135deg, #073b5c, #0a4d73)',
    ]) {
      expect(css).toContain(gradient);
    }
    expect(css).toMatch(/aside \{\s*background: var\(--his-gradient-sidebar\)/);
    expect(css).toMatch(
      /thead:not\(\.bg-amber-100\) th \{\s*background: var\(--his-gradient-thead\);/,
    );
    // Không còn quầng radial rực alpha cao ở nền trang/hero/login.
    expect(css).not.toMatch(/radial-gradient\([^\n]*rgb\(18 131 195 \/ 0\.(1[89]|2\d)\)/);
    expect(css).not.toMatch(/rgb\(10 92 140 \/ 0\.28\)/);
  });

  it('tương phản AA cho chữ chính/phụ/link/nút/sidebar/hero/header', () => {
    for (const [fg, bg] of [
      ['#102a3c', '#ffffff'],
      ['#102a3c', '#f4f9fc'],
      ['#476274', '#ffffff'],
      ['#476274', '#f4f9fc'],
      ['#476274', '#edf5fa'],
      ['#0a5c8c', '#ffffff'],
      ['#ffffff', '#0a5c8c'],
      ['#ffffff', '#0a4d73'],
      ['#ffffff', '#073b5c'],
      ['#eaf4fa', '#0a4d73'],
      ['#c2dcec', '#0a4d73'],
      ['#9ccfe8', '#0a4d73'],
      ['#dceef7', '#0a4d73'],
      ['#0a4d73', '#dceef7'],
      ['#102a3c', '#b9dcef'],
    ] as const) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // Accent sáng chỉ viền/trang trí/chữ lớn: đạt 3:1 phi văn bản
    // nhưng không dùng làm màu chữ thường hay nền chữ trắng.
    expect(contrast('#1283c3', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#ffffff', '#1283c3')).toBeLessThan(4.5);
    expect(css).not.toMatch(/color:\s*#1283c3/);
    expect(css).not.toMatch(/color:\s*var\(--his-accent\)/);
  });

  it('layout: themeColor xanh biển đậm, giữ Be Vietnam Pro subset vietnamese', () => {
    expect(layout).toContain("themeColor: '#073b5c'");
    expect(layout).not.toContain('#0f766e');
    expect(layout).toContain("import { Be_Vietnam_Pro } from 'next/font/google'");
    expect(layout).toContain("subsets: ['vietnamese', 'latin']");
    expect(layout).toContain("variable: '--font-be-vietnam-pro'");
    expect(layout).toContain("colorScheme: 'light'");
    expect(layout).not.toMatch(/maximumScale\s*:/);
    expect(css).toContain('var(--font-be-vietnam-pro)');
    expect(css).toContain("'Be Vietnam Pro'");
  });

  it('giữ guard: focus 2px xanh biển, input 48px, sàn 44px, clip/motion/forced/print', () => {
    expect(css).toContain('outline: 2px solid #0a5c8c');
    expect(css).toContain('outline-offset: 2px');
    expect(css).toMatch(
      /aside\[aria-label\] :focus-visible \{\s*outline: 2px solid #0a5c8c/,
    );
    expect(css).toContain('min-height: 48px');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('overflow-x: clip');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('outline: 2px solid Highlight');
    expect(css).toContain('@media print');
    // Cân bằng ngoặc: không unclosed block sau khi đổi palette.
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(stripped.split('{').length).toBe(stripped.split('}').length);
  });
});
