import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 87 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm còn sót của năm chế độ hiển thị được sửa: vạch nhấn xanh khi tương phản cưỡng bức và khi in, nhãn ô tích đã chọn khi tăng tương phản, phần tử giả trang trí tìm kiếm, dấu danh sách và bong bóng kiểm tra hợp lệ khi giảm chuyển động, chữ ô nhập rất lớn khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 87 S5 web-base-web');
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

describe('vòng 87 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 87 đứng sau lớp tiện ích ở đầu tệp và sau vòng 86
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 87 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 87 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 86 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 87 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 87 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: vạch nhấn xanh theo màu nhấn hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Viền di chuột và gạch chân một xanh đã theo màu nhấn hệ
    // thống ở các vòng trước, nhưng vạch nhấn trái và trên của
    // hộp thông tin, thẻ và tiêu đề vẫn xanh cố định, không
    // khớp màu nhấn người dùng đã chọn cho hệ thống.
    expect(count('border-l-[#003087]')).toBe(122);
    expect(count('border-t-[#003087]')).toBe(25);
    expect(layerCode).toContain(
      "[class~='border-l-[#003087]'] {\n" +
        '    border-left-color: Highlight;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-t-[#003087]'] {\n" +
        '    border-top-color: Highlight;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: nhãn ô tích đã chọn đậm viền và nền', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Nhãn chưa chọn đã nhận viền điều khiển đậm khi tăng tương
    // phản, nên nhãn đã chọn chỉ còn phân biệt bằng sắc xanh của
    // viền; một nhãn đã chọn nền trắng còn trùng nền chưa chọn.
    // Viền đã chọn đậm về chữ chính và nền trắng đã chọn đậm về
    // viền mẫu 3 như nền xám đã chọn ở vòng trước.
    expect(count('has-[:checked]:border-[#003087]')).toBe(2);
    expect(count('has-[:checked]:bg-white')).toBe(1);
    expect(layerCode).toContain(
      "[class~='has-[:checked]:border-[#003087]']:has(:checked) {\n" +
        '    border-color: var(--his-mau3-text);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='has-[:checked]:bg-white']:has(:checked) {\n" +
        '    background-color: var(--his-mau3-border);\n' +
        '  }',
    );
  });

  it('(3) in ấn: vạch nhấn và viền một xanh thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn vòng 83 tới 86 mới trả đen cho chữ, viền và nút đỏ
    // cùng gạch chân, bóng trong một xanh; vạch nhấn trái,
    // trên và viền bốn phía một xanh vẫn in xanh, nhạt đi trên
    // giấy xám và máy in đen trắng.
    expect(count('border-l-[#003087]')).toBe(122);
    expect(count('border-t-[#003087]')).toBe(25);
    expect(layerCode).toContain(
      "[class~='border-l-[#003087]'] {\n" +
        '    border-left-color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-t-[#003087]'] {\n" +
        '    border-top-color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-[#003087]'] {\n" +
        '    border-color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: phần tử giả trang trí, dấu danh sách, bong bóng kiểm tra', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 86 đã rút phần tử giả trong
    // trang, thanh cuộn, thanh trượt, nút chọn tệp, chữ gợi ý,
    // nút tự điền, trường ngày giờ, ô màu, thanh tiến trình,
    // đồng hồ đo và họ Microsoft, Mozilla còn sót, chưa chạm
    // trang trí kết quả tìm kiếm, dấu đầu dòng, số thứ tự họ
    // Mozilla và bong bóng kiểm tra hợp lệ do trình duyệt tự vẽ.
    for (const pseudo of [
      '::-webkit-search-results-decoration',
      '::-moz-list-bullet',
      '::-moz-list-number',
      '::-webkit-validation-bubble',
      '::-webkit-validation-bubble-message',
      '::-webkit-validation-bubble-arrow',
      '::-webkit-validation-bubble-arrow-clipper',
      '::-webkit-validation-bubble-heading',
      '::-webkit-validation-bubble-icon',
      '::-webkit-validation-bubble-text-block',
    ]) {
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

  it('(5) con trỏ thô: chữ ô nhập rất lớn giữ nguyên, không bị thu về 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập 16px chống trình duyệt di động tự phóng to đã
    // khôi phục cỡ lớn 18px, 20px, 24px và cỡ rất lớn theo khổ
    // sm ở các vòng trước, nhưng cỡ rất lớn khai thẳng vẫn bị
    // lớp ghim thu về đúng 16px dù cỡ khai đã trên ngưỡng.
    expect(layerCode).toContain(
      "body input[class~='text-3xl']:not([type='checkbox']):not([type='radio']):not(\n" +
        "      [type='hidden']\n" +
        "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
        "  body select[class~='text-3xl'],\n" +
        "  body textarea[class~='text-3xl'],\n" +
        "  body [contenteditable][class~='text-3xl']:not([contenteditable='false']),\n" +
        "  body [role='textbox'][class~='text-3xl']:not([aria-disabled='true']),\n" +
        "  body [role='searchbox'][class~='text-3xl']:not([aria-disabled='true']),\n" +
        "  body [role='spinbutton'][class~='text-3xl']:not([aria-disabled='true']),\n" +
        "  body [role='combobox'][class~='text-3xl']:not([aria-disabled='true']) {\n" +
        '    font-size: 1.875rem;\n' +
        '  }',
    );
  });
});
