import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 77 S5 web-mrqc — nút thử lại/xóa viền đỏ có nền hover
 * như nút phụ:
 * - 16 nút thật trong src mang cặp border border-red-300
 *   (nút Thử lại của các hộp lỗi và nút Xóa hạng mục của
 *   HangMucClient) không nút nào mang utility hover: nên rê
 *   chuột thật vào không đổi gì cả ở chế độ thường, khác nút
 *   phụ AppButton secondary và nút phân trang đã có
 *   hover:bg-slate-100, summary vòng 68, nút lọc viên vòng
 *   75, nút gạch chân vòng 76 và ô soạn thảo vòng 71 đã bổ
 *   sung hover. Ba phần tử border-red-300 còn lại là hộp
 *   lỗi bg-red-50 không phải nút nên selector neo theo
 *   button không đụng.
 * - Nền hover theo đúng token header-grey mà hover:bg-slate-100
 *   của nút phụ đã nhuộm về, không thêm màu mới; loại trừ nút
 *   khóa disabled/aria-disabled (đang thử lại/đang xóa) như họ
 *   ô soạn thảo vòng 71 để nút khóa không sáng như nút dùng
 *   được. Máy chỉ chạm trả nền về gốc trong khối hover-none:
 *   trong suốt cho 15 nút không class nền, trắng token cho
 *   nút Thử lại bg-white duy nhất của UserSelectorClient, viền
 *   :active vòng 55 vẫn là dấu hiệu lúc ngón tay đang giữ.
 *   Forced-colors hệ thống tự ép nền nút về ButtonFace và viền
 *   hover Highlight vòng 10 giữ dấu hiệu rê chuột,
 *   prefers-contrast viền nút đã 2px vòng 73 và về currentColor
 *   vòng 21, nền hover token áp cùng lúc, bản in ẩn mọi nút và
 *   nền hover trong main đã trung hòa vòng 63.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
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

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const hoverNone = mediaBlock('@media (hover: none) {');

const SELECTOR =
  "button.border-red-300:not(:disabled):not([aria-disabled='true']):hover";
const RULE = `${SELECTOR} {\n  background-color: var(--his-mau3-header-grey);\n}`;
const HOVER_NONE_RULE = `  ${SELECTOR} {\n    background-color: transparent;\n  }`;
const HOVER_NONE_WHITE_RULE =
  "  button.border-red-300.bg-white:not(:disabled):not([aria-disabled='true']):hover {\n    background-color: var(--his-mau3-surface);\n  }";

describe('mrqc vòng 77 S5 — nút thử lại/xóa viền đỏ có nền hover', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    /* Không neo theo thuộc tính popup đã bị gỡ khỏi nút nhóm menu. */
    expect(code).not.toContain('aria-haspopup');
  });

  it('tiền đề thật: 16 nút border-red-300 không hover, 3 hộp lỗi cùng class, 1 nút bg-white', () => {
    const srcRoot = resolve(__dirname, '../../src');
    const lines: string[] = [];
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const name = String(entry);
      if (!name.endsWith('.tsx')) continue;
      for (const line of readFileSync(join(srcRoot, name), 'utf8').split('\n')) {
        if (line.includes('border-red-300')) lines.push(line);
      }
    }
    /* Mọi dòng mang class đều là một trong hai họ dưới đây. */
    expect(lines).toHaveLength(19);
    const boxes = lines.filter((l) => l.includes('bg-red-50'));
    expect(boxes).toHaveLength(3);
    const buttons = lines.filter((l) => l.includes('min-h-[44px]'));
    expect(buttons).toHaveLength(16);
    /* Không nút nào có utility hover: trên chính nút. */
    for (const line of buttons) expect(line).not.toContain('hover:');
    /* Đúng một nút gốc bg-white, 15 nút còn lại không class nền. */
    expect(buttons.filter((l) => l.includes('bg-white'))).toHaveLength(1);
    expect(buttons.filter((l) => !l.includes('bg-'))).toHaveLength(15);
    /* Viền nút đã về currentColor ở chế độ thường vòng 24. */
    expect(code).toContain(
      'button.border-red-300 {\n  border-color: currentColor;\n}',
    );
  });

  it('nền hover header-grey cho nút chưa khóa ở chế độ thường, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau gạch chân hover nút dữ liệu vòng 76, trước viền
       hover ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf(
        "button.underline:not(:disabled):not([aria-disabled='true']):hover {",
      ),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ đổi nền theo token sẵn có, không khai màu mới. */
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    /* Cùng token nền hover nút phụ hover:bg-slate-100 đã nhuộm. */
    expect(code).toContain(
      '.hover\\:bg-slate-100:hover {\n  background-color: var(--his-mau3-header-grey);\n}',
    );
  });

  it('máy chỉ chạm không dính nền hover, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả nền về gốc sau chạm, đứng sau gạch
       chân nút dữ liệu vòng 76 trong cùng khối và trước viền
       hover ô soạn thảo vòng 71; bản bg-white đứng sau bản
       trong suốt. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(hoverNone).toContain(HOVER_NONE_WHITE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(code.split(HOVER_NONE_WHITE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf(
        "button.underline:not(:disabled):not([aria-disabled='true']):hover {",
      ),
    );
    expect(hoverNone.indexOf(HOVER_NONE_WHITE_RULE)).toBeGreaterThan(
      hoverNone.indexOf(HOVER_NONE_RULE),
    );
    expect(hoverNone.indexOf(HOVER_NONE_WHITE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors hệ thống ép nền nút, viền hover Highlight
       vòng 10 giữ dấu hiệu nên không nhắc lại selector này. */
    expect(forced).not.toContain('button.border-red-300');
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    /* Prefers-contrast viền nút đã 2px vòng 73 và về
       currentColor vòng 21, nền hover token áp cùng lúc. */
    expect(contrast).not.toContain('button.border-red-300');
    expect(contrast).toContain('  button.border,\n  a.border {\n    border-width: 2px;\n  }');
    /* Bản in ẩn mọi nút và nền hover trong main đã trung hòa
       vòng 63 nên không cần tắt nền riêng. */
    expect(print).toContain('  button,\n');
    expect(print).toContain('  main a:hover,\n  main button:hover,\n  main tr:hover {');
    expect(print).not.toContain('button.border-red-300');
  });
});
