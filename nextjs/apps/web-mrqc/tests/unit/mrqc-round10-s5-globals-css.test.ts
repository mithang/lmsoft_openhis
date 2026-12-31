import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 10 S5 web-mrqc — sửa các quy tắc globals.css mẫu 3 (một xanh
 * #003087 / trắng / xám, không màu mới, không gradient) đã viết ở
 * vòng 1–9 nhưng chưa có hiệu lực thật trên src hiện tại (nền
 * 60d77db5b), vì thua độ ưu tiên class utility hoặc thiếu thuộc tính:
 * - prefers-contrast more vòng 5 chỉ đặt border-width cho hộp
 *   alert/status, nhưng hộp lỗi trong src (bg-red-50, không class
 *   border) có border-style mặc định none nên viền không hiện;
 *   role=note (DrgGroupForm) cũng chưa vào quy tắc này.
 * - Forced-colors: badge số chưa đọc (span.rounded-full duy nhất
 *   trong src, nền xanh chữ trắng) bị hệ thống ép nền về Canvas nên
 *   mất hình viên thuốc; thanh cuộn hover xanh vòng 1 có độ ưu tiên
 *   cao hơn quy tắc CanvasText vòng 8; nền hover của liên kết/nút bị
 *   hệ thống loại bỏ nên chuột rê qua không còn dấu hiệu nào.
 * - Print: main padding 0, liên kết màu chữ thường và bảng 9.5pt
 *   đều thua class utility (px-4/py-6 của Shell, text-[#003087] +
 *   underline của liên kết, text-sm của 3 bảng) nên bản in vẫn đệm
 *   16/24px trong lề 16mm, liên kết vẫn xanh gạch chân, bảng vẫn
 *   14px. Thêm [class] để thắng đúng các class đó.
 * - Màn thấp: thẻ đăng nhập p-6 (chỗ p-6 duy nhất trong src) đệm
 *   24px quanh form khi chiều cao khung nhìn chỉ còn ≤500px.
 * Reduced-motion và iOS-zoom vòng 1–9 đã đủ với src hiện tại
 * (không animate/transition, ô nhập đã 16px ở khổ hẹp/cảm ứng)
 * nên chỉ giữ guard, không thêm thừa. Hover #00215C là sắc hover
 * mẫu 3 S2 đã chốt từ vòng 1, không nhuộm lại ở slice này.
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

describe('mrqc vòng 10 S5 — globals.css mẫu 3 sửa quy tắc chưa có hiệu lực', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('prefers-contrast more: viền hộp alert/status/note hiện thật, không chỉ có bề dày', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    /* Hộp bg-red-50 không có class border: thiếu border-style thì
       border-width vòng 5 không vẽ gì. currentColor theo chữ ngữ
       nghĩa sẵn có (đỏ lỗi, hổ phách cảnh báo), không thêm màu. */
    expect(contrast).toMatch(
      /\[role='alert'\],\s*\n?\s*\[role='status'\],\s*\n?\s*\[role='note'\]\s*\{[^}]*border-width:\s*2px;[^}]*border-style:\s*solid;[^}]*border-color:\s*currentColor;/,
    );
    /* Viền focus 4px và ô lỗi đứt nét vòng 7–8 giữ nguyên. */
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{[^}]*outline-width:\s*4px;/);
    expect(contrast).toMatch(/\[aria-invalid='true'\]\s*\{[^}]*border-style:\s*dashed;/);
  });

  it('forced-colors: badge viên thuốc, hover và thanh cuộn theo màu hệ thống', () => {
    const forced = mediaBlock('@media (forced-colors: active)');
    /* Badge chưa đọc: nền xanh bị ép về Canvas, viền CanvasText giữ
       hình viên thuốc quanh số. */
    expect(forced).toMatch(
      /span\.rounded-full\s*\{[^}]*border:\s*1px solid CanvasText;/,
    );
    /* Nền hover bị hệ thống loại bỏ: viền Highlight vẽ vào trong
       (không bị mép khung cuộn cắt) làm dấu hiệu rê chuột; viền
       focus bàn phím 3px tách ngoài vẫn thắng nhờ độ ưu tiên. */
    expect(forced).toMatch(
      /a:hover,\s*\n?\s*button:hover,\s*\n?\s*summary:hover\s*\{[^}]*outline:\s*2px solid Highlight;[^}]*outline-offset:\s*-2px;/,
    );
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/,
    );
    /* Hover thanh cuộn xanh vòng 1 không được thắng CanvasText. */
    expect(forced).toMatch(
      /::-webkit-scrollbar-thumb:hover\s*\{[^}]*background:\s*CanvasText;/,
    );
  });

  it('print: đệm main, liên kết và cỡ chữ bảng thắng class utility', () => {
    const print = code.slice(code.indexOf('@media print'));
    /* Shell main px-4 py-6 (0,1,0) thắng selector main trần (0,0,1);
       bản [class] mới bỏ được đệm trong lề giấy 16mm. */
    expect(print).toMatch(
      /main,\s*\n?\s*main\[class\]\s*\{[^}]*max-width:\s*none;[^}]*padding:\s*0;/,
    );
    /* Liên kết trong main mang class màu xanh + underline; in như
       chữ thường phải thắng cả hai class đó. */
    expect(print).toMatch(
      /a,\s*\n?\s*main a\[class\]\s*\{[^}]*color:\s*inherit;[^}]*text-decoration:\s*none;/,
    );
    /* Ba bảng trong src đều text-sm; 9.5pt phải thắng class đó để
       bảng vừa khổ A4 như chú thích dot-437 đã định. */
    expect(print).toMatch(
      /table,\s*\n?\s*table\[class\]\s*\{[^}]*font-size:\s*9\.5pt;/,
    );
    /* Ẩn điều hướng/nút/form và đầu bảng lặp trang giữ nguyên. */
    expect(print).toMatch(/nav,\s*\n?\s*button,\s*\n?\s*form,/);
    expect(print).toMatch(/thead\s*\{[^}]*display:\s*table-header-group/);
  });

  it('màn thấp: thẻ đăng nhập p-6 thu đệm, mục tiêu chạm 44px không đổi', () => {
    const low = mediaBlock('@media (max-height: 500px)');
    /* p-6 chỉ ở thẻ LoginForm; đệm 24px quanh form ở màn ≤500px
       đẩy nút đăng nhập khỏi khung nhìn. */
    expect(low).toMatch(/\.p-6\s*\{[^}]*padding:\s*1rem;/);
    /* Menu thả/menu hệ thống tự cuộn và đệm main vòng 4–8 giữ nguyên. */
    expect(low).toMatch(/nav li > ul\s*\{[^}]*overflow-y:\s*auto/);
    expect(low).toMatch(/details > nav[^{]*\{[^}]*overflow-y:\s*auto/);
    expect(low).toMatch(/\.py-8,\s*\n?\s*\.py-6\s*\{[^}]*padding-top:\s*1rem;/);
  });

  it('reduced-motion, iOS-zoom, chống tràn ngang vòng 1–9 giữ nguyên', () => {
    const motion = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(motion).toContain('animation-duration: 0.01ms !important');
    expect(motion).toContain('*::backdrop');
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      const block = mediaBlock(query);
      expect(block, query).toContain('font-size: 16px');
      expect(block, query).toContain('[contenteditable]');
    }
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
