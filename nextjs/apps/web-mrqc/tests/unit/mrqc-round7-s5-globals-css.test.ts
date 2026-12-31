import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 7 S5 web-mrqc — bổ sung lớp CSS còn thiếu thật của globals.css
 * mẫu 3 (một xanh #003087 / trắng / xám, không màu mới, không
 * gradient), đối chiếu src thật: aria-invalid ở LoginForm và
 * SysConfigClient (4 chỗ) chỉ dựa vào màu viền ngữ nghĩa, liên kết
 * text-white trên nền xanh ở not-found khi in bị bỏ nền, và py-8/py-6
 * của các main chiếm chiều cao ở màn thấp. Reduced-motion và
 * iOS-zoom vòng 1–6 đã đủ nên chỉ giữ guard, không thêm thừa.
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

describe('mrqc vòng 7 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('forced-colors: ô aria-invalid còn dấu hiệu hình dạng, dấu mục danh sách theo CanvasText', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    /* Viền đỏ ngữ nghĩa bị hệ thống loại bỏ; viền đứt nét dày giữ
       dấu hiệu lỗi không chỉ dựa vào màu, không đụng vòng focus. */
    expect(block).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*3px[^}]*border-style:\s*dashed/,
    );
    expect(block).toMatch(/::marker\s*\{[^}]*color:\s*CanvasText/);
    expect(block).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/);
  });

  it('prefers-contrast more: ô aria-invalid viền đứt nét dày, không chỉ dựa vào màu', () => {
    const block = mediaBlock('@media (prefers-contrast: more)');
    expect(block).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*3px[^}]*border-style:\s*dashed/,
    );
    expect(block).toMatch(/outline-width:\s*4px/);
  });

  it('print: chữ trắng trên nền xanh không thành trắng trên trắng khi bỏ nền', () => {
    const block = code.slice(code.indexOf('@media print'));
    /* Liên kết not-found dùng text-white (class thắng selector a) và
       print-color-adjust economy bỏ nền xanh nên trước đây mất chữ. */
    expect(block).toMatch(
      /\.text-white\s*\{[^}]*color:\s*var\(--his-mau3-text\)\s*!important/,
    );
    expect(block).toContain("[role='search']");
    expect(block).toMatch(/\.truncate\s*\{[^}]*overflow:\s*visible\s*!important/);
  });

  it('màn thấp: đệm dọc main thu lại, menu và textarea vòng 4–6 giữ nguyên', () => {
    const block = mediaBlock('@media (max-height: 500px)');
    /* py-8 chỉ ở main của LoginForm/error/loading/not-found và py-6
       chỉ ở main của Shell; màn thấp đệm 2rem/1,5rem đẩy form khỏi
       khung nhìn, thu về 1rem mà mục tiêu chạm 44px không đổi. */
    expect(block).toMatch(
      /\.py-8,\s*\n?\s*\.py-6\s*\{[^}]*padding-top:\s*1rem[^}]*padding-bottom:\s*1rem/,
    );
    expect(block).toMatch(/details > nav[^{]*\{[^}]*overflow-y:\s*auto/);
    expect(block).toMatch(/textarea\s*\{[^}]*max-height:\s*40dvh/);
  });

  it('iOS zoom và reduced-motion vòng 1–6 giữ nguyên, không thêm thừa', () => {
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      const block = mediaBlock(query);
      expect(block, query).toContain('font-size: 16px');
      expect(block, query).toContain('[contenteditable]');
    }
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
