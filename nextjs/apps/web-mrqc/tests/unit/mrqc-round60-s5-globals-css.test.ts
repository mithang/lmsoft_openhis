import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 60 S5 web-mrqc — residual vòng 58/59 + 32 ở in ấn
 * (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 32 tắt outline focus khi in nhưng chỉ nhắm chính phần
 *   tử đang :focus-visible và .outline-none:focus. Viền focus
 *   nhãn ô kiểm vòng 58 (forced-colors) và vòng 59
 *   (prefers-contrast) nằm trên nhãn cha theo ô kiểm con
 *   :focus-visible, nhãn tự nó không khớp :focus-visible nên
 *   khi in lúc ô kiểm đang focus bằng bàn phím, khung viền
 *   Highlight/xanh mẫu 3 vẫn in quanh dòng nhãn vai trò/người
 *   dùng vốn được hiện lại trên giấy từ vòng 24.
 * - Cùng cảnh với viền hover: forced-colors vòng 10/11 vẽ viền
 *   hover Highlight cho a/button/summary/tr.cursor-pointer/
 *   label.cursor-pointer và nhãn ô kiểm vòng 58,
 *   prefers-contrast vòng 59 vẽ viền hover xanh cho nhãn ô
 *   kiểm; khối in chưa tắt outline ở trạng thái :hover nào nên
 *   phần tử đang được rê chuột lúc bấm in (liên kết trong main,
 *   summary, dòng mã cấu hình SysConfigClient, nhãn ô kiểm)
 *   mang khung chọn lên giấy dù trên giấy không bấm được.
 * - Mở rộng chính quy tắc tắt outline cuối khối in bằng các
 *   selector hover trần và nhãn theo ô kiểm con focus-visible,
 *   vẫn outline: none !important, không màu mới. Selector trần
 *   phủ cả nhãn chọn đơn DonXinClient và không nhân đôi
 *   selector nhãn vòng 57–59 nên guard vòng 59 giữ nguyên.
 *   Outline dữ liệu của thanh tỉ lệ div.h-2 vòng 22 không nằm
 *   trong danh sách nên vẫn in. Trên màn hình mọi viền
 *   hover/focus giữ nguyên ở mọi chế độ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const sysConfig = readFileSync(resolve(__dirname, '../../src/components/SysConfigClient.tsx'), 'utf8');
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

const contrast = mediaBlock('@media (prefers-contrast: more) {');
const forced = mediaBlock('@media (forced-colors: active) {');
const print = mediaBlock('@media print {');

const LABEL =
  "label:not(.cursor-pointer):has(> input[type='checkbox']:not([aria-disabled='true']):not(:disabled))";
const PRINT_NO_OUTLINE_RULE =
  /:focus-visible:focus-visible,\s*\.outline-none:focus,\s*a:hover,\s*button:hover,\s*summary:hover,\s*tr:hover,\s*label:hover,\s*label:has\(> input\[type='checkbox'\]:focus-visible\)\s*\{\s*outline: none !important;\s*\}/;

describe('mrqc vòng 60 S5 — viền hover/focus nhãn ô kiểm không lọt vào bản in', () => {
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

  it('tiền đề thật: viền hover/focus nhãn vòng 58/59, dòng tr cursor-pointer và nhãn DonXin trong src', () => {
    /* Viền nhãn ở hai chế độ màn hình là nguồn lọt vào bản in. */
    expect(contrast).toContain(`${LABEL}:hover`);
    expect(contrast).toContain(`${LABEL.replace(/\)$/, ':focus-visible)')}`);
    expect(forced).toContain(`${LABEL}:hover`);
    expect(forced).toMatch(/a:hover,\s*button:hover,\s*summary:hover\s*\{\s*outline: 2px solid Highlight;/);
    /* Dòng mã cấu hình và nhãn chọn đơn là hai chỗ hover thật còn lại. */
    expect(sysConfig).toContain('className="cursor-pointer border-t border-slate-100 hover:bg-slate-100"');
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
    /* Nhãn ô kiểm trong li được hiện lại trên giấy từ vòng 24
       nên viền của nhãn thật sự in được, không bị ẩn theo input. */
    expect(print).toMatch(/main li > label:has\(> input\[type='checkbox'\]\)\s*\{\s*display: flex !important;/);
  });

  it('khối in tắt outline hover và outline nhãn theo ô kiểm con focus-visible', () => {
    expect(print).toMatch(PRINT_NO_OUTLINE_RULE);
    /* Quy tắc nằm cuối khối in, sau outline dữ liệu thanh tỉ lệ
       vòng 22, và outline đó không bị tắt theo. */
    expect(print.indexOf("label:has(> input[type='checkbox']:focus-visible)")).toBeGreaterThan(
      print.indexOf('div.h-2 {'),
    );
    expect(print).toMatch(/div\.h-2\s*\{\s*outline: 1px solid var\(--his-mau3-control-border\);\s*\}/);
    /* Không nhân đôi selector nhãn vòng 57–59 vào khối in:
       guard vòng 59 (bảy chỗ khai, in không chứa selector đó)
       giữ nguyên. */
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(7);
    expect(print).not.toContain(`${LABEL}:hover`);
    expect(print).not.toContain(`${LABEL.replace(/\)$/, ':focus-visible)')}`);
  });

  it('guard vòng 59 và viền màn hình giữ nguyên', () => {
    expect(contrast).toMatch(
      /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):hover\s*\{\s*outline: 2px solid var\(--his-mau3-blue\);/,
    );
    expect(forced).toMatch(
      /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\):focus-visible\)\s*\{\s*outline: 3px solid Highlight;/,
    );
    /* Skip-link vẫn ẩn hẳn khi in như vòng 32. */
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{\s*display: none !important;\s*\}/);
  });
});
