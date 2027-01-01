import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 51 S5 web-mrqc — thẻ tìm kiếm của BllxTree in thành khung
 * rỗng (mẫu 3 giữ nguyên, không màu mới):
 * - Mọi thẻ tìm kiếm anh em đều là form role=search nên khối in
 *   ẩn hẳn từ dot-320/vòng 6, thẻ lọc phía máy khách của
 *   ManageBrowse đã ẩn riêng ở vòng 50, nhưng thẻ tìm kiếm của
 *   BllxTree (trang cây loại mẫu bệnh án) là div viền + đệm p-4
 *   chứa nhãn bọc ô tìm kiếm bllx-query và nút mở/thu gọn tất cả.
 * - Khi in, nhãn/ô nhập/nút bị ẩn theo danh sách ẩn sẵn có nhưng
 *   chính div không thuộc selector ẩn nào nên bản in còn một
 *   khung viền rỗng phía trên dòng đếm và cây; dòng gợi ý khi
 *   đang tìm chỉ nói về nút mở/thu gọn nên cũng không cần trên
 *   giấy, dòng đếm đã nêu từ khóa.
 * - Ẩn hẳn thẻ này khi in bằng selector :has theo tên trường
 *   thật của ô tìm kiếm như quy tắc vòng 50; trên màn hình thẻ
 *   tìm kiếm giữ nguyên ở mọi chế độ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const bllxTree = readFileSync(resolve(__dirname, '../../src/components/BllxTree.tsx'), 'utf8');
const bllxPage = readFileSync(
  resolve(__dirname, '../../src/app/cay-loai-mau-benh-an/page.tsx'),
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

const BLLX_SEARCH_PRINT_HIDE =
  /div:has\(> label > input\[name='bllx-query'\]\)\s*\{\s*display: none !important;\s*\}/;

describe('mrqc vòng 51 S5 — thẻ tìm kiếm BllxTree không in thành khung rỗng', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: thẻ tìm kiếm là div viền đệm, không phải form role=search, có trang thật dùng', () => {
    /* Thẻ tìm kiếm là div viền + đệm p-4 chứa nhãn bọc ô tìm
       kiếm và nút mở/thu gọn, không mang role=search như các
       thẻ tìm kiếm anh em nên khối in chưa ẩn được chính thẻ. */
    expect(bllxTree).toContain(
      'className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(bllxTree).toContain('name="bllx-query"');
    expect(bllxTree).toContain("{allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}");
    expect(bllxTree).not.toContain('role="search"');
    /* Trang cây loại mẫu bệnh án thật render BllxTree. */
    expect(bllxPage).toContain('<BllxTree />');
    /* Khối in đã ẩn nhãn/ô nhập/nút của thẻ nhưng chưa ẩn chính
       div nên khung rỗng còn lại trên giấy. */
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/label:has\(input\)/);
    expect(print).toMatch(/\[role='search'\]/);
  });

  it('khi in ẩn hẳn thẻ tìm kiếm BllxTree theo tên trường thật của ô tìm kiếm', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(BLLX_SEARCH_PRINT_HIDE);
    /* Chỉ khi in: trên màn hình thẻ tìm kiếm phải hiện ở chế độ
       thường, tương phản cao và forced-colors. */
    expect(baseRegion).not.toMatch(BLLX_SEARCH_PRINT_HIDE);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(BLLX_SEARCH_PRINT_HIDE);
    expect(mediaBlock('@media (forced-colors: active) {')).not.toMatch(BLLX_SEARCH_PRINT_HIDE);
  });

  it('guard các vòng S5 trước giữ nguyên: thẻ lọc in vòng 50, viền hover vòng 49, ô kiểm khóa vòng 48', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /div:has\(> label > input\[name='manage-client-query'\]\),\s*div:has\(> label > select\[name='manage-client-filter'\]\)\s*\{\s*display: none !important;\s*\}/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover:not\(:focus-visible\),\s*\[aria-current\]:not\(\[aria-current='false'\]\):hover:not\(:focus-visible\),\s*\[aria-pressed='true'\]:hover:not\(:focus-visible\),\s*\[aria-selected='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;\s*outline-offset: 2px;\s*\}/,
    );
  });
});
