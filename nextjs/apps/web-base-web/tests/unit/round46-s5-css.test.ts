import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 46 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang dính trên, không thanh bên,
 * nội dung trải hết màn hình, trắng trong nghiêm túc, một màu
 * xanh, không chuyển màu; in ấn mở hết khung cuộn bảng (trần
 * chiều cao dvh vòng 45 không kẹp bảng khi in), tiêu điểm trong
 * danh mục thả xuống vẽ vào trong mép và vàng trên mục đang xem
 * nền đậm, đệm vùng an toàn hai bên khi điện thoại xoay ngang,
 * phương tiện và tiêu đề mã dài không tràn ngang, bảng thường
 * điện thoại thu đệm ngang ô như bảng CRUD.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
// Vòng 54 S1: lát cắt lớp phải chặn ở mốc vòng sau, nếu không
// màu xám của lớp vòng 49/52 bị tính nhầm vào lớp vòng 46.
const layer = css.slice(
  css.indexOf('Vòng 46 S5 web-base-web'),
  css.indexOf('Vòng 49 S2 web-base-web'),
);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 46 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    // Sau khi bỏ chú thích không còn dấu đóng chú thích sót lại.
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
  });

  it('một xanh #003087, không chuyển màu, nội dung trải hết màn hình', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    expect(css).toContain('overflow-x: clip;');
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    // Lớp vòng 46 không tự mang màu lạc tông nào ngoài xanh mẫu 3,
    // vàng tiêu điểm trên nền đậm và trắng/đen in ấn.
    const layerColors = new Set(
      [...layer.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()),
    );
    expect([...layerColors]).toEqual(['#003087']);
    // Vàng tiêu điểm và trắng/đen in ấn đi qua token/từ khóa sẵn có.
    expect(css).toContain('--his-focus-on-dark: #ffdd00;');
  });
});

describe('vòng 46 S5 — in ấn không kẹp bảng, không khối màu đậm', () => {
  it('khung cuộn bảng bỏ trần chiều cao dvh và mở cuộn khi in', () => {
    // Trần dvh vòng 45 vẫn còn cho màn hình...
    expect(css).toContain('max-height: min(70dvh, 640px);');
    // ...nhưng lớp in ấn vòng 46 đứng sau nên thắng khi in.
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain('.his-crud-scroll,');
    expect(print).toContain('.his-crud-table > div,');
    expect(print).toContain('.his-table-wrap,');
    expect(print).toContain('main .overflow-x-auto {');
    expect(print).toContain('max-height: none;\n    overflow: visible;');
    expect(css.indexOf('Vòng 46 S5')).toBeGreaterThan(
      css.indexOf('max-height: min(70dvh, 640px);'),
    );
  });

  it('dải giới thiệu đăng nhập trả giấy trắng chữ đen, không giữ màu', () => {
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain('.his-login-hero {');
    expect(print).toContain('background: white;');
    expect(print).toContain('color: black;');
    expect(print).toContain('print-color-adjust: economy;');
    expect(contrast('000000', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 46 S5 — tiêu điểm danh mục và vùng an toàn ngang', () => {
  it('tiêu điểm trong danh mục thả xuống vẽ vào trong, vàng trên mục đang xem', () => {
    expect(layer).toContain('.his-menu-details > ul :focus-visible,');
    expect(layer).toContain('.his-nav-details > nav :focus-visible {');
    expect(layer).toContain(
      'outline: 3px solid #003087;\n  outline-offset: -3px;',
    );
    expect(layer).toContain(
      ".his-menu-details > ul a[aria-current='page']:focus-visible,",
    );
    expect(layer).toContain('outline-color: var(--his-focus-on-dark);');
    expect(contrast('ffdd00', '003087')).toBeGreaterThanOrEqual(3);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('điện thoại hẹp đệm ngang theo vùng an toàn hai bên', () => {
    expect(layer).toContain('@media (width < 640px)');
    expect(layer).toContain('.his-main,');
    expect(layer).toContain('.his-topbar > div,');
    expect(layer).toContain('.his-footer {');
    expect(layer).toContain(
      'padding-left: max(1rem, env(safe-area-inset-left));',
    );
    expect(layer).toContain(
      'padding-right: max(1rem, env(safe-area-inset-right));',
    );
    expect(layer).toContain('.his-bottom-nav {');
    // Đệm vùng an toàn dưới của vòng trước vẫn còn.
    expect(css).toContain('env(safe-area-inset-bottom)');
  });
});

describe('vòng 46 S5 — tràn ngang và bảng dày điện thoại', () => {
  it('phương tiện không vượt khung, tiêu đề mã dài xuống dòng', () => {
    expect(layer).toContain('main :where(svg, video, iframe, canvas) {');
    expect(layer).toContain('max-width: calc(100%);');
    expect(layer).toContain(
      ':where(main h1, main h2, main h3, main h4, main caption) {',
    );
    expect(layer).toContain('overflow-wrap: anywhere;');
    // Ảnh đã bị giới hạn từ lớp trước, giữ nguyên.
    expect(css).toContain(':where(main img)');
  });

  it('bảng thường điện thoại thu đệm ngang ô bằng bảng CRUD', () => {
    const mobile = layer.slice(layer.lastIndexOf('@media (width < 640px)'));
    expect(mobile).toContain('main :where(th, td) {');
    expect(mobile).toContain('padding-left: 0.625rem;');
    expect(mobile).toContain('padding-right: 0.625rem;');
    // Bảng rộng vẫn cuộn trong khung chứa, trang không tràn ngang.
    expect(css).toContain('overflow-x: auto;');
    expect(css).toContain('overflow-x: clip;');
  });
});
