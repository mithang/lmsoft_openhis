import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 50 S5 web-mrqc — thẻ lọc phía máy khách của ManageBrowse
 * in thành khung rỗng (mẫu 3 giữ nguyên, không màu mới):
 * - Khối tìm kiếm chính của ManageBrowse là form role=search nên
 *   khối in ẩn hẳn từ dot-320/vòng 6, nhưng thẻ lọc phía máy
 *   khách (clientSearchFields/clientFilter, hiện ở loại bệnh án,
 *   mẫu bệnh án, nhóm thông báo và hai tab thông báo) là div
 *   viền + đệm p-4 chứa duy nhất nhãn bọc ô tìm kiếm/ô chọn.
 * - Khi in, nhãn và ô nhập bị ẩn theo danh sách ẩn sẵn có
 *   (label:has(input/select), input, select) nhưng chính div
 *   không thuộc selector ẩn nào nên bản in còn một khung viền
 *   rỗng cao khoảng đệm hai phía phía trên bảng, không chữ nào
 *   giải thích khung đó là gì.
 * - Ẩn hẳn thẻ này khi in bằng selector :has theo tên trường
 *   thật của hai ô lọc như các quy tắc :has trong khối in đã
 *   dùng; trên màn hình thẻ lọc giữ nguyên ở mọi chế độ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const noticeTabs = readFileSync(resolve(__dirname, '../../src/components/NoticeTabs.tsx'), 'utf8');
const mauBenhAn = readFileSync(resolve(__dirname, '../../src/app/mau-benh-an/page.tsx'), 'utf8');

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

const CLIENT_FILTER_PRINT_HIDE =
  /div:has\(> label > input\[name='manage-client-query'\]\),\s*div:has\(> label > select\[name='manage-client-filter'\]\)\s*\{\s*display: none !important;\s*\}/;

describe('mrqc vòng 50 S5 — thẻ lọc phía máy khách không in thành khung rỗng', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: thẻ lọc là div viền đệm chứa duy nhất nhãn ô lọc, có trang thật dùng', () => {
    /* Thẻ lọc phía máy khách là div, không phải form như khối
       tìm kiếm chính, và chỉ chứa nhãn bọc hai ô lọc. */
    expect(manageBrowse).toContain('data-testid="manage-client-filter"');
    expect(manageBrowse).toContain(
      'className="mt-4 flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(manageBrowse).toContain('name="manage-client-query"');
    expect(manageBrowse).toContain('name="manage-client-filter"');
    /* Trang thật bật thẻ lọc: hai tab thông báo tìm phía máy
       khách, mẫu bệnh án thêm ô chọn lọc theo loại. */
    expect(noticeTabs).toContain("clientSearchFields={['Title', 'Content', 'SendFrom', 'Recipient']}");
    expect(mauBenhAn).toContain("clientFilter={{ field: 'Bllx'");
    /* Khối in đã ẩn nhãn/ô nhập của thẻ nhưng chưa ẩn chính div
       nên khung rỗng còn lại trên giấy. */
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/label:has\(input\)/);
    expect(print).toMatch(/label:has\(select\)/);
  });

  it('khi in ẩn hẳn thẻ lọc phía máy khách theo tên trường thật của hai ô lọc', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(CLIENT_FILTER_PRINT_HIDE);
    /* Chỉ khi in: trên màn hình thẻ lọc phải hiện ở chế độ
       thường, tương phản cao và forced-colors. */
    expect(baseRegion).not.toMatch(CLIENT_FILTER_PRINT_HIDE);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(CLIENT_FILTER_PRINT_HIDE);
    expect(mediaBlock('@media (forced-colors: active) {')).not.toMatch(CLIENT_FILTER_PRINT_HIDE);
  });

  it('guard các vòng S5 trước giữ nguyên: viền hover vòng 49, ô kiểm khóa vòng 48, nhãn tab in vòng 23', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover:not\(:focus-visible\),\s*\[aria-current\]:not\(\[aria-current='false'\]\):hover:not\(:focus-visible\),\s*\[aria-pressed='true'\]:hover:not\(:focus-visible\),\s*\[aria-selected='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;\s*outline-offset: 2px;\s*\}/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/\[role='tab'\]\[aria-selected='true'\]\s*\{/);
    expect(print).toMatch(/button\.rounded-full\[aria-pressed='true'\]\s*\{/);
  });
});
