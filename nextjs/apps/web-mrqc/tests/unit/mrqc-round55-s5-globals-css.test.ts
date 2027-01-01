import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 55 S5 web-mrqc — máy chỉ chạm không có phản hồi khi đang
 * chạm/giữ điều khiển (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 15 đã trung hòa đúng mọi utility hover dính sau chạm
 *   trên thiết bị hover: none và tắt viền hover Highlight của
 *   forced-colors, nhưng src không có utility active: nào và
 *   globals.css chỉ có a:active đổi màu ở forced-colors, nên
 *   trong lúc ngón tay đang giữ nút/liên kết/summary/hàng bảng/
 *   nhãn ô kiểm, giao diện không đổi gì cả: người dùng bệnh viện
 *   dùng máy tính bảng không biết chạm đã nhận hay chưa, nhất là
 *   nút đang xử lý chuyển trạng thái chậm.
 * - Viền vẽ vào trong 2px theo màu chữ của chính phần tử chỉ
 *   trong lúc :active trên máy không hover được: nút chính/tab
 *   đang chọn chữ trắng trên xanh mẫu 3 thấy viền trắng, nút phụ/
 *   mục menu chữ đậm trên trắng thấy viền đậm, summary/liên kết
 *   chữ xanh thấy viền xanh — không thêm màu nào ngoài bảng.
 *   Loại trừ nút khóa disabled/aria-disabled để nút không bấm
 *   được không sáng như nút thường, và loại trừ lúc focus-visible
 *   để viền focus bàn phím 3px (4px ở prefers-contrast) giữ
 *   nguyên. Máy có chuột thật đã có hover nên không bị đụng;
 *   quy tắc đứng cuối khối hover: none vòng 15, sau outline: none
 *   tắt viền hover dính, nên thắng ở hòa độ ưu tiên với a:hover/
 *   summary:hover/tr/label:hover trong cùng khối.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const noticeTabs = readFileSync(resolve(__dirname, '../../src/components/NoticeTabs.tsx'), 'utf8');
const sysConfig = readFileSync(resolve(__dirname, '../../src/components/SysConfigClient.tsx'), 'utf8');
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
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

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const TOUCH_ACTIVE =
  /a:not\(:focus-visible\):active,\s*button:not\(:disabled\):not\(\[aria-disabled='true'\]\):not\(:focus-visible\):active,\s*summary:not\(:focus-visible\):active,\s*tr\.cursor-pointer:active,\s*label\.cursor-pointer:active\s*\{\s*outline: 2px solid currentColor;\s*outline-offset: -2px;\s*\}/;

describe('mrqc vòng 55 S5 — phản hồi :active khi chạm trên máy không hover được', () => {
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

  it('tiền đề thật trong src: điều khiển bấm được không có trạng thái active nào', () => {
    /* Nút chính AppButton chỉ đổi màu khi hover, không active:. */
    expect(appButton).toContain('hover:bg-teal-800');
    expect(appButton).not.toContain('active:');
    /* Tab đang chọn chữ trắng trên xanh, tab thường hover xám. */
    expect(noticeTabs).toContain("'bg-[#003087] text-white'");
    expect(noticeTabs).toContain('hover:bg-slate-100');
    expect(noticeTabs).not.toContain('active:');
    /* Summary menu hệ thống và mục menu Shell bấm được, chỉ hover. */
    expect(shell).toContain('cursor-pointer');
    expect(shell).toContain('hover:bg-slate-100 hover:text-[#003087]');
    expect(shell).not.toContain('active:');
    /* Hàng bảng và nhãn ô kiểm bấm được theo cursor-pointer. */
    expect(sysConfig).toContain('className="cursor-pointer border-t border-slate-100 hover:bg-slate-100"');
    expect(donXin).toContain('cursor-pointer');
    /* Khối hover: none vòng 15 đã tắt viền hover dính, nên lúc
       chạm giữ không còn tín hiệu nào nếu thiếu quy tắc active. */
    const noHover = mediaBlock('@media (hover: none) {');
    expect(noHover).toContain('outline: none');
  });

  it('ở hover: none điều khiển đang chạm có viền trong theo màu chữ, nút khóa và focus bàn phím không bị đụng', () => {
    const noHover = mediaBlock('@media (hover: none) {');
    expect(noHover).toMatch(TOUCH_ACTIVE);
    /* Đứng sau outline: none vòng 15 trong cùng khối để thắng ở
       hòa độ ưu tiên với các selector :hover tắt viền ở trên. */
    expect(noHover.indexOf('a:not(:focus-visible):active')).toBeGreaterThan(
      noHover.indexOf('outline: none'),
    );
    /* Chỉ một chỗ khai trong toàn tệp và chỉ ở máy không hover
       được: máy có chuột đã có hover, in ấn không có chạm. */
    expect(code.match(/outline: 2px solid currentColor;/g)).toHaveLength(1);
    expect(baseRegion).not.toMatch(TOUCH_ACTIVE);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(TOUCH_ACTIVE);
    expect(mediaBlock('@media (forced-colors: active) {')).not.toMatch(TOUCH_ACTIVE);
    expect(mediaBlock('@media print {')).not.toMatch(TOUCH_ACTIVE);
  });

  it('guard các vòng S5 trước giữ nguyên: con trỏ busy vòng 54, neo nhóm menu vòng 53, thẻ in vòng 50/51', () => {
    expect(baseRegion).toMatch(/\[aria-busy='true'\]\s*\{\s*cursor: progress;\s*\}/);
    expect(mediaBlock('@media (forced-colors: active) {')).toMatch(
      /nav button\[aria-expanded\]\[class\*='border-\[#003087\]'\]\s*\{\s*border-bottom: 3px solid Highlight;\s*\}/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /div:has\(> label > input\[name='bllx-query'\]\)\s*\{\s*display: none !important;\s*\}/,
    );
    expect(print).toMatch(
      /div:has\(> label > input\[name='manage-client-query'\]\),\s*div:has\(> label > select\[name='manage-client-filter'\]\)\s*\{\s*display: none !important;\s*\}/,
    );
  });
});
