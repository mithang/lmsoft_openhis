import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 53 S5 web-mrqc — sửa neo selector forced-colors vòng 52
 * sau khi vòng 52 S3 bỏ thuộc tính khai popup kiểu menu khỏi nút
 * nhóm menu của Shell (mẫu 3 giữ nguyên, không màu mới):
 * - Danh mục thả xuống của Shell là danh sách liên kết điều
 *   hướng thường (mẫu disclosure navigation), nút nhóm chỉ còn
 *   aria-expanded + aria-controls; selector vòng 52 neo theo
 *   thuộc tính popup cũ không còn khớp phần tử nào nên nhóm
 *   đang chứa trang hiện tại lại mất dấu ở forced-colors.
 * - Neo mới dùng đúng thuộc tính thật nút nhóm đang mang:
 *   aria-expanded luôn render ở cả trạng thái đóng lẫn mở, ghép
 *   đoạn tên class viền xanh mẫu 3 chỉ nhóm hiện tại mới có
 *   (nhóm thường viền trong suốt). Nhóm đang mở trùng gạch chân
 *   Highlight của quy tắc aria-expanded vòng 4 nên không đổi
 *   hiển thị; nhóm hiện tại đang đóng lấy lại dấu như vòng 52.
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

describe('mrqc vòng 53 S5 — neo selector nhóm menu theo aria-expanded thật', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    /* Token mẫu 3 giữ nguyên. */
    expect(code).toContain('--his-mau3-blue: #003087;');
    expect(code).toContain('--his-mau3-surface: #ffffff;');
  });

  it('tiền đề thật trong src: nút nhóm mang aria-expanded + class viền xanh khi là nhóm hiện tại', () => {
    expect(shell).toContain('const groupActive = g.items.some((i) => i.href === pathname);');
    /* aria-expanded luôn render (đóng là false, mở là true) nên
       neo [aria-expanded] khớp nút nhóm ở cả hai trạng thái. */
    expect(shell).toContain('aria-expanded={open}');
    expect(shell).toContain('aria-controls={open ? g.slug : undefined}');
    /* Nhóm hiện tại: viền xanh mẫu 3; nhóm thường: viền trong
       suốt — đoạn tên class trong selector chỉ khớp nhóm hiện
       tại, không khớp nhóm thường. */
    expect(shell).toContain("? 'border-[#003087] font-bold text-[#003087]'");
    expect(shell).toContain(": 'border-transparent text-slate-800 hover:bg-slate-100 hover:text-[#003087]'");
    /* Thuộc tính khai popup kiểu menu đã bỏ hẳn khỏi Shell ở
       vòng 52 S3 nên selector cũ không còn phần tử để khớp. */
    expect(shell).not.toContain('aria-haspopup');
  });

  it('globals.css không còn aria-haspopup và selector mới gạch chân Highlight ở forced-colors', () => {
    /* Khẳng định trên toàn tệp, kể cả chú thích. */
    expect(css).not.toContain('aria-haspopup');
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(ACTIVE_GROUP_FORCED);
    /* Quy tắc nút đang mở vòng 4 giữ nguyên bên cạnh neo mới. */
    expect(forced).toMatch(
      /\[aria-expanded='true'\]\s*\{\s*border-bottom: 3px solid Highlight;\s*\}/,
    );
    /* Chỉ ở forced-colors: chế độ thường, prefers-contrast và in
       ấn dấu viền xanh sẵn có của component giữ nguyên. */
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
