import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dot-3298 PREMIUM design-system: lớp chồng cuối globals.css (token +
// utility his-* + sidebar navy/thead/nút/ô nhập/thẻ). Test đọc CSS thật,
// kiểm guard cũ còn nguyên, utility đủ mặt và tương phản AA tính từ hex
// trong file (không khẳng định bằng mắt).
const css = readFileSync('src/app/globals.css', 'utf8');
const marker = 'dot-3298 (PREMIUM design-system';
const premium = css.slice(css.indexOf(marker));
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

describe('dot-3298 premium design-system', () => {
  it('giữ nguyên guard cũ trước lớp premium (44px/focus/clip/motion/forced/print)', () => {
    expect(before).toContain('min-height: 44px');
    expect(before).toContain('outline: 2px solid #003087'); // dot-3335 ocean
    expect(before).toContain('overflow-x: clip');
    expect(before).toContain('@media (prefers-reduced-motion: reduce)');
    expect(before).toContain('@media (forced-colors: active)');
    expect(before).toContain('outline: 2px solid Highlight');
    expect(before).toContain('@media print');
    // Lớp premium nằm cuối file, sau mọi guard.
    expect(css.indexOf(marker)).toBeGreaterThan(before.lastIndexOf('@media print'));
  });

  it('có đủ token teal/navy/accent/surface/border/gradient/shadow/radius/spacing/focus/scrollbar', () => {
    for (const token of [
      '--his-teal-700: #003087',
      '--his-navy-900:',
      '--his-accent:',
      '--his-surface:',
      '--his-surface-muted:',
      '--his-border:',
      '--his-gradient-primary:',
      '--his-gradient-sidebar:',
      '--his-gradient-thead:',
      '--his-gradient-page:',
      '--his-shadow-sm:',
      '--his-shadow-md:',
      '--his-shadow-lg:',
      '--his-radius-md: 12px',
      '--his-radius-lg: 16px',
      '--his-space-4:',
      '--his-focus: #003087',
      '--his-focus-ring:',
      '--his-scrollbar-thumb:',
      '--his-scrollbar-track:',
    ]) {
      expect(premium, token).toContain(token);
    }
    expect(premium).toContain('scrollbar-color: var(--his-scrollbar-thumb)');
    expect(premium).toContain('::-webkit-scrollbar-thumb');
  });

  it('body/main gradient nhạt, sidebar aside navy chữ sáng, selector không phá hộp cảnh báo trắng', () => {
    expect(premium).toMatch(/body \{\s*background-image: var\(--his-gradient-page\)/);
    expect(premium).toMatch(/main \{\s*background-image:/);
    expect(premium).toMatch(/aside \{\s*background: var\(--his-gradient-sidebar\)/);
    // Chỉ nhắm utility chữ tối của Shell/nav, không nhuộm `aside p` trần
    // (hộp cảnh báo trắng/vạch #003087 mẫu 3 phải giữ nền sáng chữ tối).
    for (const sel of ['aside .text-teal-800', 'aside .text-slate-500', 'aside .text-slate-800']) {
      expect(premium, sel).toContain(sel);
    }
    expect(premium).not.toMatch(/aside p \{/);
    expect(premium).not.toContain('.text-amber-900');
    expect(premium).toContain('aside a.his-nav-active');
    // Focus sidebar vẫn outline guard + vòng sáng phụ trên navy.
    expect(premium).toContain('aside[aria-label] :focus-visible');
    expect(premium).toMatch(/aside\[aria-label\] :focus-visible \{\s*outline: 2px solid #003087/);
  });

  it('thẻ radius 16 + shadow, thead navy/teal sticky chữ trắng, nút chính gradient, ô nhập radius 12 + focus ring', () => {
    expect(premium).toMatch(/\.his-surface,[\s\S]*?border-radius: var\(--his-radius-lg\)/);
    expect(premium).toContain('box-shadow: var(--his-shadow-sm)');
    // Sticky giữ từ lớp trước, premium chỉ thêm nền/chữ cho thead.
    // Mẫu 3 bỏ thead amber nên selector loại trừ cũ (nếu còn) chỉ
    // được phép là dạng :not(.bg-amber-100), không bắt buộc nữa.
    expect(before).toMatch(/thead th \{\s*position: sticky/);
    expect(premium).toMatch(
      /thead(?::not\(\.bg-amber-100\))? th \{\s*background: var\(--his-gradient-thead\);\s*color: #ffffff/,
    );
    // Không còn hex hổ phách/xanh lá hiển thị trong lớp premium.
    expect(premium.toLowerCase()).not.toMatch(
      /#(?:fffbeb|fef3c7|fde68a|92400e|78350f|f59e0b|b45309|ecfdf5|a7f3d0|065f46|047857|059669)\b/,
    );
    // Nút chính: token bg-teal nguyên class (không khớp hover:bg-*).
    expect(premium).toContain('button.bg-teal-700');
    expect(premium).not.toContain("[class*='bg-teal']");
    expect(premium).toMatch(/button\.bg-teal-700,[\s\S]*?background: var\(--his-gradient-primary\)/);
    expect(premium).toMatch(/body input:not\(\[type='checkbox'\]\)[\s\S]*?border-radius: var\(--his-radius-md\)/);
    expect(premium).toContain('box-shadow: var(--his-focus-ring)');
  });

  it('đủ 9 utility his-* với sàn 44px cho phần tử bấm/nhập', () => {
    for (const cls of [
      ':where(.his-btn, .his-btn-primary) {',
      ':where(.his-btn-primary) {',
      ':where(.his-input) {',
      ':where(.his-badge) {',
      ':where(.his-card) {',
      ':where(.his-table-wrap) {',
      ':where(.his-page-title) {',
      ':where(.his-toolbar) {',
      ':where(.his-alert) {',
    ]) {
      expect(premium, cls).toContain(cls);
    }
    expect(premium).toMatch(/:where\(\.his-btn, \.his-btn-primary\) \{[\s\S]*?min-height: 44px/);
    expect(premium).toMatch(/:where\(\.his-input\) \{[\s\S]*?min-height: 44px/);
    expect(premium).toMatch(/:where\(\.his-btn-primary\) \{[\s\S]*?background: var\(--his-gradient-primary\)/);
    expect(premium).toMatch(/:where\(\.his-table-wrap\) \{[\s\S]*?overflow-x: auto/);
    expect(premium).toMatch(/:where\(\.his-card\) \{[\s\S]*?border-radius: var\(--his-radius-lg\)/);
  });

  it('mobile không tràn: không width cố định lớn, toolbar xếp dọc ở khổ hẹp', () => {
    expect(premium).toContain('@media (max-width: 639px)');
    expect(premium).toMatch(/@media \(max-width: 639px\) \{[\s\S]*?\.his-toolbar \{\s*flex-direction: column/);
    expect(premium).not.toMatch(/(^|[^-])width:\s*(100vw|[5-9]\d\dpx|\d{4,}px)/m);
    expect(premium.replaceAll('@media (min-width:', '@media (')).not.toContain('min-width:'); // media query hợp lệ, cấm thuộc tính gây tràn
    expect(premium).toContain('max-width: 100%');
  });

  it('forced-colors + print của lớp premium trả màu hệ thống/trắng đen', () => {
    const forced = premium.slice(premium.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('background: Canvas');
    expect(forced).toContain('color: CanvasText');
    expect(forced).toContain('outline: 2px solid Highlight');
    const print = premium.slice(premium.lastIndexOf('@media print'));
    expect(print).toContain('background: #ffffff !important');
    expect(print).toContain('color: #000000 !important');
    expect(print).toContain('box-shadow: none !important');
  });

  it('tương phản AA ≥4.5 cho chữ trên sidebar/thead/nút/badge/alert (tính từ hex)', () => {
    // Sidebar (dot-3335 ocean): điểm sáng nhất gradient là #003087.
    expect(contrast('#eaf4fa', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#c2dcec', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#9ccfe8', '#003087')).toBeGreaterThanOrEqual(4.5);
    // Thead/nút chính: trắng trên xanh biển sáng nhất của gradient.
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
    // Badge/alert.
    expect(contrast('#003087', '#dceef7')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#f4f9fc')).toBeGreaterThanOrEqual(4.5);
    // Token trong file khớp hex đã tính.
    expect(premium).toContain('--his-sidebar-text: #eaf4fa');
    expect(premium).toContain(
      '--his-gradient-sidebar: linear-gradient(180deg, #003087, #003087)',
    );
  });
});
