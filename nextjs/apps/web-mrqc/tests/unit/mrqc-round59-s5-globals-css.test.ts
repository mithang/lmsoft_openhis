import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 59 S5 web-mrqc — residual vòng 58 ở prefers-contrast
 * (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 58 phủ viền hover/focus Highlight cho năm chỗ nhãn bọc
 *   ô kiểm không mang class cursor-pointer (ba nhãn tùy chọn và
 *   nhãn người dùng trong cây của UserSelectorClient, nhãn vai
 *   trò của UserDetailClient) ở forced-colors, vòng 57 phủ viền
 *   :active khi chạm, nhưng ở prefers-contrast more các nhãn đó
 *   vẫn không có dấu hiệu nào: nhãn không mang utility hover nền
 *   như nút/liên kết nên rê chuột vào cả dòng 44px bấm được
 *   không đổi gì, focus bàn phím chỉ sáng viền 4px trên ô kiểm
 *   con 20px trong khi cả dòng là đích bấm.
 * - Thêm vào khối prefers-contrast viền hover 2px và viền focus
 *   4px vẽ vào trong nhãn theo token xanh mẫu 3 sẵn có, cùng
 *   selector loại trừ nhãn cursor-pointer và ô khóa
 *   aria-disabled/disabled như vòng 57/58; ô khóa aria-disabled
 *   vẫn Tab tới được nên giữ viền focus của chính ô kiểm, chỉ
 *   nhãn không sáng như dòng bấm được.
 * - Cascade: khối forced-colors đứng sau khối prefers-contrast
 *   với cùng selector nên khi cả hai cùng bật viền Highlight
 *   vòng 58 vẫn thắng xanh mẫu 3; khối hover-none vòng 15/58
 *   đứng sau cả hai nên máy chỉ chạm không dính viền hover mới,
 *   viền :active vòng 57 vẫn thắng lúc ngón tay đang giữ.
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
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const forced = mediaBlock('@media (forced-colors: active) {');
const hoverNone = mediaBlock('@media (hover: none) {');

const LABEL =
  "label:not(.cursor-pointer):has(> input[type='checkbox']:not([aria-disabled='true']):not(:disabled))";
const LABEL_FOCUS = `${LABEL.replace(/\)$/, ':focus-visible)')}`;
const LABEL_HOVER_CONTRAST_RULE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):hover\s*\{\s*outline: 2px solid var\(--his-mau3-blue\);\s*outline-offset: -2px;\s*\}/;
const LABEL_FOCUS_CONTRAST_RULE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\):focus-visible\)\s*\{\s*outline: 4px solid var\(--his-mau3-blue\);\s*outline-offset: -4px;\s*\}/;

describe('mrqc vòng 59 S5 — nhãn ô kiểm không cursor-pointer có viền hover/focus ở prefers-contrast', () => {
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
    /* Nhãn chọn đơn DonXinClient mang cursor-pointer nên bị loại trừ. */
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
  });

  it('hover và focus phủ đúng các nhãn đó trong khối prefers-contrast, focus đứng sau hover', () => {
    expect(contrast).toMatch(LABEL_HOVER_CONTRAST_RULE);
    expect(contrast).toMatch(LABEL_FOCUS_CONTRAST_RULE);
    /* Đứng sau quy tắc hover để lúc vừa focus vừa rê chuột viền
       focus 4px thắng viền hover 2px. */
    expect(contrast.indexOf(LABEL_FOCUS)).toBeGreaterThan(contrast.indexOf(`${LABEL}:hover`));
    /* Viền focus của chính ô kiểm con giữ nguyên 4px vòng 8. */
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{\s*outline-width: 4px;\s*\}/);
    /* Selector mới chỉ ở prefers-contrast cùng các bản
       forced-colors/hover-none vòng 57/58, không rò sang chế độ
       thường hay in ấn. */
    expect(baseRegion).not.toContain(`${LABEL}:hover`);
    expect(baseRegion).not.toContain(LABEL_FOCUS);
    expect(mediaBlock('@media print {')).not.toContain(`${LABEL}:hover`);
    expect(mediaBlock('@media print {')).not.toContain(LABEL_FOCUS);
  });

  it('forced-colors và máy chỉ chạm vẫn thắng theo thứ tự khối, viền :active vòng 57 giữ nguyên', () => {
    /* Cùng selector, khối forced-colors đứng sau khối
       prefers-contrast nên viền Highlight vòng 58 thắng khi cả
       hai chế độ cùng bật. */
    expect(forced).toMatch(
      /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):hover,[\s\S]*?outline: 2px solid Highlight;/,
    );
    expect(code.indexOf('@media (forced-colors: active) {')).toBeGreaterThan(
      code.indexOf('@media (prefers-contrast: more) {'),
    );
    /* Khối hover-none đứng sau cả hai nên viền hover mới không
       dính sau chạm; quy tắc :active vòng 57 đứng sau bản tắt
       hover dính nên lúc ngón tay đang giữ viền chạm vẫn hiện. */
    expect(code.indexOf('@media (hover: none) {')).toBeGreaterThan(
      code.indexOf('@media (forced-colors: active) {'),
    );
    expect(hoverNone.indexOf(`${LABEL}:hover`)).toBeLessThan(
      hoverNone.indexOf(`${LABEL}:active`),
    );
    expect(hoverNone).toMatch(
      /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):active,[\s\S]*?outline: 2px solid currentColor;/,
    );
    /* Bảy chỗ khai selector nhãn: hover + focus ở
       prefers-contrast, hover + focus ở forced-colors, focus ở
       khối kết hợp, tắt hover dính + :active ở hover-none. */
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(7);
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
