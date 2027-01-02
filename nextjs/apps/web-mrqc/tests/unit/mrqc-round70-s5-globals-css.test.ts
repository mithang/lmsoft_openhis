import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 70 S5 web-mrqc — nhãn chọn đơn cursor-pointer có viền
 * hover/focus như năm nhãn ô kiểm còn lại (mẫu 3 giữ nguyên,
 * không màu mới):
 * - Nhãn chọn đơn trong ô bảng DonXinClient là nhãn bọc ô kiểm
 *   duy nhất mang class cursor-pointer (44x44px quanh ô kiểm
 *   20px, ô kiểm không bao giờ disabled/aria-disabled vì chỉ
 *   render khi đơn chọn được). Năm nhãn không cursor-pointer đã
 *   có viền cả dòng ở chế độ thường (vòng 69), prefers-contrast
 *   (vòng 59) và forced-colors (vòng 58), nhưng selector các
 *   vòng đó đều loại trừ nhãn này: ở chế độ thường và
 *   prefers-contrast rê chuột vào ô chọn chỉ có nền hover của
 *   hàng bảng, focus bàn phím chỉ sáng viền trên ô kiểm con;
 *   forced-colors mới có viền hover Highlight (vòng 11), chưa
 *   có viền focus cả nhãn.
 * - Thêm cùng cặp viền vẽ vào trong nhãn theo token xanh mẫu 3:
 *   hover 2px, focus ô kiểm con 3px ở chế độ thường và 4px ở
 *   prefers-contrast, focus Highlight 3px ở forced-colors và
 *   4px khi cả hai chế độ cùng bật như họ nhãn vòng 58/59.
 *   Selector hover giữ đúng dạng label.cursor-pointer:hover đã
 *   có ở forced-colors/hover-none/:active nên cùng độ ưu tiên
 *   và thứ tự khối quyết định: Highlight thắng xanh, máy chỉ
 *   chạm không dính viền hover, viền :active vòng 55 vẫn thắng
 *   lúc ngón tay đang giữ; bản in đã tắt outline label:hover và
 *   nhãn theo ô kiểm con focus-visible từ vòng 60.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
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

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const combined = mediaBlock(
  '@media (forced-colors: active) and (prefers-contrast: more) {',
);
const hoverNone = mediaBlock('@media (hover: none) {');

const HOVER = 'label.cursor-pointer:hover';
const FOCUS =
  "label.cursor-pointer:has(> input[type='checkbox']:focus-visible)";

describe('mrqc vòng 70 S5 — nhãn chọn đơn cursor-pointer có viền hover/focus', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    /* Không neo theo thuộc tính popup đã bị gỡ khỏi nút nhóm menu. */
    expect(code).not.toContain('aria-haspopup');
  });

  it('tiền đề thật: nhãn chọn đơn DonXin là nhãn cursor-pointer duy nhất, ô kiểm không khóa', () => {
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
    /* Ô kiểm con chỉ render khi đơn chọn được, không mang
       disabled/aria-disabled nên selector trần không sáng viền
       cho dòng khóa như họ nhãn vòng 57–59 phải loại trừ. */
    const labelAt = donXin.indexOf('cursor-pointer">');
    const inputBlock = donXin.slice(labelAt, donXin.indexOf('/>', labelAt));
    expect(inputBlock).toContain('type="checkbox"');
    expect(inputBlock).not.toContain('disabled');
    expect(inputBlock).not.toContain('aria-disabled');
    expect(inputBlock).not.toContain('hover:');
  });

  it('viền hover 2px và focus 3px xanh mẫu 3 ngoài khối media, focus đứng sau hover', () => {
    const hoverRule = `${HOVER} {\n  outline: 2px solid var(--his-mau3-blue);\n  outline-offset: -2px;\n}`;
    const focusRule = `${FOCUS} {\n  outline: 3px solid var(--his-mau3-blue);\n  outline-offset: -3px;\n}`;
    expect(code).toContain(hoverRule);
    expect(code).toContain(focusRule);
    /* Ngoài khối media và trước khối tương phản để các khối đó
       thắng ở cùng độ ưu tiên; focus sau hover để lúc vừa focus
       vừa rê chuột viền focus thắng như vòng 58/59/69. */
    expect(code.indexOf(hoverRule)).toBeLessThan(code.indexOf('@media (prefers-contrast: more)'));
    expect(code.indexOf(focusRule)).toBeLessThan(code.indexOf('@media (prefers-contrast: more)'));
    expect(code.indexOf(hoverRule)).toBeLessThan(code.indexOf(focusRule));
  });

  it('prefers-contrast giữ hover 2px và focus 4px, forced-colors focus Highlight', () => {
    expect(contrast).toContain(
      `${HOVER} {\n    outline: 2px solid var(--his-mau3-blue);\n    outline-offset: -2px;\n  }`,
    );
    expect(contrast).toContain(
      `${FOCUS} {\n    outline: 4px solid var(--his-mau3-blue);\n    outline-offset: -4px;\n  }`,
    );
    /* Hover Highlight vòng 11 giữ nguyên, focus thêm cùng dạng. */
    expect(forced).toContain(`${HOVER} {\n    outline: 2px solid Highlight;`);
    expect(forced).toContain(
      `${FOCUS} {\n    outline: 3px solid Highlight;\n    outline-offset: -3px;\n  }`,
    );
    /* Cả hai chế độ cùng bật thì viền focus dày 4px như họ nhãn
       vòng 58, không bị shorthand 3px của forced-colors thu mỏng. */
    expect(combined).toContain(
      `${FOCUS} {\n    outline-width: 4px;\n    outline-offset: -4px;\n  }`,
    );
  });

  it('máy chỉ chạm không dính viền hover, viền active và bản in giữ nguyên', () => {
    /* Cùng selector, khối hover-none đứng sau mọi quy tắc hover
       ở trên nên tắt dính; :active đứng sau outline: none trong
       cùng khối nên lúc ngón tay đang giữ viền chạm vẫn hiện. */
    expect(hoverNone).toMatch(/label\.cursor-pointer:hover \{\s*outline: none;/);
    expect(hoverNone).toMatch(
      /label\.cursor-pointer:active \{\s*outline: 2px solid currentColor;/,
    );
    expect(code.indexOf('@media (hover: none) {')).toBeGreaterThan(
      code.indexOf('@media (prefers-contrast: more)'),
    );
    expect(print).toMatch(/label:hover,\s*label:has\(> input\[type='checkbox'\]:focus-visible\) \{/);
    expect(print).toContain('outline: none !important;');
  });
});
