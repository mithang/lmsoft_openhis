import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 28 S5 web-mrqc — một họ quy tắc in ấn chưa hiệu lực thật,
 * đếm trên src hiện tại (mẫu 3 giữ nguyên, không màu mới):
 * - Ô số lỗi của bảng chấm điểm (ChamDiemClient) là ô nhập số duy
 *   nhất nằm trong ô bảng: giá trị người chấm nhập (0–20) là dữ
 *   liệu của bản chấm, nhưng danh sách ẩn khi in ẩn mọi input nên
 *   cột "Số lỗi" trên giấy trống trơn, mất hẳn số đã nhập — cùng
 *   cảnh ô kiểm đã chọn vòng 24, nút gạch chân mang dữ liệu vòng
 *   25 và kết quả readonly vòng 26, ba chỗ đó đã hiện lại khi in.
 * - Hiện lại như chữ thường trong ô bảng: bỏ chiều cao chạm 44px,
 *   bề rộng w-24, đệm, viền và bo góc của ô nhập, cỡ chữ theo
 *   bảng in 9.5pt, bỏ nút tăng/giảm của ô số trên giấy; ô đang
 *   aria-invalid giữ viền đứt nét để dòng sai còn dấu trên giấy.
 * - Ô số trong biểu mẫu sửa hạng mục (HangMucClient) không nằm
 *   trong ô bảng, giá trị đã có cột Điểm trừ/Thứ tự trong bảng
 *   nên vẫn ẩn như mọi ô biểu mẫu, selector phải neo theo td.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const chamDiem = readFileSync(
  resolve(__dirname, '../../src/components/ChamDiemClient.tsx'),
  'utf8',
);
const hangMuc = readFileSync(
  resolve(__dirname, '../../src/components/HangMucClient.tsx'),
  'utf8',
);
const appTable = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppTable.tsx'),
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

describe('mrqc vòng 28 S5 — in ô số lỗi trong ô bảng như dữ liệu, ô số biểu mẫu vẫn ẩn', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src và ui-web: ô số lỗi 0–20 trong cột bảng, ô số biểu mẫu hạng mục ngoài bảng', () => {
    expect(chamDiem).toContain("header: 'Số lỗi'");
    expect(chamDiem).toContain('type="number"');
    expect(chamDiem).toContain('min="0"');
    expect(chamDiem).toContain('max="20"');
    expect(chamDiem).toContain('aria-invalid={invalidQxsKey === String(r.__qxsKey) ? true : undefined}');
    expect(chamDiem).toContain(
      'className="min-h-[44px] w-24 rounded-md border border-slate-300 px-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
    /* AppTable render cột vào td thật nên selector main td khớp. */
    expect(appTable).toContain('<td key={c.key}');
    expect(appTable).toContain('{c.render(row)}');
    /* Ô số của biểu mẫu sửa hạng mục nằm ngoài bảng, bảng đã có
       cột Điểm trừ/Thứ tự nên không hiện lại khi in. */
    expect(hangMuc).toContain('<input required type="number" min="0" step="0.01"');
    expect(hangMuc).toContain('<input type="number" min="0" step="1"');
    expect(hangMuc).toContain("header: 'Điểm trừ'");
    expect(hangMuc).toContain("header: 'Thứ tự'");
  });

  it('in ấn: ô số trong ô bảng hiện lại như chữ thường, bỏ chiều cao chạm/viền/đệm ô nhập', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*display: inline-block !important;[^}]*min-height: 0;[^}]*width: 4rem;[^}]*padding: 0;[^}]*border: none;[^}]*border-radius: 0;[^}]*background-color: transparent;[^}]*color: var\(--his-mau3-text\);[^}]*font: inherit;/,
    );
    /* Quy tắc hiện lại đứng sau danh sách ẩn input ở đầu khối in
       và neo theo td, không hiện ô số của biểu mẫu. */
    expect(print.indexOf("main td input[type='number']")).toBeGreaterThan(
      print.indexOf('display: none !important'),
    );
    expect(print).not.toMatch(/(^|\n)\s*main input\[type='number'\]/);
    expect(print).toMatch(/button,\s*\n\s*form,\s*\n\s*input,/);
  });

  it('in ấn: nút tăng/giảm của ô số không lên giấy, ô aria-invalid giữ viền đứt nét', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*appearance: textfield;[^}]*-moz-appearance: textfield;/,
    );
    expect(print).toMatch(
      /main td input\[type='number'\]::-webkit-inner-spin-button,\s*\n\s*main td input\[type='number'\]::-webkit-outer-spin-button\s*\{[^}]*-webkit-appearance: none;[^}]*margin: 0;/,
    );
    expect(print).toMatch(
      /main td input\[type='number'\]\[aria-invalid='true'\]\s*\{[^}]*border: 1px dashed currentColor;/,
    );
    /* Viền đứt nét đứng sau quy tắc bỏ viền để thắng ở ô sai. */
    expect(print.indexOf("[aria-invalid='true']")).toBeGreaterThan(
      print.indexOf("main td input[type='number'] {"),
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, hover slate-50, thanh tỉ lệ contrast, autofill forced, dữ liệu in vòng 24–27', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /div\.h-2\s*\{[^}]*outline: 1px solid var\(--his-mau3-control-border\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main li > label:has\(> input\[type='checkbox'\]\)/);
    expect(print).toMatch(/main button\.underline\s*\{[^}]*display: inline !important;/);
    expect(print).toMatch(/textarea\[readonly\]\s*\{[^}]*display: block !important;/);
    expect(print).toMatch(
      /main a\[target='_blank'\]::after\s*\{[^}]*content: ' \(' attr\(href\) '\)';/,
    );
  });
});
