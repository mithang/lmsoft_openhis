import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 3 S5 web-mrqc — bổ sung phần còn thiếu của globals.css mẫu 3
 * (một xanh #003087 / trắng / xám, không màu mới, không gradient):
 * forced-colors cho trạng thái chọn aria-pressed/aria-selected và
 * details/summary của Shell, prefers-contrast đậm cả viền điều khiển,
 * print ẩn thanh trên + menu hệ thống của Shell (trước đây lọt vào
 * bản in), reduced-motion phủ cả ::backdrop, chống iOS tự phóng to
 * phủ cả vùng contenteditable.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định về màu chỉ xét mã thật. */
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

function mediaBlock(query: string): string {
  const start = code.indexOf(query);
  if (start < 0) return '';
  /* Lấy tới dấu đóng khối ở cột 0 đầu tiên sau điểm bắt đầu. */
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

describe('mrqc vòng 3 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('forced-colors: aria-pressed/aria-selected đang chọn theo Highlight như aria-current', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(
      /\[aria-pressed='true'\][^{]*\{[^}]*background:\s*Highlight[^}]*color:\s*HighlightText/,
    );
    expect(block).toMatch(
      /\[aria-selected='true'\][^{]*\{[^}]*background:\s*Highlight[^}]*color:\s*HighlightText/,
    );
    /* aria-current mọi giá trị thật (không chỉ 'page'), trừ 'false'. */
    expect(block).toMatch(/\[aria-current\]:not\(\[aria-current='false'\]\)/);
  });

  it('forced-colors: details/summary của Shell theo CanvasText, focus đủ viền Highlight', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(/\bdetails\b[^{]*\{[^}]*border-color:\s*CanvasText/);
    expect(block).toMatch(/\bsummary\b[^{]*\{[^}]*color:\s*CanvasText/);
    /* Vòng ring bằng box-shadow bị hệ thống loại bỏ ở forced-colors,
       nên focus phải có outline đầy đủ, không chỉ đổi màu outline. */
    expect(block).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/);
  });

  it('prefers-contrast more: viền điều khiển đậm lên mức chữ chính, gạch chân dày hơn', () => {
    const block = mediaBlock('@media (prefers-contrast: more)');
    expect(block).toMatch(/--his-mau3-control-border:\s*var\(--his-mau3-text\)/);
    expect(block).toMatch(/text-decoration-thickness:\s*2px/);
  });

  it('print: ẩn thanh trên và menu hệ thống của Shell, giữ header trong main, khổ A4', () => {
    const block = code.slice(code.indexOf('@media print'));
    expect(block).toMatch(/header:not\(main header\)/);
    expect(block).toMatch(/details:not\(main details\)/);
    expect(block).toMatch(/@page\s*\{[^}]*size:\s*A4/);
    /* Chú thích bảng không bị bỏ lại cuối trang tách khỏi bảng. */
    expect(block).toMatch(/\bcaption\b[^{]*\{[^}]*break-after:\s*avoid/);
  });

  it('reduced-motion: phủ cả ::backdrop của hộp thoại', () => {
    const block = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(block).toContain('*::backdrop');
  });

  it('iOS zoom: vùng contenteditable cũng 16px ở khổ hẹp và thiết bị cảm ứng', () => {
    expect(mediaBlock('@media (max-width: 767px)')).toContain('[contenteditable]');
    expect(mediaBlock('@media (hover: none) and (pointer: coarse)')).toContain(
      '[contenteditable]',
    );
  });

  it('ngoặc, chú thích cân bằng và không ký tự CJK', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
  });
});
