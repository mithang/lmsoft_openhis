import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 71 S5 web-mrqc — ô nhập/select/textarea có viền hover
 * xanh mẫu 3 như mọi đích bấm khác (không màu mới):
 * - Nút/liên kết/hàng bảng/summary/nhãn ô kiểm đều đổi nền, chữ
 *   hoặc viền khi rê chuột thật (utility hover: trong src, nền
 *   summary vòng 68, viền nhãn vòng 69/70), nhưng ô nhập chữ,
 *   ô chọn select và textarea soạn thảo không chỗ nào mang
 *   utility hover: (các inputCls dùng chung chỉ có border
 *   border-slate-300 và focus-visible) nên rê chuột vào ô
 *   không đổi gì cả, khác hẳn dấu hiệu đã có ở con trỏ pointer
 *   của select/nút gốc vòng 61/65.
 * - Viền hover về token xanh mẫu 3 cho đúng họ ô soạn thảo chưa
 *   khóa: loại trừ ô kiểm/chọn đơn (đã có viền nhãn vòng 69/70),
 *   ô disabled/aria-disabled (không sáng như ô dùng được),
 *   textarea readonly (dữ liệu kết quả, không soạn được) và ô
 *   aria-invalid (giữ nguyên viền đứt nét lỗi vòng 22, không
 *   nhuộm xanh như ô đúng). Prefers-contrast trả viền hover về
 *   token viền điều khiển (đã đậm mức chữ chính ở chế độ đó)
 *   để không yếu hơn viền thường; forced-colors theo Highlight
 *   như viền hover nhãn; máy chỉ chạm trung hòa viền dính sau
 *   chạm về token viền điều khiển; bản in ẩn mọi ô nhập/select/
 *   textarea soạn thảo và textarea readonly in lại bị loại trừ
 *   khỏi quy tắc hover nên không cần bản in riêng.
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
  "input:not([type='checkbox']):not([type='radio']):not(:disabled):not([aria-disabled='true']):not([readonly]):not([aria-invalid='true']):hover",
  "select:not(:disabled):not([aria-disabled='true']):not([aria-invalid='true']):hover",
  "textarea:not(:disabled):not([aria-disabled='true']):not([readonly]):not([aria-invalid='true']):hover",
];

function rule(indent: string, value: string): string {
  return `${SELECTORS.map((s) => indent + s).join(',\n')} {\n${indent}  border-color: ${value};\n${indent}}`;
}

describe('mrqc vòng 71 S5 — ô nhập/select/textarea có viền hover xanh mẫu 3', () => {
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

  it('tiền đề thật: inputCls dùng chung không mang utility hover:', () => {
    const at = chamDiem.indexOf('const inputCls =');
    const inputCls = chamDiem.slice(at, chamDiem.indexOf(';', at));
    expect(inputCls).toContain('border border-slate-300');
    expect(inputCls).not.toContain('hover:');
  });

  it('viền hover xanh mẫu 3 ngoài khối media, loại trừ ô khóa/readonly/lỗi', () => {
    const base = rule('', 'var(--his-mau3-blue)');
    expect(code).toContain(base);
    /* Ngoài khối media và trước khối tương phản để các khối đó
       thắng ở cùng độ ưu tiên. */
    expect(code.indexOf(base)).toBeLessThan(code.indexOf('@media (prefers-contrast: more)'));
    /* Ô kiểm/chọn đơn đã có viền nhãn vòng 69/70, không vẽ thêm
       viền hover lên chính hộp chọn. */
    expect(SELECTORS[0]).toContain(":not([type='checkbox']):not([type='radio'])");
  });

  it('prefers-contrast không yếu hơn viền thường, forced-colors theo Highlight', () => {
    /* Token viền điều khiển ở chế độ này đã đậm mức chữ chính,
       xanh mẫu 3 sẽ yếu hơn viền thường nên trả về đúng token. */
    expect(contrast).toContain(rule('  ', 'var(--his-mau3-control-border)'));
    expect(forced).toContain(rule('  ', 'Highlight'));
  });

  it('máy chỉ chạm không dính viền hover, bản in không cần bản riêng', () => {
    expect(hoverNone).toContain(rule('  ', 'var(--his-mau3-control-border)'));
    /* Khối hover-none đứng sau tương phản/forced-colors nên
       trung hòa thắng ở cùng độ ưu tiên. */
    expect(code.indexOf('@media (hover: none) {')).toBeGreaterThan(
      code.indexOf('@media (forced-colors: active) {'),
    );
    /* Mọi ô nhập/select/textarea soạn thảo ẩn khi in; textarea
       readonly in lại bị loại trừ khỏi quy tắc hover ở trên. */
    expect(print).toMatch(/button,\s*form,\s*input,\s*select,\s*textarea,/);
    expect(print).toContain('textarea[readonly] {');
    expect(SELECTORS[2]).toContain(':not([readonly])');
  });
});
