import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 8 S5 web-mrqc — bổ sung lớp CSS còn thiếu thật của globals.css
 * mẫu 3 (một xanh #003087 / trắng / xám, không màu mới, không
 * gradient), đối chiếu src thật trên nền b3e140a4d:
 * - 78 chỗ component dùng focus-visible:outline-2 (độ ưu tiên
 *   0,2,0) thắng quy tắc :focus-visible trần (0,1,0) ở
 *   prefers-contrast và forced-colors, nên viền focus dày 4px/3px
 *   vòng 1–7 không áp được cho phần lớn phần tử tương tác.
 * - Ở màn thấp, menu thả xuống (nav li > ul) và menu hệ thống
 *   (details > nav) thành khung cuộn dọc nhưng viền focus vẫn tách
 *   ra ngoài 2px nên bị mép khung cắt ở mục đầu/cuối.
 * - Khi in, khung bọc min-h-screen cao 100dvh (Shell, LoginForm)
 *   cao hơn vùng in A4 sau lề 16mm nên sinh trang trắng thừa.
 * - Thanh cuộn Firefox (scrollbar-color) ở forced-colors chưa theo
 *   màu hệ thống như thanh cuộn WebKit đã làm ở vòng 5.
 * iOS-zoom 16px và reduced-motion vòng 1–7 đã đủ (src không có
 * animate/transition) nên chỉ giữ guard, không thêm thừa.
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

describe('mrqc vòng 8 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('prefers-contrast more: viền focus 4px thắng class outline-2 của component', () => {
    const block = mediaBlock('@media (prefers-contrast: more)');
    /* :focus-visible nhân đôi đạt độ ưu tiên 0,2,0 ngang class
       focus-visible:outline-2 (78 chỗ trong src) và đứng sau
       utilities nên thắng; quy tắc trần 0,1,0 trước đây thua. */
    expect(block).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline-width:\s*4px/,
    );
    /* Viền 4px trong khung cuộn ngang phải lùi vào trong 4px,
       lùi 3px của vòng 4 còn 1px bị mép khung cắt. */
    expect(block).toMatch(
      /\.overflow-x-auto :focus-visible\s*\{[^}]*outline-offset:\s*-4px/,
    );
  });

  it('forced-colors: viền focus Highlight 3px thắng class outline-2, khung cuộn ngang vẫn lùi vào trong', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight[^}]*outline-offset:\s*2px/,
    );
    /* Quy tắc nhân đôi ở trên ngang độ ưu tiên với khung cuộn ngang
       vòng 4 và đứng sau nên sẽ ghi đè offset -3px nếu không có
       quy tắc riêng độ ưu tiên cao hơn này. */
    expect(block).toMatch(
      /\.overflow-x-auto :focus-visible:focus-visible\s*\{[^}]*outline-offset:\s*-3px/,
    );
    /* Thanh cuộn Firefox theo màu hệ thống như WebKit vòng 5. */
    expect(block).toMatch(
      /html\s*\{[^}]*scrollbar-color:\s*CanvasText Canvas/,
    );
    expect(block).toMatch(/::selection\s*\{[^}]*background:\s*Highlight/);
    expect(block).toMatch(/\[aria-disabled='true'\][^{]*\{[^}]*color:\s*GrayText/);
  });

  it('màn thấp: viền focus trong khung cuộn menu lùi vào trong, không bị mép khung cắt', () => {
    const block = mediaBlock('@media (max-height: 500px)');
    /* Menu thả xuống và menu hệ thống tự cuộn ở màn thấp (vòng
       4/6); mục đầu/cuối nhận focus phải vẽ viền vào trong như
       khung cuộn ngang vòng 4. Selector nhân đôi pseudo-class để
       thắng class focus-visible:outline-offset-2 của Shell. */
    expect(block).toMatch(
      /nav li > ul :focus-visible:focus-visible,\s*\n?\s*details > nav :focus-visible:focus-visible\s*\{[^}]*outline-offset:\s*-3px/,
    );
    expect(block).toMatch(/nav li > ul\s*\{[^}]*overflow-y:\s*auto/);
    expect(block).toMatch(/details > nav[^{]*\{[^}]*overflow-y:\s*auto/);
  });

  it('print A4: khung min-h-screen không sinh trang trắng thừa', () => {
    const block = code.slice(code.indexOf('@media print'));
    /* Shell và LoginForm bọc trang bằng min-h-screen = 100dvh;
       trên giấy 100dvh là chiều cao trang, vượt vùng in sau lề
       16mm nên nội dung ngắn vẫn tràn sang trang trắng thứ hai. */
    expect(block).toMatch(
      /\.min-h-screen\s*\{[^}]*min-height:\s*0\s*!important/,
    );
    expect(block).toMatch(/@page\s*\{[^}]*size:\s*A4[^}]*margin:\s*16mm/);
    expect(block).toMatch(/thead\s*\{[^}]*display:\s*table-header-group/);
  });

  it('iOS zoom và reduced-motion vòng 1–7 giữ nguyên, không thêm thừa', () => {
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      const block = mediaBlock(query);
      expect(block, query).toContain('font-size: 16px');
      expect(block, query).toContain('[contenteditable]');
    }
    const motion = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(motion).toContain('animation-duration: 0.01ms !important');
    expect(motion).toContain('transition-duration: 0.01ms !important');
    expect(motion).toContain('*::backdrop');
    expect(code).not.toContain('scroll-behavior: smooth');
  });

  it('ngoặc, chú thích cân bằng và không ký tự CJK', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
  });
});
