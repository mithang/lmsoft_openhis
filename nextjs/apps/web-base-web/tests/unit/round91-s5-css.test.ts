import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 91 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: vòng tiêu điểm khai
 * bằng bóng đổ khi tương phản cưỡng bức, liên kết đã thăm khi
 * tăng tương phản, chữ tối khai thường khi in, nút xóa ngày giờ
 * họ WebKit khi giảm chuyển động và khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 91 S5 web-base-web');
const nextLayer =
  layerStart === -1 ? -1 : css.slice(layerStart + 1).search(/Vòng \d+ S5 web-base-web/);
const layer =
  layerStart === -1
    ? ''
    : css.slice(layerStart, nextLayer === -1 ? undefined : layerStart + 1 + nextLayer);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Mốc vòng nằm trong chú thích mở đầu nên bỏ nốt phần chú thích
// đó trước khi quét mã, tránh tính màu chỉ nhắc trong chú thích.
const layerCode =
  layerStart === -1
    ? ''
    : layer.slice(layer.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [path] : [];
  });
}
const files = sourceFiles(join(root, 'src'));
const source = files
  .filter((path) => path.endsWith('.tsx'))
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n');
const count = (needle: string) => source.split(needle).length - 1;

describe('vòng 91 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 91 đứng sau lớp tiện ích ở đầu tệp và sau vòng 90
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 91 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 91 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 90 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 91 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, giá trị chỉ là màu hệ thống, đen trắng in ấn và token
    // mẫu 3.
    const declarations = layerCode.replace(/\[class~='[^']*'\]/g, '');
    expect(declarations).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ, giảm chuyển động và chữ ô nhập vẫn được khóa', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('animation-delay: 0.01ms !important;');
    expect(css).toContain('@media (any-pointer: coarse) {');
    expect(css).toContain('font-size: 16px;');
  });

  it('toàn bộ mã nguồn chữ trong src không CJK, không ký tự thay thế', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const text = readFileSync(path, 'utf8');
      expect(text, path).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
      expect(text, path).not.toContain('\uFFFD');
    }
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 91 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: tiêu điểm khai bằng bóng đổ có viền hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Nhiều điều khiển tắt viền tiêu điểm tại chỗ và chỉ khai
    // vòng tiêu điểm bằng bóng đổ, mà tương phản cưỡng bức loại
    // bỏ bóng đổ nên khi nhận tiêu điểm không còn dấu hiệu nào;
    // trả viền nhấn hệ thống như các lớp tiêu điểm trước.
    expect(count('focus:outline-none')).toBe(54);
    expect(layerCode).toContain(
      "[class~='focus:outline-none']:focus {\n" +
        '    outline: 2px solid Highlight;\n' +
        '    outline-offset: 2px;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: liên kết đã thăm về một xanh mẫu 3', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Liên kết nội dung không khai màu chữ tại chỗ vẫn theo màu
    // đã thăm mặc định của trình duyệt, ngoài một xanh mẫu 3 và
    // nhạt hơn chữ thường xung quanh; khi tăng tương phản trả
    // về xanh mẫu 3 như liên kết thường, gạch chân dày vòng
    // trước vẫn giữ để phân biệt liên kết.
    expect(count('href=')).toBe(40);
    expect(layerCode).toContain(
      "main a:visited:not([class*='bg-']):not(.his-btn):not(.his-btn-primary) {\n" +
        '    color: var(--his-mau3-blue);\n' +
        '  }',
    );
  });

  it('(3) in ấn: chữ tối khai thường thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn các vòng trước mới trả đen cho chữ tối khai hoa,
    // biến thể có tiền tố và chữ nhãn đã tích; chữ tối khai
    // thường cả ba cách viết hoa thường vẫn in xám đậm thay vì
    // đen trên giấy đen trắng.
    expect(count('text-[#212b32]')).toBe(125);
    expect(count('text-[#1f2a33]')).toBe(65);
    expect(count('text-[#1F2A33]')).toBe(118);
    expect(layerCode).toContain(
      "[class~='text-[#212b32]'],\n" +
        "  [class~='text-[#1f2a33]'],\n" +
        "  [class~='text-[#1F2A33]'] {\n" +
        '    color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: nút xóa ngày giờ họ WebKit', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 90 đã rút phần tử giả trong
    // trang, do trình duyệt tự vẽ và trạng thái riêng của từng
    // họ trình duyệt, chưa chạm nút xóa do họ WebKit tự vẽ
    // trong ô ngày giờ, nơi trình duyệt tự vẽ dấu hiệu kèm
    // chuyển động. Ô mật khẩu vẫn khai tự điền mật khẩu hiện
    // tại nên họ nút xóa và hiện mật khẩu vẫn đang dùng thật.
    expect(count('autoComplete="current-password"')).toBe(1);
    expect(layerCode).toContain(
      '*::-webkit-clear-button {\n' +
        '    animation-duration: 0.01ms !important;\n' +
        '    animation-delay: 0.01ms !important;\n' +
        '    animation-iteration-count: 1 !important;\n' +
        '    transition-duration: 0.01ms !important;\n' +
        '    transition-delay: 0.01ms !important;\n' +
        '  }',
    );
  });

  it('(5) con trỏ thô: nút xóa ngày giờ họ WebKit tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô ngày giờ đã ghim 16px chống trình duyệt di động tự
    // phóng to, nhưng nút xóa do họ WebKit tự vẽ trong ô đó
    // vẫn thừa hưởng cỡ chữ nhỏ tại chỗ khi chạm; nút đó mới
    // được chạm ở giảm chuyển động của chính vòng này.
    expect(count('type="search"')).toBe(11);
    expect(layerCode).toContain(
      "body input::-webkit-clear-button {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
