import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 20 S5 web-mrqc — ba quy tắc CSS chưa hiệu lực thật, đếm
 * trên src hiện tại (mẫu 3 giữ nguyên, không màu mới):
 * - Liên kết thông tin cá nhân trong thanh trên xanh đậm của Shell
 *   là chỗ duy nhất dùng focus-visible:outline-white, nhưng quy
 *   tắc nền :focus-visible:focus-visible vòng 12 (độ ưu tiên
 *   0,2,0, đứng sau @tailwind utilities) hòa độ ưu tiên với
 *   utility đó (0,2,0) và thắng nhờ thứ tự, nên viền focus bị
 *   nhuộm xanh #003087 trùng đúng nền thanh trên — tương phản
 *   1:1, focus bàn phím vô hình trên thanh trên.
 * - hover:text-slate-200 (cùng liên kết trên) và hover:underline
 *   (hai liên kết trang người dùng) chưa được trung hòa ở vòng
 *   15/19 nên dính sau chạm trên máy chỉ chạm.
 * - Danh sách itemDetails của DonXinClient là overflow-y-auto
 *   duy nhất trong src (max-h-64); khối print vòng 19 mới mở
 *   overflow-auto/overflow-x-auto nên in danh sách đang mở bị
 *   cắt ở 16rem, phần dưới nếp gấp mất trên giấy.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');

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

describe('mrqc vòng 20 S5 — viền focus trên thanh xanh, hover dính còn sót, in danh sách cuộn dọc', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: outline-white duy nhất trên nền xanh, overflow-y-auto duy nhất', () => {
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    expect(shell.match(/focus-visible:outline-white/g)).toHaveLength(1);
    expect(shell).toContain('hover:text-slate-200');
    expect(donXin).toContain('max-h-64 overflow-y-auto');
  });

  it('viền focus trắng trên thanh xanh thắng quy tắc nền nhân đôi, forced-colors về Highlight', () => {
    /* Selector ghép class + pseudo-class nhân đôi (0,3,0) thắng
       quy tắc nền vòng 12 (0,2,0); chỉ đổi màu viền sang token
       trắng mẫu 3, bề dày 3px/offset 2px của quy tắc nền và
       4px ở prefers-contrast giữ nguyên theo từng thuộc tính. */
    expect(code).toMatch(
      /\.focus-visible\\:outline-white:focus-visible:focus-visible\s*\{[^}]*outline-color:\s*var\(--his-mau3-surface\);/,
    );
    const base = code.indexOf(':focus-visible:focus-visible {');
    const white = code.indexOf('.focus-visible\\:outline-white:focus-visible:focus-visible');
    expect(base).toBeGreaterThan(-1);
    expect(white).toBeGreaterThan(base);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.focus-visible\\:outline-white:focus-visible:focus-visible\s*\{[^}]*outline-color:\s*Highlight;/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{[^}]*outline-width:\s*4px;/);
  });

  it('hover dính còn sót: chữ slate-200 về trắng, gạch chân chỉ tắt khi không xin tương phản', () => {
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.hover\\:text-slate-200:hover\s*\{[^}]*color:\s*var\(--his-mau3-surface\);/,
    );
    /* Quy tắc vòng 15 giữ nguyên. */
    expect(hoverNone).toContain("[class*='00215C']:hover");
    /* Gạch chân hover dính tắt ở máy chỉ chạm, nhưng người dùng
       prefers-contrast vẫn giữ gạch chân liên kết vòng 8 nên
       quy tắc này chỉ áp khi không xin tương phản cao hơn. */
    const hoverNoContrast = mediaBlock(
      '@media (hover: none) and (prefers-contrast: no-preference)',
    );
    expect(hoverNoContrast).toMatch(
      /\.hover\\:underline:hover\s*\{[^}]*text-decoration-line:\s*none;/,
    );
  });

  it('in ấn: danh sách overflow-y-auto mở hết chiều cao như khung cuộn vòng 19', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /\.overflow-y-auto\s*\{[^}]*overflow:\s*visible !important;[^}]*max-height:\s*none !important;/,
    );
    /* Quy tắc in cũ giữ nguyên. */
    expect(print).toContain('.overflow-x-auto');
    expect(print).toMatch(/\.overflow-auto\s*\{[^}]*max-height:\s*none !important;/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, khung cuộn, opacity khóa, Highlight', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(/\.overflow-x-auto :focus-visible\s*\{[^}]*outline-offset:\s*-3px;/);
    expect(code).toMatch(/\.overflow-auto :focus-visible\s*\{[^}]*outline-offset:\s*-3px;/);
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toContain('button:disabled:disabled');
    expect(contrast).toMatch(/input\[class\]:not\(\[aria-invalid='true'\]\)/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight;/,
    );
    const both = mediaBlock('@media (forced-colors: active) and (prefers-contrast: more)');
    expect(both).toMatch(/\.overflow-auto :focus-visible:focus-visible/);
  });
});
