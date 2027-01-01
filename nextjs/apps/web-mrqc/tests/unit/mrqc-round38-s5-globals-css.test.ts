import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 38 S5 web-mrqc — viền focus của nút Đăng xuất vô hình
 * trên thanh trên xanh mẫu 3 (mẫu 3 giữ nguyên, không màu mới),
 * đếm trên src hiện tại:
 * - Thanh trên của Shell nền bg-[#003087] chứa đúng hai phần tử
 *   bấm được: liên kết thông tin cá nhân và nút Đăng xuất
 *   (LogoutButton, AppButton secondary nền trắng).
 * - Vòng 20 mới trả viền focus trắng cho liên kết vì nó mang
 *   class focus-visible:outline-white; nút Đăng xuất không mang
 *   class đó nên viền focus bàn phím 3px vòng 12 vẫn là xanh
 *   mẫu 3, tách khỏi nút 2px và nằm trọn trên nền thanh trên
 *   cùng mã xanh — tương phản 1:1. Vòng ring của AppButton cũng
 *   xanh mẫu 3 trên cùng nền, chỉ dải ring-offset trắng 2px sát
 *   nút trắng còn lại nên focus gần như không thấy khi tab tới.
 * - Selector header button nhân đôi pseudo-class (độ ưu tiên
 *   0,2,1) trả màu viền về token trắng mẫu 3, thắng quy tắc nền
 *   0,2,0; bề dày/offset vẫn theo quy tắc nền, 4px ở
 *   prefers-contrast giữ nguyên. Forced-colors phải nhắc lại
 *   theo Highlight cùng độ ưu tiên và đứng sau mới thắng được
 *   quy tắc trắng, như vòng 20 đã làm cho liên kết.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const logout = readFileSync(
  resolve(__dirname, '../../src/components/LogoutButton.tsx'),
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

const HEADER_BUTTON_FOCUS =
  /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/;

describe('mrqc vòng 38 S5 — viền focus nút Đăng xuất trên thanh trên xanh', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: thanh trên xanh chứa nút Đăng xuất, nút không mang outline-white', () => {
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    expect(shell).toContain('<LogoutButton />');
    /* Liên kết cùng thanh đã có outline-white từ vòng 20. */
    expect(shell).toContain('focus-visible:outline-white');
    expect(logout).toContain('<AppButton variant="secondary"');
    expect(logout).not.toContain('outline-white');
  });

  it('focus bàn phím: nút trong thanh trên viền trắng mẫu 3, nút ngoài thanh giữ viền xanh', () => {
    expect(code).toMatch(HEADER_BUTTON_FOCUS);
    /* Quy tắc nền 3px xanh và viền trắng của liên kết vòng 20
       giữ nguyên cho phần còn lại của portal. */
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\.focus-visible\\:outline-white:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    /* prefers-contrast vẫn nâng bề dày viền focus lên 4px. */
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{[^}]*outline-width: 4px;/);
  });

  it('forced-colors: nút trong thanh trên trả viền về Highlight, đứng sau quy tắc trắng', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: Highlight;/,
    );
    /* Cùng độ ưu tiên 0,2,1 nên bản Highlight phải đứng sau bản
       trắng ngoài khối mới thắng khi cả hai cùng áp. */
    expect(code.indexOf('@media (forced-colors: active) {')).toBeGreaterThan(
      code.search(HEADER_BUTTON_FOCUS),
    );
    /* Guard vòng 20 trong forced-colors giữ nguyên. */
    expect(forced).toMatch(
      /\.focus-visible\\:outline-white:focus-visible:focus-visible\s*\{[^}]*outline-color: Highlight;/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: bôi chọn đảo màu, hover nút khóa, in ẩn skip-link', () => {
    expect(code).toMatch(
      /\[class\*='bg-\[#003087\]'\]::selection,\s*\[class\*='bg-\[#003087\]'\] ::selection,\s*\.bg-teal-700::selection,\s*\.bg-teal-700 ::selection\s*\{[^}]*background: var\(--his-mau3-surface\);[^}]*color: var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-50:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
    expect(print).toMatch(/span\.min-h-\\\[44px\\\]\s*\{[^}]*min-height: 0;/);
  });
});
