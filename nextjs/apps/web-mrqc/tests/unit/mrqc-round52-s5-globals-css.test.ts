import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 52 S5 web-mrqc — nút nhóm menu đang chứa trang hiện tại
 * mất dấu ở forced-colors (mẫu 3 giữ nguyên, không màu mới):
 * - Nút nhóm thả xuống của Shell phân biệt nhóm đang chứa trang
 *   hiện tại chỉ bằng class: viền dưới xanh mẫu 3 + chữ đậm +
 *   chữ xanh, nhóm thường viền dưới trong suốt + chữ slate;
 *   nút không mang aria-current như mục đơn/mục trong danh mục
 *   thả xuống nên khối forced-colors vòng 2/3 không phủ được.
 * - Ở forced-colors hệ thống ép cả viền xanh lẫn viền trong
 *   suốt về cùng màu hệ thống của nút (viền trong suốt cũng bị
 *   ép thành viền hiện, không giữ trong suốt) và chữ/nền hai
 *   trạng thái cùng về ButtonText/ButtonFace, nên nhóm hiện tại
 *   chỉ còn khác nhóm thường ở chữ đậm; vòng 4 mới gạch chân
 *   Highlight cho nút đang mở (aria-expanded), nhóm hiện tại
 *   đang đóng chưa có dấu tương ứng.
 * - Gạch chân Highlight 3px cho đúng nút nhóm mang class viền
 *   xanh mẫu 3 như nút đang mở vòng 4; trên màn hình thường và
 *   prefers-contrast dấu xanh sẵn có giữ nguyên.
 * - Vòng 53 S5 cập nhật neo selector: vòng 52 S3 bỏ thuộc tính
 *   khai popup kiểu menu khỏi nút nhóm (chỉ còn aria-expanded +
 *   aria-controls) nên neo theo aria-expanded ghép class viền
 *   xanh; ý đồ gạch chân Highlight giữ nguyên.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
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

const ACTIVE_GROUP_FORCED =
  /nav button\[aria-expanded\]\[class\*='border-\[#003087\]'\]\s*\{\s*border-bottom: 3px solid Highlight;\s*\}/;

describe('mrqc vòng 52 S5 — nút nhóm menu hiện tại còn dấu ở forced-colors', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút nhóm chỉ phân biệt bằng class viền xanh, không aria-current', () => {
    /* Nhóm hiện tại: viền dưới xanh mẫu 3 + chữ đậm; nhóm thường:
       viền dưới trong suốt — cả hai cùng mang border-b-2. */
    expect(shell).toContain('const groupActive = g.items.some((i) => i.href === pathname);');
    expect(shell).toContain("? 'border-[#003087] font-bold text-[#003087]'");
    expect(shell).toContain(": 'border-transparent text-slate-800 hover:bg-slate-100 hover:text-[#003087]'");
    /* Nút nhóm mang aria-expanded (luôn render cả đóng lẫn mở),
       không aria-current như mục đơn nên quy tắc Highlight theo
       aria-current không phủ được nút này; thuộc tính khai popup
       kiểu menu đã bỏ ở vòng 52 S3. */
    expect(shell).toContain('aria-expanded={open}');
    expect(shell).not.toContain('aria-haspopup');
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/\[aria-current\]:not\(\[aria-current='false'\]\)/);
    /* Vòng 4 mới gạch chân Highlight cho nút đang mở. */
    expect(forced).toMatch(/\[aria-expanded='true'\]\s*\{\s*border-bottom: 3px solid Highlight;\s*\}/);
  });

  it('ở forced-colors nút nhóm hiện tại gạch chân Highlight như nút đang mở', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(ACTIVE_GROUP_FORCED);
    /* Chỉ ở forced-colors: chế độ thường và prefers-contrast dấu
       viền xanh sẵn có của component giữ nguyên. */
    expect(baseRegion).not.toMatch(ACTIVE_GROUP_FORCED);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(ACTIVE_GROUP_FORCED);
    expect(mediaBlock('@media print {')).not.toMatch(ACTIVE_GROUP_FORCED);
  });

  it('guard các vòng S5 trước giữ nguyên: thẻ tìm kiếm in vòng 51, thẻ lọc in vòng 50, viền hover vòng 49', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /div:has\(> label > input\[name='bllx-query'\]\)\s*\{\s*display: none !important;\s*\}/,
    );
    expect(print).toMatch(
      /div:has\(> label > input\[name='manage-client-query'\]\),\s*div:has\(> label > select\[name='manage-client-filter'\]\)\s*\{\s*display: none !important;\s*\}/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover:not\(:focus-visible\),\s*\[aria-current\]:not\(\[aria-current='false'\]\):hover:not\(:focus-visible\),\s*\[aria-pressed='true'\]:hover:not\(:focus-visible\),\s*\[aria-selected='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
  });
});
