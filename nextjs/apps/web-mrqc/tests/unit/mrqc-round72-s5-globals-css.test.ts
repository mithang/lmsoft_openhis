import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 72 S5 web-mrqc — ô nhập/select/textarea có viền :active
 * khi chạm trên máy chỉ chạm như mọi đích bấm khác:
 * - Vòng 55/57 đã cho nút/liên kết/summary/hàng bảng/nhãn ô kiểm
 *   viền vẽ vào trong lúc ngón tay đang giữ trên máy chỉ chạm
 *   (src không có utility active: nào), vòng 71 cho ô soạn thảo
 *   viền hover khi rê chuột thật, nhưng chạm giữ vào ô nhập chữ,
 *   ô chọn select (11 chỗ) hay textarea soạn thảo thì không đổi
 *   gì cả: chạm tay thường không khớp :focus-visible nên viền
 *   focus bàn phím không hiện, máy tính bảng ở khoa phòng không
 *   biết chạm đã nhận hay chưa.
 * - Thêm đúng họ ô soạn thảo chưa khóa của vòng 71 vào dấu hiệu
 *   :active trong khối hover-none: loại trừ ô kiểm/chọn đơn (nhãn
 *   đã có viền vòng 55/57), ô disabled/aria-disabled, textarea
 *   readonly (dữ liệu kết quả), ô aria-invalid (giữ viền đứt nét
 *   lỗi vòng 22) và lúc focus-visible để viền focus bàn phím
 *   3px/4px/Highlight giữ nguyên. Viền theo currentColor như
 *   vòng 55 nên không màu mới: prefers-contrast chữ ô đã ở mức
 *   chữ chính, forced-colors chữ ô theo FieldText/ButtonText của
 *   hệ thống, hai khối đó không cần bản riêng. Bản in tắt viền
 *   :active riêng vì ô số trong ô bảng và textarea readonly được
 *   hiện lại trên giấy vòng 26/28, không để khung chạm in theo.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const chamDiem = readFileSync(
  resolve(__dirname, '../../src/components/ChamDiemClient.tsx'),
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

const SELECTORS = [
  "input:not([type='checkbox']):not([type='radio']):not(:disabled):not([aria-disabled='true']):not([readonly]):not([aria-invalid='true']):not(:focus-visible):active",
  "select:not(:disabled):not([aria-disabled='true']):not([aria-invalid='true']):not(:focus-visible):active",
  "textarea:not(:disabled):not([aria-disabled='true']):not([readonly]):not([aria-invalid='true']):not(:focus-visible):active",
];

/* Ba selector ô soạn thảo đứng đầu chính quy tắc :active vòng
   55/57, cùng một khai báo viền currentColor, không nhân đôi. */
const RULE = `${SELECTORS.map((s) => `  ${s}`).join(',\n')},\n  label:not(.cursor-pointer):has(> input[type='checkbox']:not([aria-disabled='true']):not(:disabled)):active,`;

describe('mrqc vòng 72 S5 — ô nhập/select/textarea có viền :active khi chạm', () => {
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

  it('tiền đề thật: inputCls không mang utility active:, đích bấm khác đã có viền :active', () => {
    const at = chamDiem.indexOf('const inputCls =');
    const inputCls = chamDiem.slice(at, chamDiem.indexOf(';', at));
    expect(inputCls).toContain('border border-slate-300');
    expect(inputCls).not.toContain('active:');
    /* Viền :active vòng 55/57 trong khối hover-none là dấu hiệu
       chạm sẵn có của các đích bấm còn lại. */
    expect(hoverNone).toContain('label.cursor-pointer:active {');
  });

  it('viền :active vẽ vào trong theo currentColor, chỉ trong khối hover-none', () => {
    expect(hoverNone).toContain(RULE);
    /* Cùng quy tắc với viền :active vòng 55/57: một khai báo
       viền duy nhất, đứng sau trung hòa viền hover vòng 71. */
    expect(code.match(/outline: 2px solid currentColor;/g)).toHaveLength(1);
    expect(hoverNone.indexOf(RULE)).toBeLessThan(
      hoverNone.indexOf('label.cursor-pointer:active {'),
    );
    /* Máy có chuột thật đã có viền hover vòng 71, không nhân đôi
       quy tắc ra ngoài khối máy chỉ chạm. */
    expect(code.split(SELECTORS[0]).length - 1).toBe(1);
    expect(SELECTORS[0]).toContain(":not([type='checkbox']):not([type='radio'])");
    expect(SELECTORS[2]).toContain(':not([readonly])');
    for (const s of SELECTORS) {
      expect(s).toContain(":not([aria-invalid='true'])");
      expect(s).toContain(':not(:focus-visible):active');
    }
  });

  it('prefers-contrast/forced-colors theo currentColor, không cần bản riêng', () => {
    /* Chữ ô soạn thảo ở mức chữ chính; token chữ phụ đậm lên
       mức đó ở prefers-contrast nên viền không yếu đi. */
    expect(contrast).toContain('--his-mau3-muted: var(--his-mau3-text);');
    expect(contrast).not.toContain(SELECTORS[0]);
    /* Forced-colors: ô nhập/textarea chữ FieldText, select chữ
       ButtonText, viền currentColor tự theo màu hệ thống. */
    expect(forced).toContain('color: FieldText;');
    expect(forced).toContain('color: ButtonText;');
    expect(forced).not.toContain(SELECTORS[0]);
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('bản in tắt viền :active của ô hiện lại trên giấy', () => {
    /* Ô số trong ô bảng và textarea readonly in lại vòng 26/28;
       ô soạn thảo thường ẩn theo danh sách ẩn ở đầu khối in. */
    expect(print).toContain("main td input[type='number'] {");
    expect(print).toContain('textarea[readonly] {');
    expect(print).toContain(
      '  input:active,\n  select:active,\n  textarea:active {\n    outline: none !important;\n  }',
    );
  });
});
