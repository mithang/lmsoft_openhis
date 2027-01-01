import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 49 S5 web-mrqc — viền hover ở forced-colors vô hình trên
 * chính các phần tử nền Highlight (mẫu 3 giữ nguyên, không màu
 * mới), đếm trên src hiện tại:
 * - Vòng 10 vẽ viền hover Highlight dày 2px, offset -2px (vẽ vào
 *   trong) cho a/button/summary vì nền hover của component bị hệ
 *   thống loại bỏ ở chế độ này.
 * - Nhưng nút chính AppButton (.bg-teal-700), mục điều hướng đang
 *   chọn (aria-current), nút lọc/viên đang chọn (aria-pressed) và
 *   tab đang chọn (aria-selected) đều mang nền Highlight ở chế độ
 *   này, vòng 31/46 còn giữ nguyên nền đó khi hover — viền hover
 *   Highlight vẽ vào trong nằm trọn trên nền Highlight của chính
 *   phần tử, tương phản 1:1, nên đúng các điều khiển quan trọng
 *   nhất lại không có dấu hiệu rê chuột nào.
 * - Trả riêng màu viền hover của bốn họ nền Highlight về
 *   HighlightText, đúng cặp màu chữ/nền chọn của hệ thống như
 *   viền focus nút đang chọn vòng 42. Loại trừ nút chính khóa
 *   (nền ButtonFace vòng 47, viền Highlight vẫn thấy và nút khóa
 *   aria-disabled đã tắt viền hover vòng 34) và lúc focus bàn
 *   phím để viền focus Highlight tách ra ngoài giữ nguyên. Máy
 *   chỉ chạm vẫn không dính viền vì khối hover-none vòng 15 tắt
 *   outline-style, quy tắc này chỉ khai màu viền.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
  'utf8',
);
const noticeTabs = readFileSync(resolve(__dirname, '../../src/components/NoticeTabs.tsx'), 'utf8');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');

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

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const HOVER_HIGHLIGHT_TEXT =
  /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover:not\(:focus-visible\),\s*\[aria-current\]:not\(\[aria-current='false'\]\):hover:not\(:focus-visible\),\s*\[aria-pressed='true'\]:hover:not\(:focus-visible\),\s*\[aria-selected='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline-color: HighlightText;\s*\}/;

describe('mrqc vòng 49 S5 — viền hover forced-colors thấy được trên nền Highlight', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: bốn họ phần tử nền Highlight, viền hover vòng 10 vẽ vào trong cùng màu', () => {
    /* Nút chính AppButton mang class legacy bg-teal-700, tab đang
       chọn và mục điều hướng đang chọn mang trạng thái aria. */
    expect(appButton).toContain("primary: 'bg-teal-700 text-white hover:bg-teal-800");
    expect(noticeTabs).toContain("aria-selected={tab === 'chua-doc'}");
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
    const forced = mediaBlock('@media (forced-colors: active) {');
    /* Bốn họ đều nền Highlight ở forced-colors. */
    expect(forced).toMatch(/\.bg-teal-700\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/);
    expect(forced).toMatch(
      /\[aria-current\]:not\(\[aria-current='false'\]\),\s*\[aria-pressed='true'\],\s*\[aria-selected='true'\]\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    /* Hover giữ nguyên nền Highlight (vòng 46 nút chính, vòng 31
       nút đang chọn) nên viền hover không được cứu bởi đổi nền. */
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;/,
    );
    expect(forced).toMatch(/\[aria-pressed='true'\]:hover\s*\{\s*background: Highlight;/);
    /* Viền hover vòng 10 cùng màu Highlight và vẽ vào trong phần
       tử nên nằm trọn trên nền Highlight, tương phản 1:1. */
    expect(forced).toMatch(
      /a:hover,\s*button:hover,\s*summary:hover\s*\{\s*outline: 2px solid Highlight;\s*outline-offset: -2px;\s*\}/,
    );
  });

  it('màu viền hover của bốn họ nền Highlight về HighlightText, trừ nút khóa và lúc focus bàn phím', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(HOVER_HIGHLIGHT_TEXT);
    /* Đứng sau quy tắc tắt viền hover nút khóa vòng 34 trong cùng
       khối, cùng họ xử lý viền hover. */
    expect(forced.lastIndexOf('outline-color: HighlightText')).toBeGreaterThan(
      forced.indexOf("button[aria-disabled='true']:hover:not(:focus-visible)"),
    );
    /* Chỉ ở forced-colors: chế độ thường không có viền hover,
       prefers-contrast giữ nền xanh mẫu 3 của nút đang chọn. */
    expect(baseRegion).not.toMatch(HOVER_HIGHLIGHT_TEXT);
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).not.toMatch(HOVER_HIGHLIGHT_TEXT);
    /* Máy chỉ chạm: khối hover-none vẫn tắt outline-style nên
       màu viền này không làm viền dính sau chạm. */
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(/a:hover,\s*button:hover,\s*summary:hover,[\s\S]*?outline: none;/);
  });

  it('guard các vòng S5 trước giữ nguyên: ô kiểm khóa vòng 48, nút chính khóa vòng 47, hover nút chính vòng 46', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;\s*outline-offset: 2px;\s*\}/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700:disabled,\s*\.bg-teal-700\[aria-disabled='true'\]\s*\{\s*background: ButtonFace;\s*color: GrayText;\s*\}/,
    );
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    /* Viền focus nút đang chọn trong khung cuộn vòng 42 giữ nguyên. */
    expect(forced).toMatch(
      /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible:focus-visible\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
  });
});
