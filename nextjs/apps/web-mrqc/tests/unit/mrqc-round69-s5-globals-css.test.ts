import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 69 S5 web-mrqc — nhãn ô kiểm có viền hover/focus ở chế
 * độ thường (mẫu 3 giữ nguyên, không màu mới):
 * - Năm chỗ nhãn bọc ô kiểm không mang class cursor-pointer
 *   (ba nhãn tùy chọn và nhãn người dùng trong cây của
 *   UserSelectorClient, nhãn vai trò của UserDetailClient) cả
 *   dòng 44px bấm được và vòng 40 đã cho con trỏ pointer, nhưng
 *   ở chế độ thường rê chuột vào dòng không đổi gì và focus bàn
 *   phím chỉ sáng viền trên ô kiểm con 20px; viền cả dòng mới
 *   có ở prefers-contrast (vòng 59) và forced-colors (vòng 58),
 *   viền :active lúc chạm ở vòng 57.
 * - Thêm cùng cặp viền vẽ vào trong nhãn theo token xanh mẫu 3
 *   ở chế độ thường: hover 2px, focus ô kiểm con 3px như bề dày
 *   focus thường vòng 12; cùng selector loại trừ nhãn
 *   cursor-pointer (ô chọn đơn DonXinClient) và ô khóa
 *   aria-disabled/disabled như vòng 57–59.
 * - Hai khối tương phản đứng sau với cùng selector nên
 *   prefers-contrast giữ viền 4px, forced-colors giữ Highlight
 *   và khối kết hợp hai chế độ giữ nguyên; máy chỉ chạm đã có
 *   tắt viền hover dính sau chạm và viền :active vòng 57 trong
 *   khối hover-none đứng sau; bản in đã tắt outline label:hover
 *   và nhãn theo ô kiểm con focus-visible từ vòng 60.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const userSelector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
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

const HOVER =
  "label:not(.cursor-pointer):has(> input[type='checkbox']:not([aria-disabled='true']):not(:disabled)):hover";
const FOCUS =
  "label:not(.cursor-pointer):has(> input[type='checkbox']:not([aria-disabled='true']):not(:disabled):focus-visible)";

describe('mrqc vòng 69 S5 — nhãn ô kiểm có viền hover/focus ở chế độ thường', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
  });

  it('tiền đề thật: năm chỗ nhãn ô kiểm 44px không cursor-pointer, không tự đặt hover', () => {
    /* Ba nhãn tùy chọn + nhãn người dùng trong cây, cùng một
       class dòng 44px; nhãn vai trò có thêm cursor-not-allowed
       khi đang lưu/xác nhận. */
    expect(
      userSelector.match(/<label className="flex min-h-\[44px\] items-center gap-2/g),
    ).toHaveLength(4);
    expect(userDetail).toContain(
      "<label className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 break-words [overflow-wrap:anywhere] text-sm text-slate-800${saving || confirming ? ' cursor-not-allowed' : ''}`}>",
    );
    for (const src of [userSelector, userDetail]) {
      for (const line of src.split('\n').filter((l) => l.includes('<label'))) {
        expect(line).not.toContain('cursor-pointer');
        expect(line).not.toContain('hover:');
      }
    }
    /* Con trỏ pointer vòng 40 cho nhãn bọc ô kiểm vẫn còn. */
    expect(code).toMatch(
      /label:has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\)\) \{\s*cursor: pointer;/,
    );
  });

  it('viền hover 2px và focus 3px xanh mẫu 3 ngoài khối media, focus đứng sau hover', () => {
    const hoverRule = `${HOVER} {\n  outline: 2px solid var(--his-mau3-blue);\n  outline-offset: -2px;\n}`;
    const focusRule = `${FOCUS} {\n  outline: 3px solid var(--his-mau3-blue);\n  outline-offset: -3px;\n}`;
    expect(code).toContain(hoverRule);
    expect(code).toContain(focusRule);
    /* Ngoài khối media và trước khối tương phản để hai khối đó
       thắng ở cùng độ ưu tiên; focus sau hover để lúc vừa focus
       vừa rê chuột viền focus thắng như vòng 58/59. */
    expect(code.indexOf(hoverRule)).toBeLessThan(code.indexOf('@media (prefers-contrast: more)'));
    expect(code.indexOf(focusRule)).toBeLessThan(code.indexOf('@media (prefers-contrast: more)'));
    expect(code.indexOf(hoverRule)).toBeLessThan(code.indexOf(focusRule));
    /* Hover: chế độ thường + prefers-contrast + forced-colors +
       hover-none tắt dính là bốn; focus: chế độ thường + hai
       khối tương phản + khối kết hợp là bốn, không sao thừa. */
    expect(code.split(HOVER)).toHaveLength(5);
    expect(code.split(FOCUS)).toHaveLength(5);
  });

  it('prefers-contrast và forced-colors giữ viền nhãn sẵn có của vòng 58/59', () => {
    expect(contrast).toContain(
      `${HOVER} {\n    outline: 2px solid var(--his-mau3-blue);\n    outline-offset: -2px;\n  }`,
    );
    expect(contrast).toContain(
      `${FOCUS} {\n    outline: 4px solid var(--his-mau3-blue);\n    outline-offset: -4px;\n  }`,
    );
    expect(forced).toContain(
      `${HOVER},\n  tr.cursor-pointer:hover,\n  label.cursor-pointer:hover {\n    outline: 2px solid Highlight;`,
    );
    expect(forced).toContain(
      `${FOCUS} {\n    outline: 3px solid Highlight;\n    outline-offset: -3px;\n  }`,
    );
  });

  it('máy chỉ chạm không dính viền hover, viền active và bản in giữ nguyên', () => {
    expect(hoverNone).toContain(`${HOVER},`);
    expect(hoverNone).toMatch(/label\.cursor-pointer:hover \{\s*outline: none;/);
    expect(hoverNone).toMatch(
      /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):active,/,
    );
    /* Khối hover-none đứng sau quy tắc chế độ thường nên tắt
       dính và viền :active cùng thắng ở hòa độ ưu tiên. */
    expect(code.indexOf('@media (hover: none) {')).toBeGreaterThan(code.indexOf(HOVER));
    expect(print).toMatch(/label:hover,\s*label:has\(> input\[type='checkbox'\]:focus-visible\) \{/);
    expect(print).toContain('outline: none !important;');
  });
});
