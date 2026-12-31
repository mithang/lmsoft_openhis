import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 89 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: di chuột lên nút
 * tắt theo aria-disabled khai màu hoa khi tương phản cưỡng
 * bức, nền trắng khi di chuột lúc tăng tương phản, chữ tối
 * khai hoa khi in, trạng thái tự điền và kiểm tra hợp lệ họ
 * Mozilla khi giảm chuyển động, chữ nút chọn tệp họ WebKit cũ
 * khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 89 S5 web-base-web');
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

describe('vòng 89 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 89 đứng sau lớp tiện ích ở đầu tệp và sau vòng 88
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 89 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 89 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 88 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 89 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 89 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: di chuột nút tắt aria-disabled khai hoa', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Nút tắt theo aria-disabled khai nền và viền di chuột bằng
    // mã hoa chưa từng được lớp nào chạm tới, nên khi tương
    // phản cưỡng bức nút tắt vẫn đổi nền lúc di chuột như nút
    // còn dùng được; trả nền hệ thống và viền chữ mờ hệ thống.
    expect(count('aria-disabled:hover:bg-[#F0F4F5]')).toBe(2);
    expect(count('aria-disabled:hover:border-[#D0D7DE]')).toBe(2);
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:bg-[#F0F4F5]'][aria-disabled='true']:hover {\n" +
        '    background-color: Canvas;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:border-[#D0D7DE]'][aria-disabled='true']:hover {\n" +
        '    border-color: GrayText;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: nền trắng khi di chuột đậm về viền mẫu 3', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Nền trắng khi tiêu điểm đã đậm về viền mẫu 3 ở vòng 88,
    // nhưng nhãn ô tích khai nền trắng khi di chuột vẫn trùng
    // nền trang trắng, chỉ còn viền phân biệt.
    expect(count('hover:bg-white')).toBe(1);
    expect(layerCode).toContain(
      "[class~='hover:bg-white']:hover {\n" +
        '    background-color: var(--his-mau3-border);\n' +
        '  }',
    );
  });

  it('(3) in ấn: chữ tối khai hoa thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn các vòng trước mới trả đen cho chữ tối khai thường
    // và các biến thể có tiền tố; dòng chữ tối khai hoa duy
    // nhất vẫn in xám đậm thay vì đen trên giấy đen trắng.
    expect(count('text-[#212B32]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='text-[#212B32]'] {\n" + '    color: black;\n' + '  }',
    );
  });

  it('(4) giảm chuyển động: trạng thái tự điền và hợp lệ họ Mozilla', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 88 đã rút phần tử giả trong
    // trang và do trình duyệt tự vẽ, chưa chạm trạng thái tự
    // điền của WebKit và hai trạng thái kiểm tra hợp lệ của
    // Mozilla, nơi trình duyệt tự vẽ dấu hiệu kèm chuyển động.
    for (const pseudo of [':-webkit-autofill', ':-moz-ui-invalid', ':-moz-submit-invalid']) {
      expect(layerCode).toContain(
        `*${pseudo} {\n` +
          '    animation-duration: 0.01ms !important;\n' +
          '    animation-delay: 0.01ms !important;\n' +
          '    animation-iteration-count: 1 !important;\n' +
          '    transition-duration: 0.01ms !important;\n' +
          '    transition-delay: 0.01ms !important;\n' +
          '  }',
      );
    }
  });

  it('(5) con trỏ thô: chữ nút chọn tệp họ WebKit cũ tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ nút chọn tệp chuẩn đã ghim 16px ở vòng 88, nhưng nút
    // do họ WebKit cũ tự vẽ qua phần tử giả riêng vẫn thừa
    // hưởng cỡ chữ nhỏ tại chỗ của trường tệp khi chạm.
    expect(layerCode).toContain(
      "body input[type='file']::-webkit-file-upload-button {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
