import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 83 S5 web-mrqc — mục menu Shell đang chọn còn thiếu
 * dấu hiệu rê chuột ở chế độ thường:
 * - Ba nhánh đang chọn của Shell (mục đơn aria-current='page',
 *   nút nhóm chứa trang hiện tại mang aria-expanded + class
 *   viền xanh, mục thả xuống aria-current='page' nền
 *   bg-slate-100) đều không mang utility hover: nào, trong
 *   khi cả ba nhánh chưa chọn anh em đều mang
 *   hover:bg-slate-100 nên rê chuột thật vào mục đang chọn
 *   không đổi gì cả. Nút nhóm bị vòng 81 loại trừ tường minh
 *   theo aria-expanded, mục đơn là thẻ a nên selector button
 *   vòng 81 cũng không khớp.
 * - Cấp trên nền trong suốt: nền hover xám token header-grey
 *   như hover:bg-slate-100 đã nhuộm của mục chưa chọn, giữ
 *   nguyên viền dưới xanh + chữ đậm/xanh là dấu đang chọn.
 *   Mục thả xuống nền đã là bg-slate-100 nhuộm đúng token
 *   header-grey nên nền hover cùng sắc không thấy đổi; gạch
 *   chân 2px lệch 3px như nút chính vòng 79 làm dấu hiệu.
 * - Máy chỉ chạm trả nền cấp trên về trong suốt và gỡ gạch
 *   chân mục thả xuống trong khối hover-none, viền :active
 *   vòng 55 vẫn là dấu hiệu lúc ngón tay đang giữ.
 *   Forced-colors: nền hover cấp trên phải giữ cặp Highlight
 *   của aria-current vòng 2/3 (selector hover độ ưu tiên cao
 *   hơn quy tắc Highlight, nền token bị hệ thống ép về màu
 *   nút), mục thả xuống không khai nền nên Highlight giữ
 *   nguyên, viền hover Highlight vòng 10/49 giữ dấu hiệu.
 *   Prefers-contrast mục thả xuống đã gạch chân thường trực
 *   vòng 27, nền hover cấp trên áp cùng lúc. Bản in ẩn nav.
 *   Không neo aria-haspopup, không màu mới/gradient.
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

const TOP_SELECTORS =
  "nav > ul > li > a[aria-current='page']:hover,\n" +
  "nav > ul > li > button[aria-expanded][class*='border-[#003087]']:hover";
const TOP_RULE = `${TOP_SELECTORS} {\n` + '  background-color: var(--his-mau3-header-grey);\n}';
const DROP_SELECTOR = "nav li > ul a[aria-current='page']:hover";
const DROP_RULE =
  `${DROP_SELECTOR} {\n` +
  '  text-decoration-line: underline;\n' +
  '  text-decoration-thickness: 2px;\n' +
  '  text-underline-offset: 3px;\n}';
const HOVER_NONE_TOP =
  `  ${TOP_SELECTORS.replace(/\n/g, '\n  ')} {\n` + '    background-color: transparent;\n  }';
const HOVER_NONE_DROP =
  `  ${DROP_SELECTOR} {\n` + '    text-decoration-line: none;\n  }';
const FORCED_TOP =
  "  nav > ul > li > a[aria-current='page']:hover {\n" +
  '    background: Highlight;\n' +
  '    color: HighlightText;\n  }';

