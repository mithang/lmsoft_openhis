import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 46 S5 web-mrqc — nút chính AppButton mất cặp màu hệ thống
 * khi rê chuột ở forced-colors (mẫu 3 giữ nguyên, không màu mới),
 * đếm trên src hiện tại:
 * - AppButton primary (ui-web, biến thể mặc định dùng khắp portal:
 *   Phê duyệt, Lưu, Tìm kiếm, Đăng nhập…) mang bg-teal-700 kèm
 *   hover:bg-teal-800; globals nhuộm cả hai về xanh mẫu 3 ở chế độ
 *   thường và trả nền/chữ về Highlight/HighlightText ở
 *   forced-colors vòng 1.
 * - Utility hover đó biên dịch thành class kèm :hover (độ ưu tiên
 *   0,2,0) thắng quy tắc .bg-teal-700 trong khối forced-colors
 *   (0,1,0), nên khi rê chuột thật — hoặc hover dính sau chạm trên
 *   máy chỉ chạm — nền nút là màu tác giả bị hệ thống ép về
 *   ButtonFace trong khi chữ HighlightText vẫn giữ nguyên: cặp màu
 *   hệ thống bị tách, chữ sáng trên nền nút sáng gần như vô hình ở
 *   chủ đề tương phản cao tối. Cùng cảnh vòng 31 đã xử lý cho nút
 *   aria-pressed đang chọn, nút chính chưa được phủ.
 * - Quy tắc hover trong khối forced-colors hòa/thắng độ ưu tiên
 *   utility và đứng sau nên cặp Highlight/HighlightText giữ
 *   nguyên; loại trừ nút khóa disabled/aria-disabled để chữ
 *   GrayText vòng 4/34 vẫn phân biệt nút khóa khi rê chuột.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
  'utf8',
);
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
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

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const PRIMARY_HOVER =
  /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/;

describe('mrqc vòng 46 S5 — nút chính giữ cặp Highlight khi hover ở forced-colors', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút chính mang hover teal-800, khối forced-colors mới trả cặp màu ở trạng thái thường', () => {
    /* Biến thể primary của AppButton là nút chính khắp portal. */
    expect(appButton).toContain(
      "primary: 'bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-[#003087]'",
    );
    expect(donXin).toContain('<AppButton type="button" aria-label=');
    /* Chế độ thường cả hai nền đều nhuộm về xanh mẫu 3 nên hover
       không đổi màu; chỉ forced-colors mới tách cặp màu. */
    expect(baseRegion).toMatch(
      /\.bg-teal-700,\s*\.hover\\:bg-teal-800:hover,[\s\S]*?background-color: var\(--his-mau3-blue\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
  });

  it('hover nút chính ở forced-colors giữ Highlight/HighlightText, nút khóa giữ GrayText', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(PRIMARY_HOVER);
    /* Đứng sau quy tắc nền thường của nút chính trong cùng khối. */
    expect(forced.indexOf(".bg-teal-700:not(:disabled)")).toBeGreaterThan(
      forced.indexOf('.bg-teal-700 {'),
    );
    /* Nút khóa vẫn về GrayText và tắt viền hover vòng 34. */
    expect(forced).toMatch(/\[aria-disabled='true'\]\s*\{[^}]*color: GrayText;/);
    expect(forced).toMatch(
      /button\[aria-disabled='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline: none;\s*\}/,
    );
    /* Chỉ ở forced-colors: chế độ thường và bản in không mang
       quy tắc hover hệ thống này. */
    expect(baseRegion).not.toMatch(PRIMARY_HOVER);
    const print = mediaBlock('@media print {');
    expect(print).not.toMatch(PRIMARY_HOVER);
  });

  it('guard các vòng S5 trước giữ nguyên: nút đang chọn hover, nút khóa tương phản, ô kiểm khung cuộn', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /button\[aria-disabled='true'\]:not\(:focus-visible\),\s*button:disabled:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;/,
    );
    expect(code).toMatch(
      /\.overflow-x-auto input\[type='checkbox'\]:focus-visible:focus-visible,\s*\.overflow-auto input\[type='checkbox'\]:focus-visible:focus-visible\s*\{\s*outline-offset: 2px;\s*\}/,
    );
  });
});
