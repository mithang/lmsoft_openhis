import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 84 S5 web-mrqc — nút đang chọn còn thiếu dấu hiệu rê
 * chuột ở chế độ thường:
 * - Ba họ nút đang chọn không mang utility hover: nào và bị
 *   các vòng trước loại trừ tường minh nên rê chuột thật vào
 *   không đổi gì cả: nút lọc viên đang chọn nền xanh mẫu 3
 *   chữ trắng của DonXinClient/TinNhanClient (vòng 75 chỉ cho
 *   nhánh chưa chọn nền hover, vòng 79 loại trừ
 *   aria-pressed='true'), tab đang chọn nền xanh chữ trắng
 *   của NoticeTabs (nhánh chưa chọn đã có hover:bg-slate-100,
 *   vòng 79 loại trừ aria-selected='true') và nút Đang chọn
 *   viền xanh chữ xanh nền trong suốt của PatientSearch
 *   (vòng 81 chỉ cho nhánh chưa chọn nền hover, loại trừ
 *   aria-pressed='true'). Nút đang chọn anh em còn lại đã có
 *   dấu hover: nút Xem chi tiết ManageBrowse nền hover của
 *   nút phụ, nút dữ liệu gạch chân BllxTree/SysConfigClient
 *   dày gạch chân vòng 76.
 * - Mẫu 3 chỉ một xanh nên không thêm màu nền đậm hơn; gạch
 *   chân dày 2px lệch 3px như nút chính vòng 79/mục thả
 *   xuống vòng 83 làm dấu hiệu, màu gạch chân theo chữ sẵn
 *   có của từng nút (trắng trên nền xanh, xanh mẫu 3 trên
 *   nền trong suốt) nên không thêm màu mới. Loại trừ nút
 *   khóa disabled/aria-disabled như họ vòng 71/76–83.
 * - Máy chỉ chạm gỡ gạch chân dính sau chạm trong khối
 *   hover-none (chạm lại nút đang chọn không đổi trạng thái
 *   nên gạch chân sẽ dính nguyên), viền :active vòng 55 vẫn
 *   là dấu hiệu lúc ngón tay đang giữ. Forced-colors cặp
 *   Highlight của aria-pressed/aria-selected vòng 3 và viền
 *   hover HighlightText vòng 49 giữ dấu hiệu, gạch chân theo
 *   currentColor áp cùng lúc; prefers-contrast nền chọn xanh
 *   vòng 23 giữ nguyên khi hover, gạch chân này áp cùng lúc.
 *   Bản in hiện nút đang chọn như tiêu đề chữ đậm vòng
 *   23–25 nên gỡ gạch chân hover trong khối in, chuột đang
 *   đậu lúc bấm in không mang gạch chân lên giấy.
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

const SELECTORS =
  "button.rounded-full[aria-pressed='true']:not(:disabled):not([aria-disabled='true']):hover,\n" +
  "[role='tab'][aria-selected='true']:not(:disabled):not([aria-disabled='true']):hover,\n" +
  "button[class*='border-[#003087]'][aria-pressed='true']:not([class*='bg-[#003087]']):not(:disabled):not([aria-disabled='true']):hover";
const RULE =
  `${SELECTORS} {\n` +
  '  text-decoration-line: underline;\n' +
  '  text-decoration-thickness: 2px;\n' +
  '  text-underline-offset: 3px;\n}';
const HOVER_NONE_RULE =
  `  ${SELECTORS.replace(/\n/g, '\n  ')} {\n` + '    text-decoration-line: none;\n  }';
const PRINT_RULE = HOVER_NONE_RULE;

