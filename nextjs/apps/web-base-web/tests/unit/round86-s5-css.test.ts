import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 86 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm còn sót của năm chế độ hiển thị được sửa: viền di chuột trên điều khiển tắt khi tương phản cưỡng bức và khi tăng tương phản, nút xác nhận nguy hiểm khi in, phần tử giả họ Microsoft và Mozilla khi giảm chuyển động, từng trường ngày giờ khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 86 S5 web-base-web');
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

describe('vòng 86 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 86 đứng sau lớp tiện ích ở đầu tệp và sau vòng 85
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 86 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 86 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 85 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 86 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 86 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: viền di chuột trên điều khiển tắt theo xám hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Viền tĩnh của nút phụ tắt theo aria-disabled đã khai xám hệ
    // thống tại chỗ, nhưng viền khi di chuột vẫn xám nhạt cố định
    // nên di chuột lên điều khiển tắt làm viền nhạt đi trên nền
    // hệ thống, ngược với trạng thái tắt phải giữ nguyên.
    expect(count('aria-disabled:hover:border-[#d0d7de]')).toBe(2);
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:border-[#d0d7de]'][aria-disabled='true']:hover {\n" +
        '    border-color: GrayText;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: viền di chuột trên điều khiển tắt đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 76, 77, 84 và 85 mới đậm viền tĩnh của điều khiển tắt;
    // viền di chuột trên nút phụ tắt vẫn xám rất nhạt đúng lúc
    // người dùng yêu cầu tăng tương phản cần viền đậm hơn.
    expect(count('aria-disabled:hover:border-[#d0d7de]')).toBe(2);
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:border-[#d0d7de]'][aria-disabled='true']:hover {\n" +
        '    border-color: var(--his-mau3-control-border);\n' +
        '  }',
    );
  });

  it('(3) in ấn: nút xác nhận nguy hiểm nền trắng chữ đen viền đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn vòng 83 và 85 mới trả đen cho chữ và viền đỏ; nút xác
    // nhận nguy hiểm nền đỏ chữ trắng vẫn in chữ trắng, mất hẳn
    // trên giấy khi trình duyệt không in nền. Chấm trạng thái
    // cùng lớp nền đỏ đã có bản in riêng từ vòng 69 nên chỉ khớp
    // phần tử nút.
    expect(count('bg-red-700')).toBe(5);
    expect(layerCode).toContain(
      "button[class~='bg-red-700'] {\n" +
        '    background-color: white;\n' +
        '    color: black;\n' +
        '    border: 1px solid black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: phần tử giả họ Microsoft và Mozilla còn sót', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 85 đã rút phần tử giả trong
    // trang, thanh cuộn, thanh trượt, nút chọn tệp, chữ gợi ý,
    // nút tự điền, trường ngày giờ, ô màu, thanh tiến trình và
    // đồng hồ đo, chưa chạm mũi tên danh sách, dấu tích, giá trị
    // thanh trượt họ Microsoft và khung tiêu điểm, nút tăng giảm
    // số họ Mozilla do trình duyệt tự vẽ.
    for (const pseudo of [
      '::-ms-expand',
      '::-ms-check',
      '::-ms-value',
      '::-ms-thumb',
      '::-ms-track',
      '::-ms-fill-lower',
      '::-ms-fill-upper',
      '::-moz-focus-inner',
      '::-moz-focus-outer',
      '::-moz-number-spin-box',
      '::-moz-number-spin-up',
      '::-moz-number-spin-down',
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

  it('(5) con trỏ thô: từng trường ngày giờ tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập 16px chống trình duyệt di động tự phóng to đã
    // phủ khung trường ngày giờ ở vòng 85, nhưng từng trường
    // ngày, tháng, năm, giờ, phút, giây, buổi và dấu phân cách
    // do trình duyệt tự vẽ vẫn giữ cỡ chữ nhỏ kế thừa khi chạm.
    expect(layerCode).toContain(
      'body input::-webkit-datetime-edit-text,\n' +
        '  body input::-webkit-datetime-edit-month-field,\n' +
        '  body input::-webkit-datetime-edit-day-field,\n' +
        '  body input::-webkit-datetime-edit-year-field,\n' +
        '  body input::-webkit-datetime-edit-hour-field,\n' +
        '  body input::-webkit-datetime-edit-minute-field,\n' +
        '  body input::-webkit-datetime-edit-second-field,\n' +
        '  body input::-webkit-datetime-edit-ampm-field {\n' +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
