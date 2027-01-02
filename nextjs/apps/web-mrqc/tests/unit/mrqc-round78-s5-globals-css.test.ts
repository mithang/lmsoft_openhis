import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 78 S5 web-mrqc — nút/liên kết phụ viền slate-300 còn
 * thiếu nền hover:
 * - 8 chuỗi class thật trong src là nút/liên kết phụ có khung
 *   border border-slate-300 cao 44px nhưng không mang utility
 *   hover: nào (nút Thử lại của BllxTree/HangMucTypes/
 *   ToanVanHoSo/DonXinClient, nút mở/thu gọn +/− của BllxTree,
 *   nút Sửa/Hủy sửa của HangMucClient và mẫu liên kết hành
 *   động theo hồ sơ của PatientSearch render 6 liên kết) nên
 *   rê chuột thật vào không đổi gì cả ở chế độ thường, khác
 *   13 chuỗi cùng họ đã có hover:bg-slate-100/50, nút viền đỏ
 *   vòng 77, nút lọc viên vòng 75 và summary vòng 68. Ô nhập/
 *   select cùng class viền không bị đụng vì selector neo theo
 *   button/a, nút đã có utility hover bị loại trừ tường minh
 *   để không nhân đôi quy tắc nhuộm sẵn có.
 * - Nền hover theo đúng token header-grey mà hover:bg-slate-100
 *   của nút phụ đã nhuộm về, không thêm màu mới; loại trừ nút
 *   khóa disabled/aria-disabled (đang thử lại) như họ vòng 71/77
 *   để nút khóa không sáng như nút dùng được. Máy chỉ chạm trả
 *   nền về gốc trong khối hover-none: trong suốt cho họ không
 *   class nền, trắng token cho 3 nút Thử lại bg-white, viền
 *   :active vòng 55 vẫn là dấu hiệu lúc ngón tay đang giữ.
 *   Forced-colors hệ thống tự ép nền về màu hệ thống và viền
 *   hover Highlight vòng 10 giữ dấu hiệu rê chuột,
 *   prefers-contrast viền nút/liên kết có khung đã 2px vòng 73
 *   còn nền hover token áp cùng lúc, bản in ẩn mọi nút và nền
 *   hover trong main đã trung hòa vòng 63.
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

const BUTTON_SELECTOR =
  "button.border-slate-300:not(.hover\\:bg-slate-100):not(.hover\\:bg-slate-50):not(:disabled):not([aria-disabled='true']):hover";
const LINK_SELECTOR =
  "a.border-slate-300:not(.hover\\:bg-slate-100):not([aria-disabled='true']):hover";
const RULE = `${BUTTON_SELECTOR},\n${LINK_SELECTOR} {\n  background-color: var(--his-mau3-header-grey);\n}`;
const HOVER_NONE_RULE = `  ${BUTTON_SELECTOR},\n  ${LINK_SELECTOR} {\n    background-color: transparent;\n  }`;
const HOVER_NONE_WHITE_RULE =
  "  button.border-slate-300.bg-white:not(.hover\\:bg-slate-100):not(.hover\\:bg-slate-50):not(:disabled):not([aria-disabled='true']):hover {\n    background-color: var(--his-mau3-surface);\n  }";

describe('mrqc vòng 78 S5 — nút/liên kết phụ viền slate-300 có nền hover', () => {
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

  it('tiền đề thật: 8 chuỗi nút/liên kết viền slate-300 không hover, 13 chuỗi cùng họ đã có hover', () => {
    const srcRoot = resolve(__dirname, '../../src');
    const lines: string[] = [];
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const name = String(entry);
      if (!name.endsWith('.tsx')) continue;
      for (const line of readFileSync(join(srcRoot, name), 'utf8').split('\n')) {
        if (
          line.includes('border border-slate-300') &&
          line.includes('min-h-[44px]') &&
          (line.includes('text-sm') || line.includes('font-semibold') || line.includes('font-bold'))
        ) {
          lines.push(line);
        }
      }
    }
    const family = lines.filter((l) => !l.includes('hover:'));
    const hovered = lines.filter((l) => l.includes('hover:'));
    expect(family).toHaveLength(8);
    expect(hovered).toHaveLength(13);
    /* Đúng 3 nút Thử lại gốc bg-white, 5 chuỗi còn lại không class nền. */
    expect(family.filter((l) => l.includes('bg-white'))).toHaveLength(3);
    expect(family.filter((l) => !l.includes('bg-'))).toHaveLength(5);
    /* Nút phụ dùng chung đã có utility hover nên phải bị loại trừ,
       không nhân đôi quy tắc nhuộm hover:bg-slate-100 sẵn có. */
    const appButton = readFileSync(
      resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
      'utf8',
    );
    expect(appButton).toContain(
      "secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100",
    );
    expect(BUTTON_SELECTOR).toContain(':not(.hover\\:bg-slate-100)');
    expect(BUTTON_SELECTOR).toContain(':not(.hover\\:bg-slate-50)');
  });

  it('nền hover header-grey cho nút/liên kết chưa khóa ở chế độ thường, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau nền hover nút viền đỏ vòng 77, trước viền hover
       ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("button.border-red-300:not(:disabled):not([aria-disabled='true']):hover {"),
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
    /* Khối hover-none trả nền về gốc sau chạm, đứng sau nền
       hover nút viền đỏ vòng 77 trong cùng khối và trước viền
       hover ô soạn thảo vòng 71; bản bg-white đứng sau bản
       trong suốt. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(hoverNone).toContain(HOVER_NONE_WHITE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(code.split(HOVER_NONE_WHITE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf('button.border-red-300.bg-white'),
    );
    expect(hoverNone.indexOf(HOVER_NONE_WHITE_RULE)).toBeGreaterThan(
      hoverNone.indexOf(HOVER_NONE_RULE),
    );
    expect(hoverNone.indexOf(HOVER_NONE_WHITE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors hệ thống ép nền nút/liên kết, viền hover
       Highlight vòng 10 giữ dấu hiệu nên không nhắc lại họ này. */
    expect(forced).not.toContain('button.border-slate-300');
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    /* Prefers-contrast viền nút/liên kết có khung đã 2px vòng 73,
       nền hover token áp cùng lúc. */
    expect(contrast).not.toContain('button.border-slate-300');
    expect(contrast).toContain('  button.border,\n  a.border {\n    border-width: 2px;\n  }');
    /* Bản in ẩn mọi nút và nền hover trong main đã trung hòa
       vòng 63 nên không cần tắt nền riêng. */
    expect(print).toContain('  button,\n');
    expect(print).toContain('  main a:hover,\n  main button:hover,\n  main tr:hover {');
    expect(print).not.toContain('button.border-slate-300');
  });
});
