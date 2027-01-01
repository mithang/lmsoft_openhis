import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 15 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), một họ duy nhất:
 * hover dính trên thiết bị không hover được. Tailwind 3 trong
 * portal không bật hoverOnlyWhenSupported (tailwind.config.ts và
 * preset design-tokens đều không có future.hoverOnlyWhenSupported)
 * nên utility hover: biên dịch thành :hover trần, không bọc
 * @media (hover: hover). Trên máy chỉ chạm, chạm một mục rồi nhấc
 * tay thì :hover vẫn dính tới lần chạm kế tiếp: mục menu thả
 * xuống chưa chọn của Shell giữ nền xám + chữ xanh gần như mục
 * đang chọn (chỉ thiếu đậm), hàng bảng SysConfigClient/AppTable
 * giữ nền xám như hàng đang chọn, nút phụ giữ nền xám, liên kết
 * và nút chính giữ sắc hover đậm hơn. Các khối hover: none vòng
 * 2/11 chỉ nâng cỡ chữ ô nhập chống iOS phóng to, không chạm tới
 * các utility hover này. Khối mới trung hòa đúng các utility
 * hover thật sự render (đếm trên nền aa18e5ebc: hover:bg-slate-100
 * 16 chỗ trong src + nút phụ AppButton của ui-web,
 * hover:bg-slate-50 ở hàng AppTable, hover:text sắc đậm 7 chỗ,
 * hover:bg sắc đậm 4 chỗ, hover:text-[#003087] 3 chỗ ở Shell)
 * về đúng nền/chữ gốc của từng nhóm; nút chính AppButton dùng
 * hover:bg-teal-800 đã được nhuộm về cùng xanh nền nên không cần.
 * Viền hover Highlight của forced-colors vòng 10/11 cũng dính
 * sau chạm trên máy Windows cảm ứng nên tắt trong cùng khối,
 * viền focus-visible (độ ưu tiên 0,2,0) vẫn thắng outline: none
 * ở đây (0,1,1) nên focus bàn phím không mất.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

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

/* Dấu ngoặc mở phân biệt khối mới với khối vòng 2
   (hover: none) and (pointer: coarse) đã có. */
const NO_HOVER = '@media (hover: none) {';

describe('mrqc vòng 15 S5 — hover không dính trên thiết bị không hover được', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề còn nguyên: khối iOS phóng to vòng 2/11 và viền hover forced-colors vòng 10', () => {
    expect(code).toContain('@media (hover: none) and (pointer: coarse)');
    expect(code).toContain('@media (hover: hover) and (any-pointer: coarse)');
    const forced = mediaBlock('@media (forced-colors: active)');
    expect(forced).toContain('a:hover');
    expect(forced).toContain('outline: 2px solid Highlight');
  });

  it('nền hover xám trả về nền gốc: trong suốt, riêng nền trắng giữ trắng', () => {
    const block = mediaBlock(NO_HOVER);
    expect(block, 'thiếu khối hover: none').not.toBe('');
    /* Cùng độ ưu tiên 0,2,0 với utility và quy tắc nhuộm vòng 1,
       đứng sau cả hai nên thắng ở hòa độ ưu tiên. */
    expect(block).toContain('.hover\\:bg-slate-100:hover');
    expect(block).toContain('.hover\\:bg-slate-50:hover');
    expect(block).toContain('background-color: transparent');
    /* Thẻ chưa chọn NoticeTabs và nút phụ AppButton có bg-white
       gốc: selector ghép 0,3,0 giữ nền trắng thay vì trong suốt. */
    expect(block).toContain('.bg-white.hover\\:bg-slate-100:hover');
    expect(block).toContain('background-color: var(--his-mau3-surface)');
  });

  it('chữ và nền sắc hover đậm trả về xanh mẫu 3, chữ menu trả về chữ chính', () => {
    const block = mediaBlock(NO_HOVER);
    /* Selector theo đoạn mã trong tên class (như vòng 11) để không
       đưa mã màu ngoài bảng mẫu 3 vào CSS; hai thuộc tính ghép
       0,3,0 thắng utility hover 0,2,0. */
    expect(block).toContain("[class*='hover:text-'][class*='00215C']:hover");
    expect(block).toContain("[class*='hover:bg-'][class*='00215C']:hover");
    expect(block).toContain('color: var(--his-mau3-blue)');
    expect(block).toContain('background-color: var(--his-mau3-blue)');
    /* Mục menu chưa chọn gốc text-slate-800 đã nhuộm về chữ chính. */
    expect(block).toContain('.hover\\:text-\\[\\#003087\\]:hover');
    expect(block).toContain('color: var(--his-mau3-text)');
  });

  it('viền hover forced-colors không dính sau chạm, focus-visible vẫn thắng', () => {
    const block = mediaBlock(NO_HOVER);
    expect(block).toContain('a:hover');
    expect(block).toContain('button:hover');
    expect(block).toContain('summary:hover');
    expect(block).toContain('tr.cursor-pointer:hover');
    expect(block).toContain('label.cursor-pointer:hover');
    expect(block).toContain('outline: none');
    /* Khối mới đứng sau khối forced-colors để thắng ở cùng độ ưu
       tiên 0,1,1, và chỉ có một khối hover: none trần. */
    expect(code.indexOf(NO_HOVER)).toBeGreaterThan(
      code.indexOf('@media (forced-colors: active)'),
    );
    expect(code.split(NO_HOVER).length - 1).toBe(1);
  });
});
