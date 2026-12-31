import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 88 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: màu nhấn ô tích khi
 * tương phản cưỡng bức và khi in, nền trắng khi tiêu điểm lúc
 * tăng tương phản, phần tử giả trong của thanh tiến trình,
 * đồng hồ đo, thanh cuộn và họ Microsoft, Mozilla khi giảm
 * chuyển động, chữ nút chọn tệp khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 88 S5 web-base-web');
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

describe('vòng 88 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 88 đứng sau lớp tiện ích ở đầu tệp và sau vòng 87
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 88 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 88 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 87 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 88 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 88 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: màu nhấn ô tích theo màu nhấn hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vạch nhấn, viền di chuột và gạch chân một xanh đã theo màu
    // nhấn hệ thống ở các vòng trước, nhưng ô tích khai thẳng
    // màu nhấn xanh cố định nên dấu tích không khớp màu nhấn
    // người dùng đã chọn cho hệ thống.
    expect(count('accent-[#003087]')).toBe(5);
    expect(layerCode).toContain(
      "[class~='accent-[#003087]'] {\n" + '    accent-color: Highlight;\n' + '  }',
    );
  });

  it('(2) tăng tương phản: nền trắng khi tiêu điểm đậm về viền mẫu 3', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Nền trắng đã chọn của nhãn ô tích đã đậm về viền mẫu 3 khi
    // tăng tương phản ở vòng 87, nhưng liên kết bỏ qua khai nền
    // trắng khi tiêu điểm vẫn trùng nền trang trắng, chỉ còn
    // viền tiêu điểm phân biệt.
    expect(count('focus:bg-white')).toBe(3);
    expect(layerCode).toContain(
      "[class~='focus:bg-white']:focus {\n" +
        '    background-color: var(--his-mau3-border);\n' +
        '  }',
    );
  });

  it('(3) in ấn: màu nhấn ô tích thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn vòng 83 tới 87 mới trả đen cho chữ, viền, nút đỏ,
    // gạch chân, bóng trong và vạch nhấn một xanh; ô tích vẫn
    // in dấu tích xanh, nhạt đi trên giấy đen trắng.
    expect(count('accent-[#003087]')).toBe(5);
    expect(layerCode).toContain(
      "[class~='accent-[#003087]'] {\n" + '    accent-color: black;\n' + '  }',
    );
  });

  it('(4) giảm chuyển động: phần tử giả trong của tiến trình, đo, cuộn', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 87 đã rút phần tử giả trong
    // trang, thanh cuộn ngoài, thanh trượt, nút chọn tệp, chữ
    // gợi ý, nút tự điền, trường ngày giờ, ô màu, thanh tiến
    // trình, đồng hồ đo và họ Microsoft, Mozilla còn sót, chưa
    // chạm phần tử trong của thanh tiến trình và đồng hồ đo,
    // đoạn rãnh thanh cuộn, thanh đo họ Mozilla và phần lấp đầy
    // họ Microsoft do trình duyệt tự vẽ.
    for (const pseudo of [
      '::-webkit-progress-inner-element',
      '::-webkit-meter-inner-element',
      '::-webkit-scrollbar-track-piece',
      '::-moz-meter-bar',
      '::-ms-fill',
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

  it('(5) con trỏ thô: chữ nút chọn tệp tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập 16px chống trình duyệt di động tự phóng to loại
    // trừ trường tệp, nên nút chọn tệp thừa hưởng cỡ chữ nhỏ tại
    // chỗ của trường tệp và khó đọc khi chạm; ghim nút về 16px
    // như từng trường ngày giờ vòng 86.
    expect(layerCode).toContain(
      "body input[type='file']::file-selector-button {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
