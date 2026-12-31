import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 1 S5 web-mrqc — nền CSS toàn cục mẫu 3 trong globals.css:
 * một xanh biển đậm #003087, trắng/xám chủ đạo, nghiêm túc cho HIS;
 * không màu mới ngoài bảng mẫu 3 đã chốt ở web-base-hosp/web-base-web,
 * không gradient. Kèm forced-colors / prefers-contrast / print /
 * reduced-motion / chống iOS tự phóng to khi chạm ô nhập.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định về màu/gradient chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

const MAU3_HEX = new Set([
  '#003087',
  '#ffffff',
  '#fff',
  '#f0f4f5',
  '#e8edee',
  '#d8dde0',
  '#212b32',
  '#4c6272',
  '#768692',
]);

describe('mrqc vòng 1 S5 — globals.css mẫu 3', () => {
  it('token mẫu 3 đầy đủ, một xanh #003087, color-scheme sáng', () => {
    expect(code).toContain('color-scheme: light');
    expect(code).toContain('--his-mau3-blue: #003087');
    expect(code).toContain('--his-mau3-bg: #f0f4f5');
    expect(code).toContain('--his-mau3-surface: #ffffff');
    expect(code).toContain('--his-mau3-header-grey: #e8edee');
    expect(code).toContain('--his-mau3-border: #d8dde0');
    expect(code).toContain('--his-mau3-text: #212b32');
    expect(code).toContain('--his-mau3-muted: #4c6272');
    expect(code).toContain('--his-mau3-control-border: #768692');
  });

  it('không màu mới ngoài bảng mẫu 3, không gradient, không bóng màu', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    /* "teal" chỉ được xuất hiện trong tên class utility cũ được nhuộm lại. */
    expect(code).not.toMatch(/emerald|cyan|sky|violet|fuchsia|pink|orange|amber|yellow|lime|green|indigo|purple/i);
  });

  it('nền trang/chữ theo token, chọn chữ và thanh cuộn theo một xanh', () => {
    expect(code).toMatch(/body\s*\{[^}]*background-color:\s*var\(--his-mau3-bg\)/);
    expect(code).toMatch(/body\s*\{[^}]*color:\s*var\(--his-mau3-text\)/);
    expect(code).toMatch(/::selection\s*\{[^}]*background:\s*var\(--his-mau3-blue\)[^}]*color:\s*var\(--his-mau3-surface\)/);
    expect(code).toContain('scrollbar-color: var(--his-mau3-control-border) transparent');
    expect(code).toContain('accent-color: var(--his-mau3-blue)');
  });

  it('utility teal cũ trong component được nhuộm về mẫu 3 (không sửa component ở slice này)', () => {
    /* Nền/chữ/viền teal đang dùng thật trong src (đếm trên nền e0b119410). */
    expect(code).toMatch(/\.bg-teal-700[^{]*\{[^}]*background-color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.hover\\:bg-teal-800:hover[^{]*\{[^}]*background-color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.focus\\:bg-teal-700:focus[^{]*\{[^}]*background-color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.text-teal-700[^{]*\{[^}]*color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.text-teal-800[^{]*\{[^}]*color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.text-teal-900[^{]*\{[^}]*color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.hover\\:text-teal-900:hover[^{]*\{[^}]*color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.border-teal-700[^{]*\{[^}]*border-color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.focus\\:border-teal-700:focus[^{]*\{[^}]*border-color:\s*var\(--his-mau3-blue\)/);
    expect(code).toMatch(/\.bg-teal-50[^{]*\{[^}]*background-color:\s*var\(--his-mau3-bg\)/);
    expect(code).toMatch(/\.bg-teal-100[^{]*\{[^}]*background-color:\s*var\(--his-mau3-header-grey\)/);
    expect(code).toMatch(/\.border-teal-200[^{]*\{[^}]*border-color:\s*var\(--his-mau3-border\)/);
    expect(code).toMatch(/\.hover\\:bg-teal-50:hover[^{]*\{[^}]*background-color:\s*var\(--his-mau3-bg\)/);
    /* Vòng focus ring teal: --tw-ring-color là biến Tailwind đọc. */
    expect(code).toMatch(/\.focus\\:ring-teal-600:focus[^{]*\{[^}]*--tw-ring-color:\s*var\(--his-mau3-blue\)/);
  });

  it('focus bàn phím luôn nhìn thấy bằng viền xanh mẫu 3', () => {
    expect(code).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\)[^}]*outline-offset:\s*2px/);
  });

  it('forced-colors: trả màu hệ thống, không ép giữ màu thương hiệu', () => {
    const block = code.match(/@media \(forced-colors: active\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(block).toContain('Canvas');
    expect(block).toContain('CanvasText');
    expect(block).toContain('LinkText');
    expect(block).toContain('ButtonFace');
    expect(block).toContain('ButtonText');
    expect(block).toContain('Highlight');
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('prefers-contrast: more — chữ phụ/viền đậm lên, viền focus dày hơn', () => {
    const block = code.match(/@media \(prefers-contrast: more\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(block).toContain('--his-mau3-muted: var(--his-mau3-text)');
    expect(block).toContain('--his-mau3-border: var(--his-mau3-control-border)');
    expect(block).toMatch(/outline-width:\s*4px/);
  });

  it('reduced-motion: tắt chuyển động và cuộn mượt', () => {
    const block = code.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(block).toContain('animation-duration: 0.01ms !important');
    expect(block).toContain('transition-duration: 0.01ms !important');
    expect(block).toContain('scroll-behavior: auto !important');
  });

  it('iOS không tự phóng to: ô nhập 16px ở khổ hẹp, text-size-adjust 100%', () => {
    expect(code).toContain('-webkit-text-size-adjust: 100%');
    const block = code.match(/@media \(max-width: 767px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(block).toContain("input:not([type='checkbox']):not([type='radio'])");
    expect(block).toContain('select');
    expect(block).toContain('textarea');
    expect(block).toContain('font-size: 16px');
  });

  it('print giữ nguyên nền cũ và bỏ bóng/màu nền trang khi in', () => {
    expect(code).toContain('@media print');
    expect(code).toContain('display: table-header-group');
    expect(code).toContain('display: table-footer-group');
    expect(code).toContain('break-inside: avoid');
    const block = code.slice(code.indexOf('@media print'));
    expect(block).toContain('box-shadow: none !important');
    expect(block).toContain('text-shadow: none !important');
  });

  it('ngoặc và chú thích cân bằng', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
  });
});
