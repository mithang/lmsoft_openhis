import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 75 S5 web-mrqc — nút lọc viên chưa chọn có nền hover
 * xám mẫu 3 như tab chưa chọn:
 * - Hai họ nút lọc trạng thái dạng viên (DonXinClient lọc
 *   trạng thái phê duyệt, TinNhanClient lọc trạng thái tin)
 *   là nút rounded-full duy nhất trong src; nhánh chưa chọn
 *   nền trắng viền xám không mang utility hover: nào (cả hai
 *   tệp component không có hover: nào) nên rê chuột thật vào
 *   không đổi gì cả ở chế độ thường, khác tab chưa chọn của
 *   NoticeTabs cùng vai trò chọn một trong các trạng thái đã
 *   có hover:bg-slate-100, và khác summary vòng 68/ô soạn
 *   thảo vòng 71 đã bổ sung hover. Nút đang chọn nền xanh
 *   mẫu 3 chữ trắng không cần hover như tab đang chọn.
 * - Nền hover theo đúng token header-grey mà hover:bg-slate-
 *   100 của tab chưa chọn đã nhuộm về, selector ghép class
 *   viên + aria-pressed (0,3,1) chỉ khớp nút lọc chưa chọn,
 *   không đụng badge rounded-full dạng span và không thêm
 *   màu mới. Máy chỉ chạm trung hòa nền dính sau chạm về
 *   trắng gốc trong khối hover-none, viền :active vòng 55
 *   vẫn là dấu hiệu lúc ngón tay đang giữ. Forced-colors hệ
 *   thống tự ép nền nút về ButtonFace và viền hover
 *   Highlight vòng 10 giữ dấu hiệu rê chuột; prefers-
 *   contrast nút chưa chọn đã viền 2px vòng 73, nút đang
 *   chọn giữ nền xanh khi hover vòng 23; bản in ẩn nút chưa
 *   chọn, chỉ nút đang chọn hiện như tiêu đề vòng 24.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const tinNhan = readFileSync(
  resolve(__dirname, '../../src/components/TinNhanClient.tsx'),
  'utf8',
);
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
const hoverNone = mediaBlock('@media (hover: none) {');

const RULE =
  "button.rounded-full[aria-pressed='false']:hover {\n  background-color: var(--his-mau3-header-grey);\n}";
const HOVER_NONE_RULE =
  "  button.rounded-full[aria-pressed='false']:hover {\n    background-color: var(--his-mau3-surface);\n  }";

describe('mrqc vòng 75 S5 — nút lọc viên chưa chọn có nền hover xám mẫu 3', () => {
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

  it('tiền đề thật: hai họ nút lọc viên chưa chọn nền trắng không hover, tab chưa chọn đã có hover xám', () => {
    for (const src of [donXin, tinNhan]) {
      /* Mỗi họ một mẫu nút viên, trạng thái chọn theo aria-pressed. */
      expect(src.match(/rounded-full border px-4/g)).toHaveLength(1);
      expect(src).toContain('aria-pressed={status === s.value}');
      /* Nhánh chưa chọn nền trắng, nhánh đang chọn nền xanh mẫu 3. */
      expect(src.match(/'border-slate-300 bg-white text-slate-700'/g)).toHaveLength(1);
      expect(src.match(/'border-\[#003087\] bg-\[#003087\] text-white'/g)).toHaveLength(1);
      /* Cả tệp không utility hover: nào nên nút viên chưa từng
         đổi nền khi rê chuột. */
      expect(src).not.toContain('hover:');
    }
    /* Tab chưa chọn cùng vai trò đã hover:bg-slate-100 và
       utility đó đã nhuộm về token header-grey trong tệp này. */
    expect(noticeTabs.match(/hover:bg-slate-100/g)).toHaveLength(2);
    expect(code).toContain(
      '.bg-slate-100,\n.hover\\:bg-slate-100:hover {\n  background-color: var(--his-mau3-header-grey);\n}',
    );
  });

  it('nền hover chỉ cho nút viên chưa chọn ở chế độ thường, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau nền hover summary vòng 68, trước viền hover ô
       soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(code.indexOf('summary:hover {'));
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ nhánh chưa chọn, không khai màu hex mới ngoài token. */
    expect(RULE).toContain("[aria-pressed='false']");
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('máy chỉ chạm không dính nền hover, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả nền dính sau chạm về trắng gốc của
       nút chưa chọn, đứng sau nền hover summary vòng 68 trong
       cùng khối và trước viền :active vòng 55. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf('summary:hover {'),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf('button:not(:disabled)'),
    );
    /* Forced-colors ép nền nút về màu hệ thống, viền hover
       Highlight vòng 10 giữ dấu hiệu nên không nhắc lại viên. */
    expect(forced).not.toContain('button.rounded-full');
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    /* Prefers-contrast: nút viên chưa chọn đã viền 2px vòng 73
       qua button.border, nút đang chọn giữ nền xanh khi hover. */
    expect(contrast).not.toContain('rounded-full');
    expect(contrast).toContain('  button.border,\n  a.border {\n    border-width: 2px;\n  }');
    expect(contrast).toContain("  [aria-pressed='true']:hover {");
    /* Bản in ẩn nút chưa chọn, chỉ nút viên đang chọn hiện như
       tiêu đề vòng 24, nền hover nút trong main đã tắt vòng 63. */
    expect(print).toContain("button.rounded-full[aria-pressed='true'] {");
    expect(print).not.toContain("[aria-pressed='false']");
    expect(print).toContain('  main a:hover,\n  main button:hover,\n  main tr:hover {');
  });
});
