import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 81 S5 web-mrqc — nút Chọn hồ sơ viền xanh mẫu 3 của
 * PatientSearch còn thiếu dấu hiệu rê chuột ở chế độ thường:
 * - Đây là nút duy nhất trong src mang cặp border-[#003087]
 *   px-3 text-[#003087] cao 44px mà không mang utility hover:
 *   hay class nền nào, nên rê chuột thật vào không đổi gì cả,
 *   khác họ nút phụ border-slate-300 vòng 78, nút viền đỏ
 *   vòng 77, nút chính xanh vòng 79 và nút phụ D0D7DE vòng 80
 *   ở quanh đây. Trạng thái đang chọn aria-pressed đã đậm chữ
 *   vòng 27 và nền xanh chữ trắng ở prefers-contrast vòng 23/
 *   Highlight ở forced-colors vòng 3 nên loại trừ tường minh
 *   để nền hover xám không đè nền chọn; hai chuỗi pill lọc
 *   DonXinClient/TinNhanClient chỉ mang border-[#003087] ở
 *   nhánh đang chọn kèm bg-[#003087] nên cũng bị loại trừ
 *   kép, nút nhóm menu Shell mang aria-expanded nên không bị
 *   đụng (nhánh thường của nó đã có hover:bg-slate-100).
 * - Nền hover theo đúng token header-grey mà hover của nút
 *   phụ đã nhuộm về, không thêm màu mới; loại trừ nút khóa
 *   disabled/aria-disabled như họ vòng 71/77/78/79/80. Máy
 *   chỉ chạm trả nền về trong suốt gốc trong khối hover-none,
 *   viền :active vòng 55 vẫn là dấu hiệu lúc ngón tay đang
 *   giữ; forced-colors hệ thống tự ép nền nút về ButtonFace
 *   nên viền hover Highlight vòng 10 giữ dấu hiệu, prefers-
 *   contrast nút chưa chọn viền đã 2px vòng 73 còn nền hover
 *   token áp cùng lúc, bản in ẩn nút chưa chọn trong bảng và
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
  "button[class*='border-[#003087]']:not([class*='bg-[#003087]']):not([aria-pressed='true']):not([aria-expanded]):not(:disabled):not([aria-disabled='true']):hover";
const RULE =
  `${SELECTOR} {\n` + '  background-color: var(--his-mau3-header-grey);\n}';
const HOVER_NONE_RULE =
  `  ${SELECTOR} {\n` + '    background-color: transparent;\n  }';

describe('mrqc vòng 81 S5 — nút Chọn hồ sơ viền xanh có nền khi rê chuột', () => {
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

  it('tiền đề thật: đúng một nút viền xanh px-3 không hover/nền, họ cùng mã viền đều bị loại trừ', () => {
    const srcRoot = resolve(__dirname, '../../src');
    const buttonLines: string[] = [];
    let borderBlueLines = 0;
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const name = String(entry);
      if (!name.endsWith('.tsx')) continue;
      for (const line of readFileSync(join(srcRoot, name), 'utf8').split('\n')) {
        if (line.includes('border-[#003087]')) borderBlueLines += 1;
        if (
          line.includes('rounded-md border border-[#003087] px-3 text-sm font-medium text-[#003087]') &&
          line.includes('min-h-[44px]')
        ) {
          buttonLines.push(line);
        }
      }
    }
    /* 20 dòng border-[#003087] trong src: nút Chọn hồ sơ, hai
       nhánh pill đang chọn, nút nhóm/liên kết Shell, còn lại là
       viền focus ô nhập, hộp thông báo và chip không bấm được. */
    expect(borderBlueLines).toBe(20);
    expect(buttonLines).toHaveLength(1);
    expect(buttonLines[0]).not.toContain('hover:');
    expect(buttonLines[0]).not.toContain('bg-');
    const patientSearch = readFileSync(join(srcRoot, 'components/PatientSearch.tsx'), 'utf8');
    expect(patientSearch).toContain('aria-pressed={selected === r}');
    expect(patientSearch).toContain("'Đang chọn' : 'Chọn hồ sơ'");
    /* Pill lọc chỉ mang viền xanh ở nhánh đang chọn kèm nền xanh. */
    for (const file of ['components/DonXinClient.tsx', 'components/TinNhanClient.tsx']) {
      expect(readFileSync(join(srcRoot, file), 'utf8')).toContain(
        "'border-[#003087] bg-[#003087] text-white'",
      );
    }
    expect(SELECTOR).toContain(":not([class*='bg-[#003087]'])");
    expect(SELECTOR).toContain(":not([aria-pressed='true'])");
    /* Nút nhóm menu Shell luôn mang aria-expanded nên bị loại trừ. */
    const shell = readFileSync(join(srcRoot, 'components/Shell.tsx'), 'utf8');
    expect(shell).toContain('aria-expanded={open}');
    expect(SELECTOR).toContain(':not([aria-expanded])');
    /* Trạng thái đang chọn đã có dấu hiệu riêng vòng 23/27. */
    expect(code).toContain('main td button[aria-pressed=\'true\'] {\n  font-weight: 700;');
  });

  it('nền hover header-grey cho nút viền xanh chưa chọn/chưa khóa, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau nền hover nút phụ D0D7DE vòng 80, trước viền
       hover ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("button[class*='D0D7DE']:not(:disabled):not([aria-disabled='true']):hover {"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ nền token sẵn có; mã hex duy nhất trong selector là
       xanh mẫu 3 của chính tên class viền/nền bị loại trừ. */
    expect(RULE.slice(RULE.indexOf('{'))).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect([...RULE.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0])).toEqual([
      '#003087',
      '#003087',
    ]);
  });

  it('máy chỉ chạm trả nền trong suốt gốc, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả nền trong suốt gốc sau chạm, đứng sau
       nền nút phụ D0D7DE vòng 80 trong cùng khối và trước viền
       hover ô soạn thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf("button[class*='D0D7DE']:not(:disabled):not([aria-disabled='true']):hover {"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors viền hover Highlight vòng 10 giữ dấu hiệu,
       nền nút do hệ thống ép nên không nhắc lại họ nút này;
       nút đang chọn giữ Highlight vòng 3/31 nhờ loại trừ. */
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    expect(forced).toContain("  [aria-pressed='true']:hover {\n    background: Highlight;");
    expect(forced).not.toContain(SELECTOR);
    /* Prefers-contrast nút đang chọn nền xanh vòng 23 giữ
       nguyên nhờ loại trừ, nền hover token chế độ thường áp
       cùng lúc cho nút chưa chọn nên không nhắc lại selector. */
    expect(contrast).toContain("  [aria-pressed='true']:hover {\n    background-color: var(--his-mau3-blue);");
    expect(contrast).not.toContain(SELECTOR);
    /* Bản in ẩn nút chưa chọn, hiện nút đang chọn trong bảng
       đậm chữ vòng 25, nền hover trong main đã trung hòa. */
    expect(print).toContain("  main td button[aria-pressed='true'] {");
    expect(print).toContain('  main a:hover,\n  main button:hover,\n  main tr:hover {');
    expect(print).not.toContain(SELECTOR);
  });
});
