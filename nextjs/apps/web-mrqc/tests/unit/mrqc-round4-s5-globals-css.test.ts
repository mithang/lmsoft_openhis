import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 4 S5 web-mrqc — bổ sung lớp CSS còn thiếu thật của globals.css
 * mẫu 3 (một xanh #003087 / trắng / xám, không màu mới, không
 * gradient): màn thấp (menu thả xuống của Shell và textarea không
 * tràn khỏi khung nhìn), forced-colors đúng màu hệ thống cho ô nhập
 * (Field/FieldText thay vì ButtonFace), liên kết đang bấm ActiveText,
 * trạng thái aria-expanded/aria-disabled, prefers-contrast viền điều
 * khiển dày hơn, focus không bị khung cuộn ngang cắt, print giữ cặp
 * thuật ngữ/định nghĩa (dl/dt/dd đang dùng trong src) không tách trang.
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

describe('mrqc vòng 4 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('màn thấp: menu thả xuống tự cuộn trong khung nhìn, textarea không chiếm hết màn', () => {
    const block = mediaBlock('@media (max-height: 500px)');
    expect(block).not.toBe('');
    /* Menu con của Shell là nav > ul > li > ul định vị tuyệt đối:
       màn ngang thấp (điện thoại xoay ngang) danh mục dài tràn đáy. */
    expect(block).toMatch(
      /nav li > ul\s*\{[^}]*max-height:\s*calc\(100dvh - 9rem\)[^}]*overflow-y:\s*auto/,
    );
    expect(block).toMatch(/overscroll-behavior:\s*contain/);
    expect(block).toMatch(/textarea\s*\{[^}]*max-height:\s*40dvh/);
  });

  it('focus trong khung cuộn ngang vẽ vào trong, không bị mép khung cắt', () => {
    expect(code).toMatch(
      /\.overflow-x-auto :focus-visible\s*\{[^}]*outline-offset:\s*-3px/,
    );
    /* Viền focus thường vẫn 3px xanh mẫu 3 tách 2px như vòng 1. */
    expect(code).toMatch(
      /:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\)[^}]*outline-offset:\s*2px/,
    );
  });

  it('forced-colors: ô nhập theo Field/FieldText, nút và select theo ButtonFace/ButtonText', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(
      /input:not\(\[type='checkbox'\]\):not\(\[type='radio'\]\)[^{]*\{[^}]*background:\s*Field[^}]*color:\s*FieldText/,
    );
    expect(block).toMatch(/textarea[^{]*\{[^}]*background:\s*Field/);
    expect(block).toMatch(/button[^{]*\{[^}]*background:\s*ButtonFace[^}]*color:\s*ButtonText/);
    expect(block).toMatch(/select[^{]*\{[^}]*background:\s*ButtonFace/);
  });

  it('forced-colors: liên kết đang bấm ActiveText, menu đang mở và phần tử aria-disabled phân biệt được', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(/a:active\s*\{[^}]*color:\s*ActiveText/);
    /* aria-expanded đang dùng ở nút menu Shell và cây BllxTree. */
    expect(block).toMatch(
      /\[aria-expanded='true'\]\s*\{[^}]*border-bottom:\s*3px solid Highlight/,
    );
    expect(block).toMatch(/\[aria-disabled='true'\][^{]*\{[^}]*color:\s*GrayText/);
    /* Trạng thái chọn và focus vòng 1–3 giữ nguyên. */
    expect(block).toContain('background: Highlight');
    expect(block).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/);
  });

  it('prefers-contrast more: viền ô nhập dày 2px, summary có gạch chân như liên kết', () => {
    const block = mediaBlock('@media (prefers-contrast: more)');
    expect(block).toMatch(
      /input,\s*\n?\s*select,\s*\n?\s*textarea\s*\{[^}]*border-width:\s*2px/,
    );
    expect(block).toMatch(/summary[^{]*\{[^}]*text-decoration:\s*underline/);
  });

  it('print: thuật ngữ dt không tách khỏi định nghĩa dd khi sang trang', () => {
    const block = code.slice(code.indexOf('@media print'));
    expect(block).toMatch(/\bdt\b[^{]*\{[^}]*break-after:\s*avoid/);
    expect(block).toMatch(/\bdd\b[^{]*\{[^}]*break-inside:\s*avoid/);
  });

  it('iOS zoom và reduced-motion vòng 1–3 giữ nguyên, không cuộn mượt ở đâu', () => {
    expect(mediaBlock('@media (max-width: 767px)')).toContain('font-size: 16px');
    expect(mediaBlock('@media (hover: none) and (pointer: coarse)')).toContain(
      'font-size: 16px',
    );
    const motion = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(motion).toContain('animation-duration: 0.01ms !important');
    expect(motion).toContain('transition-duration: 0.01ms !important');
    expect(code).not.toContain('scroll-behavior: smooth');
  });

  it('ngoặc, chú thích cân bằng và không ký tự CJK', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
  });
});
