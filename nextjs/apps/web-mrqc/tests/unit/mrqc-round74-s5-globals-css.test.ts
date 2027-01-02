import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 74 S5 web-mrqc — tab chưa chọn có vòng ranh giới 2px ở
 * prefers-contrast như nút có khung:
 * - Residual của vòng 73: nút/liên kết mang class border đã
 *   viền 2px ở chế độ này, ô nhập viền 2px từ vòng 17, nhưng
 *   hai tab của NoticeTabs là điều khiển duy nhất trong src
 *   lấy ranh giới bằng ring-1 ring-slate-300 (box-shadow 1px)
 *   thay vì class border nên selector button.border vòng 73
 *   không khớp; tab chưa chọn nền trắng trên nền trang xám
 *   mẫu 3 chỉ còn vòng 1px dù token viền đã đậm mức chữ chính
 *   ở đầu khối. Tab đang chọn nền xanh mẫu 3 chữ trắng không
 *   mang ring nên không bị đụng.
 * - Vòng ring vẽ vào trong 2px theo đúng token viền điều
 *   khiển (ở chế độ này đã nâng lên mức chữ chính), selector
 *   ghép role + aria-selected (0,2,0) thắng utility ring-1
 *   (0,1,0) và không đổi kích thước tab như thêm border thật.
 *   Không thêm màu mới. Forced-colors hệ thống tự loại
 *   box-shadow nên viền 1px currentColor vòng 11 giữ ranh
 *   giới ở chế độ đó kể cả khi bật kèm prefers-contrast, như
 *   vòng 73 đã giữ viền 1px màu hệ thống cho nút ở forced-
 *   colors một mình. Bản in ẩn tab chưa chọn và chỉ hiện nhãn
 *   tab đang chọn vòng 23 nên không cần bản in riêng; máy chỉ
 *   chạm không bị đụng vì quy tắc không theo :hover.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const noticeTabs = readFileSync(
  resolve(__dirname, '../../src/components/NoticeTabs.tsx'),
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

const RULE =
  "  [role='tab'][aria-selected='false'] {\n    box-shadow: inset 0 0 0 2px var(--his-mau3-control-border);\n  }";

describe('mrqc vòng 74 S5 — tab chưa chọn có vòng ranh giới 2px ở prefers-contrast', () => {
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

  it('tiền đề thật: hai tab chưa chọn chỉ có ring-1, nút border đã viền 2px vòng 73', () => {
    /* Cả hai tab đều render nhánh chưa chọn bg-white kèm
       ring-1 ring-slate-300, không mang class border. */
    expect(noticeTabs.match(/role="tab"/g)).toHaveLength(2);
    expect(
      noticeTabs.match(/'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'/g),
    ).toHaveLength(2);
    expect(noticeTabs).not.toContain('border border-slate-300');
    /* Nhánh đang chọn nền xanh mẫu 3 chữ trắng, không ring. */
    expect(noticeTabs.match(/'bg-\[#003087\] text-white'/g)).toHaveLength(2);
    /* Token ring slate-300 đã nhuộm về viền điều khiển và
       token đó đậm mức chữ chính ở đầu khối tương phản. */
    expect(code).toContain('.ring-slate-300 {\n  --tw-ring-color: var(--his-mau3-control-border);\n}');
    expect(contrast).toContain('--his-mau3-control-border: var(--his-mau3-text);');
    /* Nút/liên kết có khung đã viền 2px trong cùng khối. */
    expect(contrast).toContain('  button.border,\n  a.border {\n    border-width: 2px;\n  }');
  });

  it('vòng ring 2px chỉ trong khối prefers-contrast, một quy tắc duy nhất', () => {
    expect(contrast).toContain(RULE);
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng ngay sau quy tắc viền nút/liên kết vòng 73 trong
       cùng khối, trước gạch chân liên kết/summary. */
    expect(contrast.indexOf(RULE)).toBeGreaterThan(contrast.indexOf('  button.border,'));
    expect(contrast.indexOf(RULE)).toBeLessThan(contrast.indexOf('  main a,\n  summary {'));
    /* Chỉ tab chưa chọn, không khai màu hex mới ngoài token. */
    expect(RULE).toContain("[aria-selected='false']");
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('forced-colors và bản in không cần bản riêng', () => {
    /* Forced-colors loại box-shadow nên viền 1px currentColor
       vòng 11 giữ ranh giới tab, quy tắc ring không nhắc lại. */
    expect(forced).not.toContain("[aria-selected='false']");
    expect(forced).toContain("  [role='tab'] {\n    border: 1px solid currentColor;\n  }");
    /* Bản in ẩn nút chưa chọn, chỉ nhãn tab đang chọn hiện
       như tiêu đề vòng 23 nên vòng ring không lên giấy. */
    expect(print).not.toContain("[aria-selected='false']");
    expect(print).toContain("[role='tab'][aria-selected='true']");
  });
});
