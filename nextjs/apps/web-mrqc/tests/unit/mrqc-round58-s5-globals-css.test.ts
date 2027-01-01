import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 58 S5 web-mrqc — residual vòng 57 ở forced-colors
 * (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 57 phủ viền :active khi chạm cho 5 chỗ nhãn bọc ô kiểm
 *   không mang class cursor-pointer (3 nhãn tùy chọn và nhãn
 *   người dùng trong cây của UserSelectorClient, nhãn vai trò
 *   của UserDetailClient), nhưng ở forced-colors viền hover
 *   Highlight vòng 11 chỉ tới label.cursor-pointer (nhãn chọn
 *   đơn DonXinClient) và viền focus Highlight chỉ nằm trên ô
 *   kiểm con 20px, cả dòng 44px bấm được không có dấu hiệu
 *   hover/focus như nhãn DonXin.
 * - Thêm đúng các nhãn đó vào quy tắc hover vòng 11 trong khối
 *   forced-colors và một quy tắc focus theo ô kiểm con
 *   :focus-visible, cùng selector loại trừ nhãn cursor-pointer
 *   và ô khóa aria-disabled/disabled như vòng 57; ô khóa
 *   aria-disabled vẫn Tab tới được nên giữ viền focus của chính
 *   ô kiểm, chỉ nhãn không sáng như dòng bấm được.
 * - Máy chỉ chạm: selector hover mới cũng phải vào danh sách tắt
 *   viền hover dính vòng 15 trong khối hover-none (đứng sau khối
 *   forced-colors, cùng độ ưu tiên nên thắng), và đứng trước
 *   quy tắc :active vòng 57 để lúc ngón tay đang giữ viền chạm
 *   vẫn thắng. Cả hai chế độ forced-colors + prefers-contrast
 *   cùng bật thì viền focus nhãn dày 4px như viền focus vòng 9.
 * - Không đụng quy tắc nút nhóm menu vòng 52/53.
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
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');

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
const forced = mediaBlock('@media (forced-colors: active) {');
const forcedContrast = mediaBlock('@media (forced-colors: active) and (prefers-contrast: more) {');
const hoverNone = mediaBlock('@media (hover: none) {');

const LABEL =
  "label:not(.cursor-pointer):has(> input[type='checkbox']:not([aria-disabled='true']):not(:disabled))";
const LABEL_HOVER_RULE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):hover,\s*tr\.cursor-pointer:hover,\s*label\.cursor-pointer:hover\s*\{\s*outline: 2px solid Highlight;\s*outline-offset: -2px;\s*\}/;
const LABEL_FOCUS_RULE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\):focus-visible\)\s*\{\s*outline: 3px solid Highlight;\s*outline-offset: -3px;\s*\}/;
const LABEL_FOCUS_CONTRAST_RULE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\):focus-visible\)\s*\{\s*outline-width: 4px;\s*outline-offset: -4px;\s*\}/;
const LABEL_HOVER_NONE_RULE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):hover,\s*a:hover,\s*button:hover,\s*summary:hover,\s*tr\.cursor-pointer:hover,\s*label\.cursor-pointer:hover\s*\{\s*outline: none;\s*\}/;

describe('mrqc vòng 58 S5 — nhãn ô kiểm không cursor-pointer có viền hover/focus Highlight ở forced-colors', () => {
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

  it('tiền đề thật trong src: năm chỗ nhãn ô kiểm không cursor-pointer, ô vai trò khóa bằng aria-disabled', () => {
    expect(
      userSelector.match(/<label className="flex min-h-\[44px\] items-center gap-2 text-sm text-slate-800">/g),
    ).toHaveLength(3);
    expect(userSelector).toContain('<label className="flex min-h-[44px] items-center gap-2">');
    expect(userDetail).toContain(
      "<label className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 break-words [overflow-wrap:anywhere] text-sm text-slate-800${saving || confirming ? ' cursor-not-allowed' : ''}`}>",
    );
    expect(userDetail).toContain('aria-disabled={saving || confirming || undefined}');
    /* Nhãn chọn đơn DonXinClient đã có viền hover từ vòng 11. */
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
  });

  it('hover Highlight phủ đúng các nhãn đó trong khối forced-colors, cùng quy tắc vòng 11', () => {
    expect(forced).toMatch(LABEL_HOVER_RULE);
    /* Không nhân đôi khai báo viền hover Highlight vòng 10/11. */
    expect(code.match(/outline: 2px solid Highlight;/g)).toHaveLength(2);
    /* Selector hover chỉ ở forced-colors và bản tắt hover dính,
       không rò sang chế độ thường/tương phản/in ấn. */
    expect(baseRegion).not.toContain(`${LABEL}:hover`);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toContain(`${LABEL}:hover`);
    expect(mediaBlock('@media print {')).not.toContain(`${LABEL}:hover`);
  });

  it('focus Highlight phủ cả dòng nhãn khi ô kiểm con focus-visible, dày 4px khi kèm prefers-contrast', () => {
    expect(forced).toMatch(LABEL_FOCUS_RULE);
    /* Đứng sau quy tắc hover để lúc vừa focus vừa rê chuột viền
       focus 3px thắng viền hover 2px. */
    expect(forced.indexOf(`${LABEL.replace(/\)$/, ':focus-visible)')}`)).toBeGreaterThan(
      forced.indexOf(`${LABEL}:hover`),
    );
    expect(forcedContrast).toMatch(LABEL_FOCUS_CONTRAST_RULE);
    /* Viền focus của chính ô kiểm con giữ nguyên. */
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{\s*outline: 3px solid Highlight;\s*outline-offset: 2px;\s*\}/,
    );
    expect(baseRegion).not.toContain(':focus-visible)');
    expect(mediaBlock('@media print {')).not.toContain(`${LABEL.replace(/\)$/, ':focus-visible)')}`);
  });

  it('máy chỉ chạm không dính viền hover mới, viền :active vòng 57 vẫn thắng lúc đang giữ', () => {
    expect(hoverNone).toMatch(LABEL_HOVER_NONE_RULE);
    expect(hoverNone.indexOf(`${LABEL}:hover`)).toBeLessThan(
      hoverNone.indexOf(`${LABEL}:active`),
    );
    expect(hoverNone).toMatch(
      /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):active,\s*a:not\(:focus-visible\):active,[\s\S]*?label\.cursor-pointer:active\s*\{\s*outline: 2px solid currentColor;\s*outline-offset: -2px;\s*\}/,
    );
    /* Năm chỗ khai selector nhãn: hover + focus ở forced-colors,
       focus ở khối kết hợp, tắt hover dính + :active ở hover-none. */
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(5);
  });

  it('guard vòng 52/53 và vòng 40 giữ nguyên', () => {
    expect(forced).toMatch(
      /nav button\[aria-expanded\]\[class\*='border-\[#003087\]'\]\s*\{\s*border-bottom: 3px solid Highlight;\s*\}/,
    );
    expect(code.match(/nav button\[aria-expanded\]\[class\*='border-\[#003087\]'\]/g)).toHaveLength(1);
    expect(baseRegion).toMatch(
      /label:has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\)\)\s*\{\s*cursor: pointer;\s*\}/,
    );
  });
});
