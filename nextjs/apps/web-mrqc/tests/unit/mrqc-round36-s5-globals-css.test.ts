import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 36 S5 web-mrqc — hai lỗi CSS thật còn sót (mẫu 3 giữ
 * nguyên, không màu mới), đếm trên src hiện tại:
 * - Bôi chọn chữ vô hình trên nền xanh mẫu 3: quy tắc ::selection
 *   vòng 1 nền xanh #003087 chữ trắng, trong khi 17/18 chỗ
 *   bg-[#003087] trong src đều kèm text-white (thanh trên Shell,
 *   nút chính, tab/thẻ lọc đang chọn, badge chưa đọc) và nút
 *   chính AppButton bg-teal-700 cũng đã nhuộm về cùng xanh đó,
 *   nên vùng chọn trùng hệt màu thường, không thấy mình đã chọn
 *   tới đâu. Đảo hai token sẵn có (nền trắng, chữ xanh, tương
 *   phản 11,85:1) cho chính phần tử nền xanh và chữ con của nó;
 *   ở prefers-contrast nút aria-pressed đang chọn cũng nền xanh
 *   chữ trắng (vòng 23) nên đảo cùng cách; forced-colors vẫn
 *   theo Highlight/HighlightText của hệ thống.
 * - In kèm prefers-contrast: liên kết trần trong main (liên kết
 *   trong HTML toàn văn hồ sơ không có class) giữ gạch chân dày
 *   2px của khối tương phản vì selector main a ở đó (0,0,2)
 *   thắng selector a trần của khối in (0,0,1), trong khi summary
 *   cùng cảnh đã được bỏ gạch chân khi in từ vòng 26 và liên
 *   kết có class đã theo main a[class]. Thêm main a trong khối
 *   in (hòa độ ưu tiên, đứng sau nên thắng) để liên kết in như
 *   chữ thường đúng ý vòng 1 ở mọi chế độ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const toanVan = readFileSync(resolve(__dirname, '../../src/components/ToanVanHoSo.tsx'), 'utf8');
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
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

describe('mrqc vòng 36 S5 — bôi chọn đảo màu trên nền xanh và in bỏ gạch chân liên kết trần', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nền xanh chữ trắng khắp nơi, toàn văn là HTML không class', () => {
    /* Thanh trên Shell nền xanh mẫu 3, chữ trắng kế thừa xuống
       tiêu đề và liên kết thông tin cá nhân. */
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    /* Nút chính AppButton nền teal cũ đã nhuộm về xanh mẫu 3,
       chữ trắng — cùng cảnh bôi chọn vô hình. */
    expect(appButton).toContain("primary: 'bg-teal-700 text-white");
    /* Toàn văn hồ sơ là HTML gốc chèn thẳng, liên kết trong đó
       không mang class utility nào. */
    expect(toanVan).toContain('dangerouslySetInnerHTML={{ __html: data.html }}');
    /* Quy tắc bôi chọn nền hiện tại đúng cặp xanh/trắng đó. */
    expect(code).toMatch(
      /::selection\s*\{[^}]*background: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
  });

  it('bôi chọn trên nền xanh mẫu 3 đảo thành nền trắng chữ xanh, cả chữ con', () => {
    expect(code).toMatch(
      /\[class\*='bg-\[#003087\]'\]::selection,\s*\[class\*='bg-\[#003087\]'\] ::selection,\s*\.bg-teal-700::selection,\s*\.bg-teal-700 ::selection\s*\{[^}]*background: var\(--his-mau3-surface\);[^}]*color: var\(--his-mau3-blue\);/,
    );
  });

  it('prefers-contrast: nút aria-pressed đang chọn nền xanh cũng đảo bôi chọn', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]::selection,\s*\[aria-pressed='true'\] ::selection\s*\{[^}]*background: var\(--his-mau3-surface\);[^}]*color: var\(--his-mau3-blue\);/,
    );
  });

  it('forced-colors: bôi chọn vẫn theo Highlight của hệ thống, không bị quy tắc đảo đè', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[class\*='bg-\[#003087\]'\]::selection,\s*\[class\*='bg-\[#003087\]'\] ::selection,\s*\.bg-teal-700::selection,\s*\.bg-teal-700 ::selection,\s*\[aria-pressed='true'\]::selection,\s*\[aria-pressed='true'\] ::selection\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
  });

  it('in kèm prefers-contrast: liên kết trần trong main bỏ gạch chân như summary vòng 26', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main a\s*\{[^}]*text-decoration: none;/);
    /* Guard vòng trước giữ nguyên: summary bỏ gạch chân khi in,
       liên kết có class in như chữ thường, skip-link ẩn hẳn. */
    expect(print).toMatch(/main summary\s*\{[^}]*text-decoration: none;/);
    expect(print).toMatch(/a,\s*\n?\s*main a\[class\]\s*\{[^}]*color: inherit;/);
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, hover nút khóa, màn thấp, contrast chọn', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-50:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    const lowScreen = mediaBlock('@media (max-height: 500px) {');
    expect(lowScreen).toMatch(/outline-offset: -3px;/);
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(/\.hover\\:bg-slate-100:hover/);
  });
});
