import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 6 S5 web-mrqc — bổ sung lớp CSS còn thiếu thật của globals.css
 * mẫu 3 (một xanh #003087 / trắng / xám, không màu mới, không
 * gradient), đối chiếu src thật: hộp role=note của DrgGroupForm,
 * nút disabled:opacity-40/50 nhiều nơi, vùng role=search dạng div
 * và role=tablist của NoticeTabs khi in, menu details quản trị của
 * Shell ở màn thấp, select/textarea không class vẫn bị iOS phóng to.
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

describe('mrqc vòng 6 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('iOS zoom: select/textarea không class cũng đạt 16px, bản có class giữ độ ưu tiên', () => {
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      const block = mediaBlock(query);
      /* Dòng selector trần đứng riêng: phần tử không class không khớp
         select[class] của vòng 5 nên trước đây vẫn dưới 16px. */
      expect(block, query).toMatch(/^\s*select,\s*$/m);
      expect(block, query).toMatch(/^\s*textarea,\s*$/m);
      expect(block, query).toContain('select[class]');
      expect(block, query).toContain('textarea[class]');
      expect(block, query).toContain('font-size: 16px');
    }
  });

  it('màn thấp: menu hệ thống details của Shell tự cuộn, không đẩy nội dung khỏi khung nhìn', () => {
    const block = mediaBlock('@media (max-height: 500px)');
    expect(block).toMatch(
      /details > nav\s*\{[^}]*max-height:\s*calc\(100dvh - 9rem\)[^}]*overflow-y:\s*auto[^}]*overscroll-behavior:\s*contain/,
    );
    /* Menu thả xuống và textarea vòng 4 giữ nguyên. */
    expect(block).toMatch(/nav li > ul[^{]*\{[^}]*overflow-y:\s*auto/);
    expect(block).toMatch(/textarea\s*\{[^}]*max-height:\s*40dvh/);
  });

  it('forced-colors: hộp role=note còn viền CanvasText, phần tử khóa không bị opacity làm mờ thêm', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(
      /\[role='note'\][^{]*\{[^}]*border:\s*1px solid CanvasText[^}]*color:\s*CanvasText/,
    );
    /* disabled:opacity-40/50 trong src vẫn áp ở chế độ này, chồng lên
       GrayText làm chữ khóa gần như không đọc được. */
    expect(block).toMatch(/button:disabled[^{]*\{[^}]*opacity:\s*1/);
    expect(block).toContain('background: Highlight');
    expect(block).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/);
  });

  it('prefers-contrast more: viền bảng/details đậm theo viền điều khiển, phần tử khóa không mờ', () => {
    const block = mediaBlock('@media (prefers-contrast: more)');
    expect(block).toMatch(
      /\bth,\s*\n?\s*td,\s*\n?\s*details\s*\{[^}]*border-color:\s*var\(--his-mau3-control-border\)/,
    );
    expect(block).toMatch(/button:disabled[^{]*\{[^}]*opacity:\s*1/);
    expect(block).toMatch(/outline-width:\s*4px/);
  });

  it('print: ẩn vùng tìm kiếm/tablist còn sót, hộp note và mục danh sách không tách trang', () => {
    const block = code.slice(code.indexOf('@media print'));
    /* role=search dạng div và khung tablist không phải form/button nên
       trước đây vẫn lọt khung rỗng vào bản in. */
    expect(block).toContain("[role='search']");
    expect(block).toContain("[role='tablist']");
    expect(block).toMatch(/\[role='note'\][^{]*\{[^}]*break-inside:\s*avoid/);
    expect(block).toMatch(/\bli,\s*\n?\s*tr,[^{]*\{[^}]*break-inside:\s*avoid/);
    expect(block).toMatch(/\.truncate\s*\{[^}]*overflow:\s*visible\s*!important/);
  });

  it('reduced-motion vòng 1–3 giữ nguyên, không cuộn mượt ở đâu', () => {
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
