import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 62 S5 web-mrqc — residual vòng 46/47/49 ở forced-colors:
 * nút chính viết trực tiếp bg-[#003087] chưa theo Highlight như
 * nút chính AppButton (mẫu 3 giữ nguyên, không màu mới):
 * - Nút chính AppButton mang class legacy bg-teal-700 nên vòng 46
 *   giữ cặp Highlight/HighlightText cả khi hover và vòng 47 trả
 *   nút khóa về ButtonFace/GrayText ở forced-colors.
 * - Nhưng nhiều nút chính viết thẳng bg-[#003087] text-white
 *   (gửi ở trang chủ, liên kết ở error/not-found, btnCls của
 *   SysConfigClient, nút chuyển cơ sở OrgSwitchList...) không
 *   thuộc họ nào trong khối forced-colors: hệ thống ép nền về
 *   ButtonFace và chữ về ButtonText nên nút chính trông hệt nút
 *   phụ, mất phân cấp hành động chính đúng ở chế độ người dùng
 *   cần tương phản hệ thống nhất. Header và badge cùng class nền
 *   xanh không phải điều khiển nên không đụng.
 * - Chỉ nút/liên kết mang class nền xanh mẫu 3 mới theo cặp
 *   Highlight/HighlightText; hover giữ nguyên cặp đó (utility
 *   hover:bg-[#00215C] độ ưu tiên 0,2,0 thắng selector nền
 *   0,1,1 và nền hover bị hệ thống ép về ButtonFace trong khi
 *   chữ HighlightText giữ nguyên, cùng cảnh vòng 46), nút khóa
 *   disabled/aria-disabled về ButtonFace/GrayText như vòng 47,
 *   viền hover vẽ vào trong vòng 10 trả màu HighlightText như
 *   vòng 49 và viền focus vẽ vào trong khung cuộn trả cùng màu
 *   như vòng 42 để không trùng nền Highlight.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
  'utf8',
);
const home = readFileSync(resolve(__dirname, '../../src/app/page.tsx'), 'utf8');
const errorPage = readFileSync(resolve(__dirname, '../../src/app/error.tsx'), 'utf8');
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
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

const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const print = mediaBlock('@media print {');
/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const PRIMARY = String.raw`(?:button|a)\[class\*='bg-\[#003087\]'\]`;

describe('mrqc vòng 62 S5 — nút chính bg xanh trực tiếp theo Highlight ở forced-colors', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    expect(code).toContain('--his-mau3-surface: #ffffff;');
  });

  it('tiền đề thật: AppButton bg-teal-700 đã có Highlight, nút chính trực tiếp bg xanh chưa thuộc họ nào', () => {
    expect(appButton).toContain("primary: 'bg-teal-700 text-white hover:bg-teal-800");
    /* Nút chính viết thẳng nền xanh mẫu 3 kèm hover xanh đậm hơn. */
    expect(home).toContain('bg-[#003087] px-4 py-2 text-sm font-medium text-white');
    expect(home).toContain('hover:bg-[#00215C]');
    expect(errorPage).toContain('bg-[#003087]');
    expect(sysConfig).toContain("const btnCls = 'min-h-[44px]");
    expect(sysConfig).toContain('bg-[#003087]');
    /* Header cùng class nền nhưng không phải điều khiển. */
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    /* Họ AppButton đã được phủ ở vòng 46/47. */
    expect(forced).toMatch(/\.bg-teal-700\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/);
  });

  it('chỉ nút/liên kết nền xanh trực tiếp theo Highlight/HighlightText, hover giữ nguyên cặp màu', () => {
    expect(forced).toMatch(
      new RegExp(
        String.raw`button\[class\*='bg-\[#003087\]'\],\s*a\[class\*='bg-\[#003087\]'\]\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}`,
      ),
    );
    expect(forced).toMatch(
      new RegExp(
        String.raw`button\[class\*='bg-\[#003087\]'\]:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover,\s*a\[class\*='bg-\[#003087\]'\]:not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}`,
      ),
    );
    /* Không nhuộm header/badge/thanh tỉ lệ cùng class nền. */
    expect(forced).not.toMatch(/(?:^|\n)\s*\[class\*='bg-\[#003087\]'\]\s*\{/);
    expect(forced).not.toMatch(/header\[class\*='bg-/);
    expect(forced).not.toMatch(/span\[class\*='bg-/);
    /* Chỉ ở forced-colors: chế độ thường/tương phản/in giữ nguyên. */
    expect(baseRegion).not.toMatch(new RegExp(String.raw`${PRIMARY}\s*\{`));
    expect(contrast).not.toMatch(new RegExp(String.raw`${PRIMARY}`));
    expect(print).not.toMatch(new RegExp(String.raw`${PRIMARY}`));
  });

  it('nút chính trực tiếp bị khóa về ButtonFace/GrayText như vòng 47', () => {
    expect(forced).toMatch(
      /button\[class\*='bg-\[#003087\]'\]:disabled,\s*button\[class\*='bg-\[#003087\]'\]\[aria-disabled='true'\]\s*\{\s*background: ButtonFace;\s*color: GrayText;\s*\}/,
    );
    /* Đứng sau quy tắc nền Highlight để thắng ở cùng họ selector. */
    expect(forced.indexOf("button[class*='bg-[#003087]']:disabled")).toBeGreaterThan(
      forced.indexOf("button[class*='bg-[#003087]'],"),
    );
  });

  it('viền hover và viền focus trong khung cuộn thấy được trên nền Highlight', () => {
    /* Viền hover vẽ vào trong vòng 10/49: màu HighlightText. */
    expect(forced).toMatch(
      /button\[class\*='bg-\[#003087\]'\]:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover:not\(:focus-visible\),\s*a\[class\*='bg-\[#003087\]'\]:not\(\[aria-disabled='true'\]\):hover:not\(:focus-visible\)\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
    /* Viền focus vẽ vào trong khung cuộn vòng 4/42: cùng màu chữ. */
    expect(forced).toMatch(
      /\.overflow-x-auto button\[class\*='bg-\[#003087\]'\]:focus-visible:focus-visible,\s*\.overflow-x-auto a\[class\*='bg-\[#003087\]'\]:focus-visible:focus-visible,\s*\.overflow-auto button\[class\*='bg-\[#003087\]'\]:focus-visible:focus-visible,\s*\.overflow-auto a\[class\*='bg-\[#003087\]'\]:focus-visible:focus-visible\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
  });

  it('guard cũ giữ nguyên: hover/khóa AppButton vòng 46/47, viền hover vòng 49, textarea vòng 61', () => {
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    expect(forced).toMatch(
      /\.bg-teal-700:disabled,\s*\.bg-teal-700\[aria-disabled='true'\]\s*\{\s*background: ButtonFace;\s*color: GrayText;\s*\}/,
    );
    expect(forced).toMatch(
      /\[aria-selected='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline-color: HighlightText;\s*\}/,
    );
    expect(code).toMatch(/(^|\n)textarea \{\s*resize: vertical;\s*\}/);
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(7);
  });
});
