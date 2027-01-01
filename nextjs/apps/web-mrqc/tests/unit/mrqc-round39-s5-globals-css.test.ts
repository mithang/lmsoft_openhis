import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 39 S5 web-mrqc — cạnh nhấn trái xanh mẫu 3 của thẻ ghi chú
 * viền tùy ý nhạt bị nhuộm xám khi in (mẫu 3 giữ nguyên, không
 * màu mới), đếm trên src hiện tại:
 * - Bốn thẻ ghi chú (người dùng, chi tiết người dùng, thông báo
 *   chưa đọc, thông tin cá nhân) cùng mang cặp class
 *   border-[#D0D7DE] border-l-4 border-l-[#003087]: ba cạnh viền
 *   nhạt, cạnh trái dày 4px xanh mẫu 3 làm dấu nhấn.
 * - Quy tắc in vòng 26 [class*='D0D7DE'] { border-color: token
 *   điều khiển } dùng shorthand nên đặt cả bốn cạnh, hòa độ ưu
 *   tiên 0,1,0 với utility border-l-[#003087] và thắng nhờ đứng
 *   sau @tailwind utilities — cạnh nhấn trái in ra xám điều
 *   khiển thay vì xanh mẫu 3, trong khi prefers-contrast vòng
 *   11/19 cố ý chỉ đậm ba cạnh và chừa cạnh trái cho thẻ nhấn
 *   mạnh. Các hộp nhấn trái khác khi in (role status/alert của
 *   OrgSwitchList, ghi chú toàn văn) không qua shorthand này nên
 *   vẫn giữ màu nhấn, chỉ bốn thẻ trên mất dấu.
 * - Selector ghép hai đoạn tên class (độ ưu tiên 0,2,0) trong
 *   khối in trả riêng cạnh trái về token xanh mẫu 3; thẻ/chip
 *   cùng mã viền nhưng không có cạnh nhấn (khung cây chọn người
 *   dùng, chip vai trò) vẫn đậm cả bốn cạnh như vòng 26.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

const NOTE_PAGES = [
  '../../src/app/nguoi-dung/page.tsx',
  '../../src/app/nguoi-dung/[account]/page.tsx',
  '../../src/app/thong-bao-chua-doc/page.tsx',
  '../../src/app/thong-tin-ca-nhan/page.tsx',
];
const notes = NOTE_PAGES.map((p) => readFileSync(resolve(__dirname, p), 'utf8'));
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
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

const PRINT_D0_SHORTHAND =
  /\[class\*='D0D7DE'\]\s*\{\s*border-color: var\(--his-mau3-control-border\);/;
const PRINT_D0_LEFT_ACCENT =
  /\[class\*='D0D7DE'\]\[class\*='border-l-'\]\s*\{\s*border-left-color: var\(--his-mau3-blue\);/;

describe('mrqc vòng 39 S5 — in giữ cạnh nhấn trái xanh của thẻ ghi chú viền nhạt', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: bốn thẻ ghi chú mang cạnh nhấn trái xanh, khung cây cùng mã viền không có cạnh nhấn', () => {
    for (const note of notes) {
      expect(note).toContain('border border-[#D0D7DE] border-l-4 border-l-[#003087]');
    }
    /* Khung cây chọn người dùng cùng mã viền nhạt nhưng viền đều
       bốn cạnh, không thuộc họ thẻ nhấn mạnh. */
    expect(selector).toContain('border border-[#D0D7DE] bg-white p-3');
    expect(selector).not.toContain('border-[#D0D7DE] border-l-');
  });

  it('in: shorthand vòng 26 vẫn đậm viền, cạnh trái thẻ nhấn mạnh trả về xanh mẫu 3 và đứng sau shorthand', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(PRINT_D0_SHORTHAND);
    expect(print).toMatch(PRINT_D0_LEFT_ACCENT);
    /* Selector ghép 0,2,0 thắng shorthand 0,1,0; đứng sau trong
       cùng khối in để thứ tự cũng rõ ràng khi đọc lại. */
    expect(print.search(PRINT_D0_LEFT_ACCENT)).toBeGreaterThan(print.search(PRINT_D0_SHORTHAND));
    /* prefers-contrast vẫn chừa cạnh trái như vòng 11/19, không
       bị quy tắc in này đụng tới. */
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[class\*='D0D7DE'\]:not\(\[class\*='border-l-'\]\)\s*\{[^}]*border-left-color: var\(--his-mau3-control-border\);/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus nút thanh trên, bôi chọn đảo màu, in ẩn skip-link và bỏ chiều cao chạm dòng cây', () => {
    expect(code).toMatch(
      /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: Highlight;/,
    );
    expect(code).toMatch(
      /\[class\*='bg-\[#003087\]'\]::selection,\s*\[class\*='bg-\[#003087\]'\] ::selection,\s*\.bg-teal-700::selection,\s*\.bg-teal-700 ::selection\s*\{[^}]*background: var\(--his-mau3-surface\);[^}]*color: var\(--his-mau3-blue\);/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
    expect(print).toMatch(/span\.min-h-\\\[44px\\\]\s*\{[^}]*min-height: 0;/);
    expect(print).toMatch(
      /button\.rounded-full\[aria-pressed='true'\]\s*\{[^}]*display: inline-block !important;/,
    );
  });
});
