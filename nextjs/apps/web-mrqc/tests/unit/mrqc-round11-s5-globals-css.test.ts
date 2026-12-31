import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 11 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), đối chiếu src thật
 * trên nền 1827640a6, sửa các khe vòng 1–10 chưa phủ:
 * - Print: error/loading/not-found bọc trang bằng min-h-svh
 *   (100svh), vòng 8 chỉ bỏ min-h-screen nên ba trang này in vẫn
 *   tràn sang trang trắng thừa sau lề 16mm.
 * - prefers-contrast more: nút khóa bằng aria-disabled (phân trang
 *   ManageBrowse/SsoAdminGrids, opacity-50) chưa được trả opacity
 *   như nút disabled thật vòng 6; viền tùy ý border-[#D0D7DE]
 *   (4 chỗ, xám rất nhạt) không theo token nên không đậm lên;
 *   gạch chân decoration-amber-300 (BllxTree) nhạt hơn chữ; ô
 *   outline-none + focus:ring-2 (5 ô nhập/chọn) dấu focus vẫn chỉ
 *   2px trong khi focus-visible đã 4px từ vòng 8.
 * - Forced-colors: thẻ chưa chọn của NoticeTabs chỉ có ring-1
 *   (box-shadow) làm ranh giới, hệ thống loại bỏ box-shadow nên
 *   thẻ mất khung; hàng bảng bấm được (SysConfigClient
 *   tr.cursor-pointer) và nhãn ô kiểm (DonXinClient
 *   label.cursor-pointer) mất nền hover như liên kết/nút vòng 10.
 * - iOS-zoom: iPad gắn chuột/bàn phím rời báo hover:hover và
 *   pointer:fine nên khối vòng 2 (hover:none + pointer:coarse)
 *   không khớp, nhưng chạm tay vào ô nhập text-sm vẫn bị Safari
 *   phóng to; any-pointer:coarse mới bắt được trường hợp này.
 * - Màn thấp: thanh trên Shell đệm py-3 quanh hai dòng tiêu đề,
 *   thu đệm dọc để dành chiều cao cho nội dung, mục tiêu chạm
 *   44px của menu không đổi.
 * Reduced-motion vòng 3 đã phủ transition-colors của AppButton
 * (ui-web) nên chỉ giữ guard, không thêm thừa.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định về màu chỉ xét mã thật. */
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

describe('mrqc vòng 11 S5 — globals.css mẫu 3 phủ khe còn sót', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('print: khung min-h-svh của error/loading/not-found không sinh trang trắng thừa', () => {
    const print = code.slice(code.indexOf('@media print'));
    /* Vòng 8 chỉ bỏ min-h-screen; ba trang trạng thái dùng
       min-h-svh nên bản in vẫn cao trọn trang giấy. */
    expect(print).toMatch(/\.min-h-screen\s*\{[^}]*min-height:\s*0\s*!important/);
    expect(print).toMatch(/\.min-h-svh\s*\{[^}]*min-height:\s*0\s*!important/);
    /* Ẩn điều hướng/nút/form và đầu bảng lặp trang giữ nguyên. */
    expect(print).toMatch(/nav,\s*\n?\s*button,\s*\n?\s*form,/);
    expect(print).toMatch(/thead\s*\{[^}]*display:\s*table-header-group/);
  });

  it('prefers-contrast more: aria-disabled, viền tùy ý, gạch chân và dấu focus ô outline-none', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    /* Nút phân trang khóa bằng aria-disabled + opacity-50: trả
       opacity như nút disabled thật, không mờ thêm khi đã xin
       tương phản cao hơn. */
    expect(contrast).toMatch(/\[aria-disabled='true'\]\s*\{[^}]*opacity:\s*1;/);
    /* border-[#D0D7DE] không theo token; đậm ba cạnh theo viền
       điều khiển (đã nâng mức chữ chính), cạnh trái xanh mẫu 3
       border-l-[#003087] giữ nguyên. Selector theo đoạn mã trong
       tên class để không đưa mã màu ngoài bảng mẫu 3 vào CSS. */
    expect(contrast).toMatch(
      /\[class\*='D0D7DE'\]\s*\{[^}]*border-top-color:\s*var\(--his-mau3-control-border\);[^}]*border-right-color:\s*var\(--his-mau3-control-border\);[^}]*border-bottom-color:\s*var\(--his-mau3-control-border\);/,
    );
    expect(contrast).not.toMatch(/\[class\*='D0D7DE'\]\s*\{[^}]*border-left-color/);
    /* Gạch chân trang trí nhạt (slate/amber-300 ở BllxTree):
       theo màu chữ sẵn có của nút, selector thuộc tính để không
       đưa tên màu ngoài mẫu 3 vào CSS. */
    expect(contrast).toMatch(
      /button\[class\*='decoration-'\]\s*\{[^}]*text-decoration-color:\s*currentColor;/,
    );
    /* Ô outline-none chỉ có ring-2 làm dấu focus; viền 3px xanh
       mẫu 3 bù cho đủ rõ như focus-visible 4px vòng 8. */
    expect(contrast).toMatch(
      /input\.outline-none:focus,\s*\n?\s*select\.outline-none:focus,\s*\n?\s*textarea\.outline-none:focus\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);[^}]*outline-offset:\s*1px;/,
    );
  });

  it('forced-colors: thẻ tab còn khung, hàng/nhãn bấm được còn dấu hover', () => {
    const forced = mediaBlock('@media (forced-colors: active)');
    /* Thẻ chưa chọn chỉ có ring-1 (box-shadow bị hệ thống loại
       bỏ); viền currentColor theo chữ hệ thống của chính thẻ,
       thẻ đang chọn chữ HighlightText trên nền Highlight. */
    expect(forced).toMatch(
      /\[role='tab'\]\s*\{[^}]*border:\s*1px solid currentColor;/,
    );
    /* Nền hover bị hệ thống loại bỏ: hàng bảng và nhãn ô kiểm
       bấm được cũng cần viền Highlight vẽ vào trong như vòng 10. */
    expect(forced).toMatch(
      /tr\.cursor-pointer:hover,\s*\n?\s*label\.cursor-pointer:hover\s*\{[^}]*outline:\s*2px solid Highlight;[^}]*outline-offset:\s*-2px;/,
    );
    /* Hover liên kết/nút/summary và focus Highlight vòng 8–10 giữ nguyên. */
    expect(forced).toMatch(
      /a:hover,\s*\n?\s*button:hover,\s*\n?\s*summary:hover\s*\{[^}]*outline:\s*2px solid Highlight/,
    );
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/,
    );
  });

  it('iOS-zoom: thiết bị cảm ứng gắn chuột vẫn nâng ô nhập lên 16px', () => {
    /* iPad gắn chuột: hover:hover + pointer:fine nhưng any-pointer
       vẫn coarse; chạm tay vào ô text-sm Safari vẫn phóng to. */
    const block = mediaBlock('@media (hover: hover) and (any-pointer: coarse)');
    expect(block).toContain('font-size: 16px');
    expect(block).toContain("input:not([type='checkbox']):not([type='radio'])");
    expect(block).toContain('select[class]');
    expect(block).toContain('[contenteditable]');
    /* Khối khổ hẹp và cảm ứng thuần vòng 2–6 giữ nguyên. */
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      expect(mediaBlock(query), query).toContain('font-size: 16px');
    }
  });

  it('màn thấp: thanh trên Shell thu đệm dọc, mục tiêu chạm 44px không đổi', () => {
    const low = mediaBlock('@media (max-height: 500px)');
    /* py-3 quanh hai dòng tiêu đề; bản [class] mới thắng class
       đệm của Shell, chỉ thu đệm dọc không đụng px-4. */
    expect(low).toMatch(
      /header > div\[class\]\s*\{[^}]*padding-top:\s*0\.5rem;[^}]*padding-bottom:\s*0\.5rem;/,
    );
    /* Menu thả/menu hệ thống tự cuộn và đệm main/thẻ đăng nhập
       vòng 4–10 giữ nguyên. */
    expect(low).toMatch(/nav li > ul\s*\{[^}]*overflow-y:\s*auto/);
    expect(low).toMatch(/\.p-6\s*\{[^}]*padding:\s*1rem;/);
    expect(low).not.toMatch(/min-height:\s*(?:[0-3]\d|4[0-3])px/);
  });

  it('reduced-motion và chống tràn ngang vòng 1–9 giữ nguyên', () => {
    const motion = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(motion).toContain('transition-duration: 0.01ms !important');
    expect(motion).toContain('*::backdrop');
    expect(code).toMatch(
      /html,\s*\n?\s*body\s*\{[^}]*overflow-x:\s*hidden;[^}]*overflow-x:\s*clip;/,
    );
    expect(code).toMatch(
      /main\[tabindex='-1'\]:focus\s*\{[^}]*outline:\s*none;/,
    );
  });

  it('ngoặc, chú thích cân bằng và không ký tự CJK', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
  });
});
