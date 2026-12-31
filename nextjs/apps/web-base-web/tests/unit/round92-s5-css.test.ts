import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 92 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: điều khiển tắt viền
 * thường khi tương phản cưỡng bức, liên kết đang bấm khi tăng
 * tương phản, chữ phụ xám khi in, trạng thái hợp lệ và chữ gợi
 * ý khi giảm chuyển động, nút mở lịch họ WebKit khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 92 S5 web-base-web');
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

describe('vòng 92 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 92 đứng sau lớp tiện ích ở đầu tệp và sau vòng 91
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 92 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 92 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 91 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 92 chỉ nằm ở bộ chọn khớp lớp tiện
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

  it('toàn bộ mã nguồn chữ trong src không CJK, CSS không ký tự thay thế', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const text = readFileSync(path, 'utf8');
      expect(text, path).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    }
    // Ký tự thay thế chỉ khóa trong globals.css thuộc phạm vi
    // vòng này; sáu tệp lib trên nền đã nhắc ký tự đó trong chú
    // thích mô tả dữ liệu hỏng mã hóa, ngoài phạm vi S5.
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 92 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: tắt viền thường có viền hệ thống khi tiêu điểm', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vòng 91 mới trả viền hệ thống cho tiện ích tắt viền khi
    // tiêu điểm; tiện ích tắt viền thường vẫn tắt viền ở mọi
    // trạng thái và chỉ khai vòng tiêu điểm bằng bóng đổ, mà
    // tương phản cưỡng bức loại bỏ bóng đổ nên khi nhận tiêu
    // điểm bằng chuột hay bằng mã không còn dấu hiệu nào.
    expect(count(' outline-none')).toBe(24);
    expect(layerCode).toContain(
      "[class~='outline-none']:focus {\n" +
        '    outline: 2px solid Highlight;\n' +
        '    outline-offset: 2px;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: liên kết đang bấm về một xanh mẫu 3', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 91 mới trả liên kết đã thăm về xanh mẫu 3 khi tăng
    // tương phản; liên kết đang bấm vẫn theo màu đang bấm mặc
    // định của trình duyệt, ngoài một xanh mẫu 3. Lớp này đứng
    // sau vòng 91 nên thắng cả khi liên kết vừa đã thăm vừa
    // đang được bấm; liên kết dạng nút có nền không bị chạm.
    expect(count('href=')).toBe(40);
    expect(layerCode).toContain(
      "main a:active:not([class*='bg-']):not(.his-btn):not(.his-btn-primary) {\n" +
        '    color: var(--his-mau3-blue);\n' +
        '  }',
    );
  });

  it('(3) in ấn: chữ phụ xám thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn các vòng trước mới trả đen cho chữ tối và chữ nhãn
    // đã tích; bốn mã chữ phụ xám vẫn in xám nhạt trên giấy
    // đen trắng, kém rõ hơn hẳn chữ chính đã thành đen.
    expect(count('text-[#4c6272]')).toBe(61);
    expect(count('text-[#425466]')).toBe(38);
    expect(count('text-[#5A6B76]')).toBe(37);
    expect(count('text-[#42525E]')).toBe(25);
    expect(layerCode).toContain(
      "[class~='text-[#4c6272]'],\n" +
        "  [class~='text-[#425466]'],\n" +
        "  [class~='text-[#5A6B76]'],\n" +
        "  [class~='text-[#42525E]'] {\n" +
        '    color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: trạng thái hợp lệ và chữ gợi ý chuẩn', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 91 đã rút phần tử giả trong
    // trang, do trình duyệt tự vẽ, trạng thái riêng của từng họ
    // trình duyệt và ba trạng thái chuẩn tự điền, hợp lệ sau
    // tương tác, chưa chạm ba trạng thái chuẩn hợp lệ, không
    // hợp lệ và đang hiện chữ gợi ý. Tách từng trạng thái thành
    // khối riêng để trình duyệt không hiểu một trạng thái không
    // bỏ cả khối; trạng thái hiển thị cuối giữ nguyên.
    expect(count('placeholder=')).toBe(19);
    for (const state of ['*:valid', '*:invalid', '*:placeholder-shown']) {
      expect(layerCode).toContain(
        state +
          ' {\n' +
          '    animation-duration: 0.01ms !important;\n' +
          '    animation-delay: 0.01ms !important;\n' +
          '    animation-iteration-count: 1 !important;\n' +
          '    transition-duration: 0.01ms !important;\n' +
          '    transition-delay: 0.01ms !important;\n' +
          '  }',
      );
    }
  });

  it('(5) con trỏ thô: nút mở lịch họ WebKit tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô ngày đã ghim 16px chống trình duyệt di động tự
    // phóng to, nút xóa trong ô đó đã ghim ở vòng 91, nhưng nút
    // mở lịch do họ WebKit tự vẽ vẫn thừa hưởng cỡ chữ nhỏ tại
    // chỗ khi chạm. Ô ngày được khai động theo loại trường nên
    // nút mở lịch vẫn đang dùng thật.
    expect(count("'date'")).toBe(6);
    expect(layerCode).toContain(
      "body input::-webkit-calendar-picker-indicator {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