describe('mrqc vòng 83 S5 — mục menu Shell đang chọn có dấu hiệu rê chuột', () => {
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

  it('tiền đề thật: ba nhánh đang chọn của Shell không hover, nhánh chưa chọn đều có', () => {
    const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
    /* Mục đơn + nút nhóm đang chọn: cùng chuỗi viền/chữ xanh
       đậm, không utility hover:; hai nhánh chưa chọn anh em
       đều mang hover:bg-slate-100. */
    expect(shell.split("'border-[#003087] font-bold text-[#003087]'").length - 1).toBe(2);
    expect(
      shell.split("'border-transparent text-slate-800 hover:bg-slate-100 hover:text-[#003087]'")
        .length - 1,
    ).toBe(2);
    /* Mục thả xuống đang chọn nền bg-slate-100 không hover,
       mục chưa chọn mang hover:bg-slate-100. */
    expect(shell.split("'bg-slate-100 font-bold text-[#003087]'").length - 1).toBe(1);
    expect(shell.split("'text-slate-800 hover:bg-slate-100 hover:text-[#003087]'").length - 1).toBe(1);
    /* Neo ngữ nghĩa: aria-current ở mục đơn + mục thả xuống,
       aria-expanded ở nút nhóm (không aria-haspopup). */
    expect(shell.split("aria-current={active ? 'page' : undefined}").length - 1).toBe(2);
    expect(shell).toContain('aria-expanded={open}');
    expect(shell).not.toContain('aria-haspopup');
    /* Nền bg-slate-100 của mục thả xuống đã nhuộm đúng token
       header-grey nên nền hover cùng token không thấy đổi. */
    expect(code).toContain(
      '.bg-slate-100,\n.hover\\:bg-slate-100:hover {\n  background-color: var(--his-mau3-header-grey);',
    );
    /* Vòng 81 loại trừ nút nhóm theo aria-expanded nên chưa
       phủ họ này. */
    expect(code).toContain(":not([aria-expanded])");
  });

  it('nền hover xám cấp trên và gạch chân mục thả xuống, mỗi quy tắc duy nhất', () => {
    expect(code.split(TOP_RULE).length - 1).toBe(1);
    expect(code.split(DROP_RULE).length - 1).toBe(1);
    /* Đứng sau gạch chân liên kết vòng 82, trước viền hover
       ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(TOP_RULE)).toBeGreaterThan(code.indexOf("a.underline:not([class*='hover:text-']"));
    expect(code.indexOf(DROP_RULE)).toBeGreaterThan(code.indexOf(TOP_RULE));
    expect(code.indexOf(DROP_RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ token xám mẫu 3 sẵn có và bề dày gạch chân, phần
       khai báo không mang mã màu nào (mã xanh trong selector
       là đoạn tên class sẵn có của nút nhóm). */
    expect(TOP_RULE.split('{')[1]).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(DROP_RULE.split('{')[1]).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(DROP_RULE).not.toContain('background');
  });

  it('máy chỉ chạm trả gốc, forced-colors giữ Highlight, contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả nền cấp trên về trong suốt và gỡ
       gạch chân mục thả xuống sau chạm, đứng sau gạch chân
       liên kết vòng 82 và trước viền hover ô soạn thảo. */
    expect(hoverNone).toContain(HOVER_NONE_TOP);
    expect(hoverNone).toContain(HOVER_NONE_DROP);
    expect(code.split(HOVER_NONE_TOP).length - 1).toBe(1);
    expect(code.split(HOVER_NONE_DROP).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_TOP)).toBeGreaterThan(
      hoverNone.indexOf("a.underline:not([class*='hover:text-']"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_DROP)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors: mục cấp trên giữ cặp Highlight khi hover
       như aria-current vòng 2/3, viền hover Highlight vòng
       10/49 giữ dấu hiệu; mục thả xuống không khai nền ở chế
       độ thường nên không nhắc lại selector của nó. */
    expect(forced).toContain(FORCED_TOP);
    expect(code.split(FORCED_TOP).length - 1).toBe(1);
    expect(forced).toContain("[aria-current]:not([aria-current='false']):hover:not(:focus-visible)");
    expect(forced).not.toContain(DROP_SELECTOR);
    /* Prefers-contrast mục thả xuống đã gạch chân thường trực
       vòng 27, nền hover cấp trên áp cùng lúc nên không nhắc
       lại hai selector trong khối đó. */
    expect(contrast).toContain("  nav li > ul a[aria-current='page'] {");
    expect(contrast).not.toContain(TOP_SELECTORS);
    expect(contrast).not.toContain(DROP_SELECTOR);
    /* Bản in ẩn nav nên hai quy tắc hover không mang gì lên
       giấy. */
    expect(print).toContain('  nav,\n  button,');
    expect(print).not.toContain(TOP_SELECTORS);
    expect(print).not.toContain(DROP_SELECTOR);
  });
});
