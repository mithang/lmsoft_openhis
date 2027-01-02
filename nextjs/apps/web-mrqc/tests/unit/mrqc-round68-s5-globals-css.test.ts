import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 68 S5 web-mrqc — summary chưa có dấu hiệu hover ở chế
 * độ thường (mẫu 3 giữ nguyên, không màu mới):
 * - Ba summary thật trong src (menu hệ thống của Shell, danh
 *   mục hạng mục của DonXinClient, nút khoa/tổ chức của cây
 *   chọn người dùng UserSelectorClient) đều cursor-pointer,
 *   cao 44px, bấm mở/đóng được nhưng không chỗ nào mang
 *   utility hover: nên rê chuột thật vào không đổi gì cả,
 *   khác mục menu/hàng bảng/nút/liên kết của portal đều có
 *   nền hoặc chữ hover. Tệp này mới cho summary viền hover
 *   Highlight ở forced-colors và gạch chân thường trực ở
 *   prefers-contrast, chế độ thường vẫn trống.
 * - Thêm nền hover xám token header-grey mẫu 3, cùng sắc
 *   hover:bg-slate-100 đã nhuộm của mục menu/hàng bảng;
 *   chữ summary xanh mẫu 3 hoặc chữ chính trên nền đó vẫn
 *   đạt tương phản như mục menu đang hover.
 * - Máy chỉ chạm: nền hover không dính sau chạm như các
 *   utility hover vòng 15, trung hòa trong khối hover-none
 *   (viền :active vòng 55 vẫn là dấu hiệu lúc ngón tay giữ).
 * - Bản in: summary trong main in như tiêu đề (vòng 26/40),
 *   chuột đang đậu trên summary lúc bấm in không mang vệt
 *   xám lên giấy như liên kết/nút/hàng bảng vòng 63; summary
 *   menu hệ thống ngoài main đã ẩn hẳn khi in từ vòng 3.
 *   Forced-colors giữ viền Highlight vòng 10 vì hệ thống tự
 *   ép nền về Canvas, prefers-contrast giữ gạch chân sẵn có.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const userSelector = readFileSync(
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

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const hoverNone = mediaBlock('@media (hover: none) {');

describe('mrqc vòng 68 S5 — summary có nền hover xám mẫu 3 ở chế độ thường', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    expect(code).toContain('--his-mau3-header-grey: #e8edee;');
  });

  it('tiền đề thật: ba summary bấm được, không summary nào tự đặt hover', () => {
    expect(shell).toContain(
      '<summary className="min-h-[44px] min-w-0 max-w-full cursor-pointer break-words [overflow-wrap:anywhere] py-2 text-sm font-semibold text-[#003087]',
    );
    expect(donXin).toContain(
      '<summary ref={itemDetailsSummaryRef} className="min-h-[44px] cursor-pointer font-semibold text-[#003087]',
    );
    expect(userSelector).toContain(
      '<summary className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md',
    );
    for (const src of [shell, donXin, userSelector]) {
      expect(src.match(/<summary/g)).toHaveLength(1);
      /* Dòng summary không mang utility hover: nào. */
      const summaryLine = src.split('\n').find((line) => line.includes('<summary')) ?? '';
      expect(summaryLine).not.toContain('hover:');
    }
  });

  it('nền hover summary đúng một quy tắc ngoài khối media, trước khối tương phản', () => {
    expect(code).toMatch(
      /(^|\n)summary:hover \{\s*background-color: var\(--his-mau3-header-grey\);\s*\}/,
    );
    expect(code.indexOf('summary:hover {\n  background-color: var(--his-mau3-header-grey);')).toBeLessThan(
      code.indexOf('@media (prefers-contrast: more)'),
    );
    /* Ba chỗ summary:hover cũ (forced-colors, hover-none tắt
       viền, bản in tắt viền) cộng quy tắc mới và hai bản
       trung hòa dưới đây là sáu, không sao thừa. */
    expect(code.match(/summary:hover/g)).toHaveLength(6);
  });

  it('máy chỉ chạm không dính nền hover, bản in không mang vệt xám của summary trong main', () => {
    expect(hoverNone).toMatch(/summary:hover \{\s*background-color: transparent;\s*\}/);
    expect(print).toMatch(
      /main summary:hover \{\s*background-color: transparent !important;\s*\}/,
    );
    /* Viền :active lúc chạm và tắt viền hover khi in giữ nguyên. */
    expect(hoverNone).toMatch(/summary:not\(:focus-visible\):active,/);
    expect(print).toMatch(/a:hover,\s*button:hover,\s*summary:hover,\s*tr:hover,\s*label:hover,/);
  });

  it('forced-colors và prefers-contrast giữ dấu hiệu summary sẵn có, không thêm nền', () => {
    expect(forced).toMatch(
      /a:hover,\s*button:hover,\s*summary:hover \{\s*outline: 2px solid Highlight;/,
    );
    expect(forced).not.toContain('his-mau3-header-grey');
    expect(contrast).toMatch(/summary \{\s*text-decoration: underline;/);
    expect(contrast).not.toMatch(/summary:hover/);
  });
});
