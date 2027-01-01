import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 19 S5b web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient) hỗ trợ ba màn mới
 * vòng 18: toàn văn hồ sơ (ToanVanHoSo, mục xem trước), cây chọn
 * người dùng (UserSelectorClient, mục 32/34) và chuyển cơ sở
 * (OrgSwitchList, mục 44/45). Các khoảng trống đã đếm trên src:
 * - Toàn văn: HTML gốc giữ style inline (sanitizeRecordHtml chỉ gỡ
 *   script/style/on*), bảng trong văn bản viền bằng arbitrary
 *   variant [&_td]:border-slate-300 nên quy tắc .border-slate-300
 *   vòng 2 không khớp, viền ô bảng không theo token và không đậm
 *   lên ở prefers-contrast; ảnh/pre cố định bề rộng đẩy cuộn ngang
 *   trên mobile; nút "In hồ sơ" in cả cây bệnh án + biểu mẫu tìm
 *   kiếm phía trên thay vì chỉ toàn văn.
 * - Selector: khung cây overflow-auto (duy nhất trong src) chưa có
 *   viền focus vẽ vào trong như overflow-x-auto vòng 4 nên viền bị
 *   mép khung cắt; summary dạng flex mất dấu mở/đóng của trình
 *   duyệt; ô tìm kiếm/textarea kết quả/nút viền #D0D7DE nhạt hơn
 *   viền điều khiển mẫu 3 và cạnh trái không đậm ở tương phản cao;
 *   thụt cây ml-6 mỗi cấp ăn hết khổ mobile; mục tiêu chạm
 *   32/36px dưới chuẩn 44px của portal; in ấn khung cây bị cắt ở
 *   max-h 560px vì print chỉ mở overflow-x-auto.
 * - Chuyển cơ sở: divide-slate-200 chưa nhuộm về token như
 *   divide-slate-100 vòng 2 nên đường chia không đậm ở tương phản
 *   cao; hover nút chuyển là #00205c (chữ thường) nên quy tắc
 *   trung hòa hover dính sau chạm vòng 15 (chỉ khớp 00215C) bỏ sót.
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

describe('mrqc vòng 19 S5b — CSS cho toàn văn / selector / chuyển cơ sở vòng 18', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('toàn văn: viền ô bảng theo token điều khiển, ảnh/pre không tràn mobile', () => {
    /* Arbitrary variant [&_td]:border-slate-300 không khớp quy tắc
       .border-slate-300 vòng 2; selector id thắng cả arbitrary
       variant (1,0,1 > 0,1,1) và token tự đậm ở prefers-contrast. */
    expect(code).toMatch(
      /#toan-van td,\s*#toan-van th\s*\{[^}]*border-color:\s*var\(--his-mau3-control-border\);/,
    );
    expect(code).toMatch(/#toan-van img\s*\{[^}]*max-width:\s*100%;[^}]*height:\s*auto;/);
    expect(code).toMatch(
      /#toan-van pre\s*\{[^}]*white-space:\s*pre-wrap;[^}]*overflow-wrap:\s*anywhere;/,
    );
  });

  it('selector: viền điều khiển #D0D7DE về token, cạnh trái đậm ở tương phản cao', () => {
    expect(code).toMatch(
      /input\[class\*='D0D7DE'\],\s*textarea\[class\*='D0D7DE'\],\s*button\[class\*='D0D7DE'\]\s*\{[^}]*border-color:\s*var\(--his-mau3-control-border\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    /* Thẻ nhấn mạnh border-l-4 xanh giữ cạnh trái; khung cây/chip
       viền đều bốn cạnh thì cạnh trái cũng đậm như ba cạnh vòng 11. */
    expect(contrast).toMatch(
      /\[class\*='D0D7DE'\]:not\(\[class\*='border-l-'\]\)\s*\{[^}]*border-left-color:\s*var\(--his-mau3-control-border\);/,
    );
    expect(contrast).toContain("[class*='D0D7DE'] {");
  });

  it('selector: khung cây overflow-auto có viền focus vẽ vào trong mọi chế độ', () => {
    expect(code).toMatch(/\.overflow-auto :focus-visible\s*\{[^}]*outline-offset:\s*-3px;/);
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toMatch(/\.overflow-auto :focus-visible\s*\{[^}]*outline-offset:\s*-4px;/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.overflow-auto :focus-visible:focus-visible\s*\{[^}]*outline-offset:\s*-3px;/,
    );
    const both = mediaBlock('@media (forced-colors: active) and (prefers-contrast: more)');
    expect(both).toMatch(
      /\.overflow-auto :focus-visible:focus-visible\s*\{[^}]*outline-offset:\s*-4px;/,
    );
  });

  it('selector: summary flex có dấu mở/đóng, mobile thụt cây hẹp và chạm đủ 44px', () => {
    expect(code).toMatch(/summary\.flex::before\s*\{[^}]*content:\s*'▸';/);
    expect(code).toMatch(/details\[open\] > summary\.flex::before\s*\{[^}]*content:\s*'▾';/);
    /* Dấu mặc định của trình duyệt bị tắt để không hiện hai dấu. */
    expect(code).toMatch(/summary\.flex::-webkit-details-marker\s*\{[^}]*display:\s*none;/);
    const mobile = mediaBlock('@media (max-width: 767px)');
    expect(mobile).toMatch(/details \.ml-6\s*\{[^}]*margin-left:\s*0\.75rem;/);
    expect(mobile).toMatch(
      /\.min-h-\\\[32px\\\],\s*\.min-h-\\\[36px\\\]\s*\{[^}]*min-height:\s*44px;/,
    );
  });

  it('chuyển cơ sở: divide-slate-200 theo token, hover #00205c không dính sau chạm', () => {
    expect(code).toMatch(
      /\.divide-slate-200 > :not\(\[hidden\]\) ~ :not\(\[hidden\]\)\s*\{[^}]*border-color:\s*var\(--his-mau3-border\);/,
    );
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\[class\*='hover:bg-'\]\[class\*='00205c'\]:hover\s*\{[^}]*background-color:\s*var\(--his-mau3-blue\);/,
    );
    /* Quy tắc 00215C vòng 15 giữ nguyên. */
    expect(hoverNone).toContain("[class*='00215C']:hover");
  });

  it('in ấn: chỉ in toàn văn khi có, khung cây selector không bị cắt chiều cao', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /main:has\(> #toan-van\) > \*:not\(#toan-van\)\s*\{[^}]*display:\s*none !important;/,
    );
    expect(print).toMatch(/#toan-van\s*\{[^}]*border:\s*none;[^}]*margin-top:\s*0;/);
    expect(print).toMatch(
      /\.overflow-auto\s*\{[^}]*overflow:\s*visible !important;[^}]*max-height:\s*none !important;/,
    );
    /* Quy tắc in cũ giữ nguyên: ẩn điều hướng/nút, bảng vừa khổ giấy. */
    expect(print).toContain('.overflow-x-auto');
    expect(print).toMatch(/table,\s*table\[class\]\s*\{[^}]*width:\s*100% !important;/);
  });
});