describe('mrqc vòng 84 S5 — nút đang chọn có dấu hiệu rê chuột', () => {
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

  it('tiền đề thật: ba họ nút đang chọn không hover, các vòng trước loại trừ tường minh', () => {
    const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
    const tinNhan = readFileSync(resolve(__dirname, '../../src/components/TinNhanClient.tsx'), 'utf8');
    const noticeTabs = readFileSync(
      resolve(__dirname, '../../src/components/NoticeTabs.tsx'),
      'utf8',
    );
    const patientSearch = readFileSync(
      resolve(__dirname, '../../src/components/PatientSearch.tsx'),
      'utf8',
    );
    /* Nút lọc viên đang chọn: cùng chuỗi nền xanh chữ trắng ở
       hai màn, không utility hover:; nhánh chưa chọn nền
       trắng đã có nền hover vòng 75. */
    for (const src of [donXin, tinNhan]) {
      expect(src.split("'border-[#003087] bg-[#003087] text-white'").length - 1).toBe(1);
      expect(src.split("'border-slate-300 bg-white text-slate-700'").length - 1).toBe(1);
      expect(src).toContain('aria-pressed={status === s.value}');
    }
    expect(code).toContain("button.rounded-full[aria-pressed='false']:hover");
    /* Tab đang chọn nền xanh chữ trắng ở cả hai tab, nhánh
       chưa chọn mang hover:bg-slate-100. */
    expect(noticeTabs.split("'bg-[#003087] text-white'").length - 1).toBe(2);
    expect(
      noticeTabs.split("'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'")
        .length - 1,
    ).toBe(2);
    expect(noticeTabs.split('role="tab"').length - 1).toBe(2);
    /* Nút Chọn hồ sơ duy nhất viền xanh chữ xanh, trạng thái
       đang chọn chỉ đổi chữ và aria-pressed, class không đổi
       và không mang utility hover:. */
    expect(
      patientSearch.split(
        'rounded-md border border-[#003087] px-3 text-sm font-medium text-[#003087]',
      ).length - 1,
    ).toBe(1);
    expect(patientSearch).toContain('aria-pressed={selected === r}');
    expect(patientSearch).not.toContain('hover:');
    /* Vòng 79/81 loại trừ đúng trạng thái đang chọn nên ba họ
       này chưa được phủ. */
    expect(code).toContain(":not([aria-pressed='true'])");
    expect(code).toContain(":not([aria-selected='true'])");
  });

  it('gạch chân hover cho nút đang chọn, quy tắc duy nhất ngoài khối media', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau gạch chân mục menu thả xuống vòng 83, trước
       viền hover ô soạn thảo vòng 71. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("nav li > ul a[aria-current='page']:hover"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ bề dày/lệch gạch chân, phần khai báo không mang mã
       màu hay nền nào (mã xanh trong selector là đoạn tên
       class sẵn có của nút Chọn hồ sơ). */
    expect(RULE.split('{')[1]).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(RULE).not.toContain('background');
    expect(RULE).not.toContain('color:');
  });

  it('máy chỉ chạm gỡ gạch chân dính, bản in gỡ gạch chân, forced/contrast giữ dấu sẵn có', () => {
    /* Khối hover-none gỡ gạch chân sau chạm, đứng sau gạch
       chân mục thả xuống vòng 83 và trước viền hover ô soạn
       thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf("nav li > ul a[aria-current='page']:hover"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Bản in hiện nút đang chọn như tiêu đề chữ đậm nên gỡ
       gạch chân hover cùng selector, đứng sau trung hòa nền
       hover summary vòng 68 trong khối in. */
    expect(print).toContain(PRINT_RULE);
    expect(print).toContain("  [role='tab'][aria-selected='true'] {");
    expect(print).toContain("  button.rounded-full[aria-pressed='true'] {");
    expect(print).toContain("  main td button[aria-pressed='true'] {");
    expect(print.indexOf(PRINT_RULE)).toBeGreaterThan(print.indexOf('  main summary:hover {'));
    /* Cùng một dạng quy tắc gỡ gạch chân chỉ xuất hiện đúng
       hai lần: hover-none và bản in. */
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(2);
    /* Forced-colors cặp Highlight của trạng thái đang chọn và
       viền hover HighlightText đã có, gạch chân theo
       currentColor áp cùng lúc nên không nhắc lại selector
       trong khối đó; prefers-contrast nền chọn xanh giữ
       nguyên khi hover vòng 23, gạch chân áp cùng lúc. */
    expect(forced).toContain("  [aria-pressed='true']:hover {");
    expect(forced).toContain("[aria-selected='true']:hover:not(:focus-visible)");
    expect(forced).not.toContain(SELECTORS);
    expect(contrast).toContain("  [aria-pressed='true']:hover {");
    expect(contrast).not.toContain(SELECTORS);
  });
});
