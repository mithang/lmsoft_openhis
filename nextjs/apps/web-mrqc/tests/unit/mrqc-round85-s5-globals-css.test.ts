import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 85 S5 web-mrqc — liên kết bỏ qua điều hướng của Shell
 * còn thiếu dấu hiệu rê chuột ở chế độ thường:
 * - Skip-link tới #mrqc-main-content là liên kết duy nhất
 *   trong Shell không mang utility hover: nào (liên kết thông
 *   tin cá nhân và ba nhánh menu chưa chọn đều mang hover:,
 *   ba nhánh menu đang chọn đã có nền/gạch chân hover vòng
 *   83, liên kết gạch chân phụ duy nhất ngoài Shell đã dày
 *   gạch chân vòng 82). Liên kết chỉ hiện khi nhận focus bàn
 *   phím (sr-only, focus:not-sr-only) nên cảnh thật là người
 *   dùng tab tới, hộp trắng chữ xanh hiện ở góc trên trái,
 *   rồi chuyển sang chuột rê vào hộp: không đổi gì cả, khác
 *   mọi liên kết/nút còn lại của portal.
 * - Gạch chân dày 2px lệch 3px như nút chính vòng 79/nút đang
 *   chọn vòng 84 làm dấu hiệu, màu gạch chân theo chữ xanh
 *   mẫu 3 sẵn có của liên kết nên không thêm màu mới; loại
 *   trừ liên kết khóa aria-disabled như họ vòng 71/76–84.
 * - Máy chỉ chạm gỡ gạch chân dính sau chạm trong khối
 *   hover-none, viền :active vòng 55 vẫn là dấu hiệu lúc
 *   ngón tay đang giữ. Forced-colors viền hover Highlight
 *   vòng 10 và viền focus Highlight của chính skip-link
 *   vòng 41 giữ dấu hiệu, gạch chân theo currentColor áp
 *   cùng lúc; prefers-contrast gạch chân thường trực chỉ
 *   phủ liên kết trong main và summary nên liên kết ngoài
 *   main này vẫn cần gạch chân hover, áp cùng lúc. Bản in
 *   đã ẩn hẳn skip-link theo href vòng 32 nên gạch chân
 *   hover không lên giấy, không cần bản in riêng.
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

const SELECTOR = "a[href='#mrqc-main-content']:not([aria-disabled='true']):hover";
const RULE =
  `${SELECTOR} {\n` +
  '  text-decoration-line: underline;\n' +
  '  text-decoration-thickness: 2px;\n' +
  '  text-underline-offset: 3px;\n}';
const HOVER_NONE_RULE = `  ${SELECTOR} {\n    text-decoration-line: none;\n  }`;

describe('mrqc vòng 85 S5 — liên kết bỏ qua điều hướng có dấu hiệu rê chuột', () => {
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

  it('tiền đề thật: skip-link duy nhất trong Shell không hover, chỉ hiện khi focus', () => {
    const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
    /* Đúng một skip-link, ẩn sr-only và chỉ hiện hộp trắng
       chữ xanh khi nhận focus, không utility hover: hay
       underline nào trong chuỗi class của nó. */
    expect(shell.split('href="#mrqc-main-content"').length - 1).toBe(1);
    expect(
      shell.split(
        'className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#003087] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087]"',
      ).length - 1,
    ).toBe(1);
    /* Bảy utility hover: còn lại của Shell đều thuộc liên
       kết thông tin cá nhân và ba nhánh menu chưa chọn
       (mỗi nhánh menu một cặp nền/chữ); nhánh đang chọn đã
       có dấu hover vòng 83 trong CSS. */
    expect(shell.split('hover:').length - 1).toBe(7);
    expect(shell).toContain('underline hover:text-slate-200');
    expect(shell.split('hover:bg-slate-100 hover:text-[#003087]').length - 1).toBe(3);
    expect(code).toContain("nav > ul > li > a[aria-current='page']:hover");
    expect(code).toContain("nav li > ul a[aria-current='page']:hover");
    /* Đích main tabindex -1 thật, viền focus trắng của chính
       skip-link đã có vòng 41 nên vòng này chỉ thêm hover. */
    expect(shell).toContain('<main id="mrqc-main-content" tabIndex={-1}');
    expect(code).toContain("a[href='#mrqc-main-content']:focus:focus {");
  });

  it('gạch chân hover cho skip-link, quy tắc duy nhất ngoài khối media', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau gạch chân nút đang chọn vòng 84, trước viền
       hover ô soạn thảo vòng 71. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("button.rounded-full[aria-pressed='true']:not(:disabled)"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ bề dày/lệch gạch chân, phần khai báo không mang mã
       màu hay nền nào. */
    expect(RULE.split('{')[1]).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(RULE).not.toContain('background');
    expect(RULE).not.toContain('color:');
  });

  it('máy chỉ chạm gỡ gạch chân dính, bản in ẩn hẳn, forced/contrast giữ dấu sẵn có', () => {
    /* Khối hover-none gỡ gạch chân sau chạm, đứng sau gạch
       chân nút đang chọn vòng 84 và trước viền hover ô soạn
       thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf("button.rounded-full[aria-pressed='true']:not(:disabled)"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    /* Bản in đã ẩn hẳn skip-link theo href vòng 32 nên không
       nhắc lại selector hover trong khối in. */
    expect(print).toContain("  a[href='#mrqc-main-content'] {\n    display: none !important;\n  }");
    expect(print).not.toContain(SELECTOR);
    /* Forced-colors viền hover Highlight cho thẻ a vòng 10
       và viền focus Highlight của chính skip-link vòng 41
       đã có, gạch chân theo currentColor áp cùng lúc nên
       không nhắc lại selector trong khối đó. */
    expect(forced).toContain('  a:hover,');
    expect(forced).toContain("  a[href='#mrqc-main-content']:focus:focus {");
    expect(forced).not.toContain(SELECTOR);
    /* Prefers-contrast gạch chân thường trực chỉ phủ liên
       kết trong main và summary, skip-link ngoài main không
       được phủ nên gạch chân hover này là dấu hiệu ở chế độ
       đó, không nhắc lại selector trong khối. */
    expect(contrast).toContain('  main a,\n  summary {');
    expect(contrast).not.toContain(SELECTOR);
  });
});
