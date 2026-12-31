import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 5 S5 web-mrqc — bổ sung lớp CSS còn thiếu thật của globals.css
 * mẫu 3 (một xanh #003087 / trắng / xám, không màu mới, không
 * gradient), đối chiếu src thật: Shell/LoginForm dùng min-h-screen
 * (100vh trên iOS gồm vùng dưới thanh địa chỉ), 23 role=alert và
 * 32 role=status mất nền/viền ngữ nghĩa ở forced-colors, 3 chỗ
 * truncate bị cắt chữ khi in, select/textarea thua độ ưu tiên của
 * class cỡ chữ utility nên chống iOS tự phóng to chưa chắc thắng.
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

describe('mrqc vòng 5 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('màn thấp/iOS: min-h-screen theo dvh, không tính vùng dưới thanh địa chỉ', () => {
    /* Shell và LoginForm đều bọc trang bằng min-h-screen (100vh). */
    expect(code).toMatch(/\.min-h-screen\s*\{[^}]*min-height:\s*100dvh/);
    /* Menu thả xuống và textarea màn thấp vòng 4 giữ nguyên. */
    const block = mediaBlock('@media (max-height: 500px)');
    expect(block).toMatch(/nav li > ul[^{]*\{[^}]*overflow-y:\s*auto/);
    expect(block).toMatch(/textarea\s*\{[^}]*max-height:\s*40dvh/);
  });

  it('iOS zoom: select/textarea đủ độ ưu tiên thắng class cỡ chữ utility', () => {
    /* Selector phần tử trần (0,0,1) thua .text-sm (0,1,0) của
       Tailwind; thêm [class] nâng lên (0,1,1) mới chắc 16px. */
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      const block = mediaBlock(query);
      expect(block, query).toContain('select[class]');
      expect(block, query).toContain('textarea[class]');
      expect(block, query).toContain('font-size: 16px');
      expect(block, query).toContain('[contenteditable]');
    }
  });

  it('forced-colors: hộp alert/status còn viền CanvasText khi nền ngữ nghĩa bị loại bỏ', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(
      /\[role='alert'\][^{]*\{[^}]*border:\s*1px solid CanvasText[^}]*color:\s*CanvasText/,
    );
    expect(block).toMatch(/\[role='status'\][^{]*\{[^}]*border:\s*1px solid CanvasText/);
    /* Chú thích bảng và thanh cuộn cũng theo màu hệ thống. */
    expect(block).toMatch(/\bcaption\b[^{]*\{[^}]*color:\s*CanvasText/);
    expect(block).toMatch(/::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*CanvasText/);
    /* Trạng thái chọn/focus vòng 1–4 giữ nguyên. */
    expect(block).toContain('background: Highlight');
    expect(block).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/);
  });

  it('prefers-contrast more: hộp alert/status viền dày 2px như viền điều khiển', () => {
    const block = mediaBlock('@media (prefers-contrast: more)');
    expect(block).toMatch(/\[role='alert'\][^{]*\{[^}]*border-width:\s*2px/);
    expect(block).toMatch(/\[role='status'\][^{]*\{[^}]*border-width:\s*2px/);
    expect(block).toMatch(/outline-width:\s*4px/);
  });

  it('print: chữ truncate hiện đủ trên giấy, hộp alert/status không tách trang', () => {
    const block = code.slice(code.indexOf('@media print'));
    expect(block).toMatch(
      /\.truncate\s*\{[^}]*overflow:\s*visible\s*!important[^}]*white-space:\s*normal\s*!important/,
    );
    expect(block).toMatch(/\[role='alert'\][^{]*\{[^}]*break-inside:\s*avoid/);
    expect(block).toMatch(/\[role='status'\][^{]*\{[^}]*break-inside:\s*avoid/);
  });

  it('reduced-motion vòng 1–3 giữ nguyên, không cuộn mượt ở đâu', () => {
    const motion = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(motion).toContain('animation-duration: 0.01ms !important');
    expect(motion).toContain('transition-duration: 0.01ms !important');
    expect(motion).toContain('*::backdrop');
    expect(code).not.toContain('scroll-behavior: smooth');
  });

  it('ngoặc, chú thích cân bằng và không ký tự CJK', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
  });
});
