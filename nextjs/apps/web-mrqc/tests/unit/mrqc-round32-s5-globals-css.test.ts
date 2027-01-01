import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 32 S5 web-mrqc — một họ quy tắc in chưa hiệu lực thật khi
 * phần tử đang focus, đếm trên src hiện tại (mẫu 3 giữ nguyên,
 * không màu mới):
 * - Khối in ẩn điều hướng Shell (header/nav/details ngoài main)
 *   nhưng skip-link là thẻ a anh em đứng trước header, không thuộc
 *   danh sách ẩn đó; thường ngày nó ẩn nhờ sr-only, nhưng khi đang
 *   focus (người dùng bàn phím tab tới rồi in) utility
 *   focus:not-sr-only/focus:absolute/focus:min-h-[44px]/
 *   focus:bg-white của Shell (độ ưu tiên 0,2,0) thắng quy tắc in
 *   cho thẻ a trần (0,0,1, min-height/padding/nền trong suốt) nên
 *   hộp "Bỏ qua điều hướng" hiện nguyên ở góc trên trang in đầu.
 * - Viền focus cũng lọt lên giấy: quy tắc nền :focus-visible nhân
 *   đôi (vòng 12, 3px xanh mẫu 3), 4px ở prefers-contrast (vòng 8)
 *   và Highlight ở forced-colors đều không giới hạn media, khối in
 *   không tắt outline ở đâu cả (chỉ tắt box-shadow nên ring đã
 *   mất). Liên kết trong main in như chữ thường (vòng 1/10),
 *   summary, tabpanel tabIndex 0 và đoạn trạng thái tabIndex -1
 *   đều còn nhìn thấy trên giấy, phần tử nào đang focus khi in
 *   cũng mang khung xanh/Highlight quanh nó, trông như dấu chọn
 *   trên bản in hồ sơ.
 * - Khối in đứng cuối tệp: ẩn hẳn skip-link theo href đích của nó
 *   và tắt outline focus bằng !important để thắng cả ba chế độ
 *   trên; focus trên màn hình giữ nguyên 3px/4px/Highlight như cũ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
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

describe('mrqc vòng 32 S5 — in không lộ skip-link đang focus và viền focus', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: skip-link Shell hiện khi focus, tabpanel nhận focus, viền focus không giới hạn media', () => {
    expect(shell).toContain('href="#mrqc-main-content"');
    expect(shell).toContain('sr-only focus:not-sr-only focus:absolute');
    expect(shell).toContain('focus:min-h-[44px]');
    expect(shell).toContain('focus:bg-white');
    expect(noticeTabs).toContain('role="tabpanel"');
    expect(noticeTabs).toContain('tabIndex={0}');
    /* Ba bề dày/màu viền focus trên màn hình đều còn và nằm ngoài
       khối in; khối in hiện liên kết trong main như chữ thường nên
       phần tử đang focus vẫn còn trên giấy để mang khung đó. */
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{[^}]*outline-width:\s*4px;/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main a\[class\]\s*\{[^}]*color: inherit;/);
    expect(code.indexOf('@media print {')).toBeGreaterThan(
      code.indexOf('@media (forced-colors: active) {'),
    );
  });

  it('in: skip-link ẩn hẳn theo href đích, outline focus tắt thắng cả contrast/forced-colors', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/,
    );
    expect(print).toMatch(
      /:focus-visible:focus-visible,\s*\n\s*\.outline-none:focus\s*\{[^}]*outline: none !important;/,
    );
    /* Chỉ tắt trong khối in: quy tắc nền trên màn hình không bị
       đổi thành outline none, đích main tabindex -1 giữ ngoại lệ
       vòng 9 như cũ. */
    const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));
    expect(baseRegion).not.toMatch(/:focus-visible:focus-visible\s*\{[^}]*outline: none/);
    expect(baseRegion).toMatch(/main\[tabindex='-1'\]:focus\s*\{[^}]*outline: none;/);
  });

  it('guard các vòng S5 trước giữ nguyên: nút chọn contrast/chạm/forced vòng 23/30/31, in vòng 28/29, số tabular vòng 29', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
    const touchForced = mediaBlock('@media (hover: none) and (forced-colors: active) {');
    expect(touchForced).toMatch(
      /\.bg-white\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main nav\[aria-label\^='Phân trang'\]\s*\{[^}]*display: block !important;/);
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*display: inline-block !important;/,
    );
    expect(code).toMatch(
      /th,\s*\ntd,\s*\ninput\[type='number'\]\s*\{[^}]*font-variant-numeric: tabular-nums slashed-zero;/,
    );
  });
});
