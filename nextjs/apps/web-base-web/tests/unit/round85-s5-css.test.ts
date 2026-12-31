import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 85 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm còn sót của năm chế độ hiển thị được sửa: liên kết bỏ qua điều hướng khi tương phản cưỡng bức, viền hồng nhạt của nút nguy hiểm đang tắt khi tăng tương phản, viền đỏ bốn phía khi in, phần tử giả ô màu, thanh tiến trình, đồng hồ đo và trang trí ô chữ khi giảm chuyển động, trường ngày giờ khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 85 S5 web-base-web');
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

describe('vòng 85 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 85 đứng sau lớp tiện ích ở đầu tệp và sau vòng 83
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 85 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 85 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 84 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 85 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, giá trị chỉ là màu hệ thống, đen in ấn và token mẫu 3.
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

describe('vòng 85 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: liên kết bỏ qua điều hướng theo màu nhấn hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Liên kết bỏ qua điều hướng ở khung chính khai nền vàng,
    // chữ tối và vòng ring tối khi nhận tiêu điểm, bản ở trang
    // đăng nhập khai chữ một xanh trên nền trắng; không bản nào
    // khai màu hệ thống tại chỗ, vòng ring bằng bóng đổ còn bị
    // hệ thống loại bỏ khi tương phản cưỡng bức.
    expect(count('focus:bg-[#ffdd00]')).toBe(1);
    expect(count('focus:text-[#212b32]')).toBe(1);
    expect(count('focus:ring-[#212b32]')).toBe(1);
    expect(count('focus:text-[#003087]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='focus:bg-[#ffdd00]']:focus,\n" +
        "  [class~='focus:text-[#003087]']:focus {\n" +
        '    background-color: Highlight;\n' +
        '    color: HighlightText;\n' +
        '    outline: 3px solid Highlight;\n' +
        '    outline-offset: 2px;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: viền hồng nhạt nút nguy hiểm đang tắt đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 76, 77 và 84 mới đậm viền xám nhạt của điều khiển tắt
    // thật và tắt theo aria-disabled khi người dùng yêu cầu tăng
    // tương phản; viền hồng nhạt của nút nguy hiểm đang tắt vẫn
    // nhạt như cũ đúng lúc họ cần viền đậm hơn.
    expect(count('disabled:border-red-200')).toBe(2);
    expect(count('aria-disabled:border-red-200')).toBe(2);
    expect(layerCode).toContain(
      "[class~='disabled:border-red-200']:disabled,\n" +
        "  [class~='aria-disabled:border-red-200'][aria-disabled='true'] {\n" +
        '    border-color: var(--his-mau3-control-border);\n' +
        '  }',
    );
  });

  it('(3) in ấn: viền đỏ bốn phía thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn vòng 83 mới trả đen cho vạch trái và vạch trên hộp
    // lỗi; viền đỏ bốn phía của nút nguy hiểm và ô nhập lỗi vẫn
    // in đỏ thành xám trung bình trên máy in đen trắng, nhạt
    // hơn chữ đen quanh nó.
    expect(count('border-red-700')).toBe(4);
    expect(layerCode).toContain(
      "[class~='border-red-700'] {\n" +
        '    border-color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: phần tử giả ô màu, tiến trình, đồng hồ đo, trang trí ô chữ', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 84 đã rút phần tử giả trong
    // trang, thanh cuộn, thanh trượt, nút chọn tệp, chữ gợi ý,
    // nút tự điền, chỉ báo khóa chữ hoa, trường ngày giờ và nút
    // danh sách, chưa chạm ô màu, thanh tiến trình, đồng hồ đo
    // và khung trang trí ô chữ do trình duyệt tự vẽ.
    for (const pseudo of [
      '::-webkit-color-swatch-wrapper',
      '::-webkit-color-swatch',
      '::-moz-color-swatch',
      '::-webkit-progress-bar',
      '::-webkit-progress-value',
      '::-moz-progress-bar',
      '::-webkit-meter-bar',
      '::-webkit-meter-optimum-value',
      '::-webkit-meter-suboptimum-value',
      '::-webkit-meter-even-less-good-value',
      '::-webkit-textfield-decoration-container',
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

  it('(5) con trỏ thô: trường ngày giờ tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập 16px chống trình duyệt di động tự phóng to đã
    // phủ ô ngày ở vòng 73, mục chọn ở vòng 84, nhưng các trường
    // ngày, tháng, năm do trình duyệt tự vẽ trong ô ngày vẫn giữ
    // cỡ chữ nhỏ kế thừa khi chạm vào trên thiết bị cảm ứng.
    expect(layerCode).toContain(
      'body input::-webkit-datetime-edit,\n' +
        '  body input::-webkit-datetime-edit-fields-wrapper {\n' +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
