import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 76 S5 web-mrqc — nút dữ liệu gạch chân dày gạch chân
 * khi rê chuột như liên kết trong nội dung:
 * - Bốn nút gạch chân duy nhất trong src (tên loại, tên mẫu,
 *   mẫu chưa ghép của BllxTree và mã cấu hình của
 *   SysConfigClient) không mang utility hover: nào trên chính
 *   nút (BllxTree không có hover: nào, SysConfigClient chỉ có
 *   hover nền của hàng bảng chứa nút) nên rê chuột thật vào
 *   tên/mã không đổi gì cả ở chế độ thường, khác liên kết
 *   gạch chân trong main đã đổi chữ khi hover và khác
 *   summary vòng 68/nút lọc viên vòng 75/ô soạn thảo vòng 71
 *   đã bổ sung hover. Nút đang chọn chỉ đậm chữ vòng 27.
 * - Dày gạch chân lên 2px khi hover, đúng bề dày gạch chân
 *   liên kết trong main ở prefers-contrast, không đổi màu
 *   chữ/gạch chân sẵn có của từng nút (xám, hổ phách cảnh
 *   báo, xanh mẫu 3) nên không thêm màu mới. Loại trừ nút
 *   khóa disabled/aria-disabled như họ ô soạn thảo vòng 71.
 *   Máy chỉ chạm trả bề dày về auto trong khối hover-none
 *   để gạch chân không dính dày sau chạm, viền :active vòng
 *   55 vẫn là dấu hiệu lúc ngón tay đang giữ. Forced-colors
 *   viền hover Highlight vòng 10 giữ dấu hiệu rê chuột,
 *   prefers-contrast gạch chân nút đã về currentColor vòng
 *   21 và bề dày hover này áp cùng lúc, bản in nút gạch chân
 *   hiện như chữ thường không gạch chân vòng 25 nên bề dày
 *   không vẽ gì trên giấy.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const bllxTree = readFileSync(
  resolve(__dirname, '../../src/components/BllxTree.tsx'),
  'utf8',
);
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);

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
  "button.underline:not(:disabled):not([aria-disabled='true']):hover";
const RULE = `${SELECTOR} {\n  text-decoration-thickness: 2px;\n}`;
const HOVER_NONE_RULE = `  ${SELECTOR} {\n    text-decoration-thickness: auto;\n  }`;

describe('mrqc vòng 76 S5 — nút dữ liệu gạch chân dày gạch chân khi hover', () => {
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

  it('tiền đề thật: bốn nút gạch chân không hover trên chính nút, trạng thái chọn theo aria-pressed', () => {
    /* Ba nút BllxTree gạch chân kèm màu gạch chân riêng, cả
       tệp không utility hover: nào. */
    expect(bllxTree.match(/underline decoration-/g)).toHaveLength(3);
    expect(bllxTree).not.toContain('hover:');
    /* Nút mã cấu hình gạch chân xanh mẫu 3, hover duy nhất
       của tệp là nền hàng bảng chứa nút chứ không trên nút. */
    expect(sysConfig.match(/underline underline-offset-2/g)).toHaveLength(1);
    expect(sysConfig.match(/hover:/g)).toHaveLength(1);
    expect(sysConfig).toContain('cursor-pointer border-t border-slate-100 hover:bg-slate-100');
    /* Cả bốn nút đều báo trạng thái chọn bằng aria-pressed và
       nút đang chọn đã đậm chữ ở chế độ thường vòng 27. */
    expect(bllxTree.match(/aria-pressed=/g)).toHaveLength(3);
    expect(sysConfig.match(/aria-pressed=/g)).toHaveLength(1);
    expect(code).toContain(
      "button.underline[aria-pressed='true'],\nmain td button[aria-pressed='true'] {\n  font-weight: 700;\n}",
    );
  });

  it('dày gạch chân 2px khi hover nút chưa khóa ở chế độ thường, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau nền hover nút lọc viên vòng 75, trước viền
       hover ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("button.rounded-full[aria-pressed='false']:hover {"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ đổi bề dày, không khai màu nào ngoài màu sẵn có. */
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b|color:/);
    /* Cùng bề dày gạch chân liên kết trong main ở
       prefers-contrast, không phải một mức mới. */
    expect(contrast).toContain(
      '  main a,\n  summary {\n    text-decoration: underline;\n    text-decoration-thickness: 2px;',
    );
  });

  it('máy chỉ chạm không dính gạch chân dày, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả bề dày về auto sau chạm, đứng sau
       nền hover nút lọc viên vòng 75 trong cùng khối và
       trước viền hover ô soạn thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf("button.rounded-full[aria-pressed='false']:hover {"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors viền hover Highlight vòng 10 giữ dấu
       hiệu rê chuột nên không nhắc lại nút gạch chân. */
    expect(forced).not.toContain('button.underline');
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    /* Prefers-contrast gạch chân nút đã về currentColor vòng
       21, bề dày hover ở chế độ thường áp cùng lúc. */
    expect(contrast).not.toContain('button.underline');
    expect(contrast).toContain(
      "  button[class*='decoration-'] {\n    text-decoration-color: currentColor;\n  }",
    );
    /* Bản in nút gạch chân hiện như chữ thường không gạch
       chân vòng 25 nên không cần tắt bề dày riêng. */
    expect(print).toContain('  main button.underline {');
    expect(print).toContain('    text-decoration: none;');
    expect(print).not.toContain('text-decoration-thickness');
  });
});
