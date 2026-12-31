import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 84 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: chữ và viền di
 * chuột cố định khi tương phản cưỡng bức, điều khiển tắt thật
 * khi tăng tương phản, gạch chân liên kết và vạch nhóm đang xem
 * khi in, phần tử giả ngày giờ và nút danh sách khi giảm chuyển
 * động, chữ mục chọn khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 84 S5 web-base-web');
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

describe('vòng 84 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 84 đứng sau lớp tiện ích ở đầu tệp và sau vòng 83
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 84 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 84 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 83 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 84 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 84 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: chữ, viền di chuột và gạch chân theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vòng 83 mới trả nền di chuột của nút chính và nút nguy
    // hiểm về màu nhấn hệ thống; chữ và viền di chuột khai tại
    // chỗ vẫn xanh và tối cố định trên nền hệ thống, gạch chân
    // liên kết mã người dùng và vạch dưới nhóm menu đang xem
    // cũng vậy, vạch đó là dấu hiệu thị giác duy nhất của nhóm
    // đang xem ngoài chữ đậm.
    expect(count('hover:text-[#003087]')).toBe(13);
    // Vòng 87 S2: bỏ hover:text-[#00215C] duy nhất ở co-so và
    // hover:text-[#212b32] x3 ở CatalogClient (nút phụ giữ một
    // xanh khi di chuột), còn 1 ở Shell; số đếm cập nhật tại chỗ.
    expect(count('hover:text-[#00215C]')).toBe(0);
    expect(count('hover:text-[#212b32]')).toBe(1);
    // Vòng 88 S2: bỏ hover:text-[#1F2A33] duy nhất ở liên kết mã
    // UsersClient (giữ một xanh, hover nền xám); selector
    // forced-colors trong globals.css thành thừa, S5 dọn sau.
    expect(count('hover:text-[#1F2A33]')).toBe(0);
    expect(count('hover:border-[#003087]')).toBe(18);
    expect(count('decoration-[#003087]')).toBe(1);
    expect(count('shadow-[inset_0_-4px_0_#003087]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='hover:text-[#003087]']:hover:not(:disabled):not([aria-disabled='true']),\n" +
        "  [class~='hover:text-[#00215C]']:hover:not(:disabled):not([aria-disabled='true']),\n" +
        "  [class~='hover:text-[#212b32]']:hover:not(:disabled):not([aria-disabled='true']),\n" +
        "  [class~='hover:text-[#1F2A33]']:hover:not(:disabled):not([aria-disabled='true']) {\n" +
        '    color: Highlight;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='hover:border-[#003087]']:hover:not(:disabled):not([aria-disabled='true']) {\n" +
        '    border-color: Highlight;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='decoration-[#003087]'] {\n" +
        '    text-decoration-color: LinkText;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='shadow-[inset_0_-4px_0_#003087]'] {\n" +
        '    box-shadow: inset 0 -4px 0 Highlight;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: điều khiển tắt thật đậm như tắt theo aria-disabled', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 76 và 77 mới đậm chữ, viền và nền của điều khiển tắt
    // theo aria-disabled khi người dùng yêu cầu tăng tương
    // phản; bản tắt thật khai bằng tiền tố disabled vẫn giữ chữ
    // xám, viền nhạt và nền xám rất nhạt tại chỗ, kể cả nền di
    // chuột trên điều khiển tắt thật.
    expect(count('disabled:text-[#425466]')).toBe(9);
    expect(count('disabled:text-[#4c6272]')).toBe(8);
    expect(count('disabled:text-[#5A6B76]')).toBe(2);
    expect(count('disabled:border-[#D0D7DE]')).toBe(4);
    expect(count('disabled:border-[#d0d7de]')).toBe(3);
    expect(count('disabled:border-[#d8dde0]')).toBe(3);
    expect(count('disabled:bg-[#f0f4f5]')).toBe(10);
    expect(count('disabled:bg-[#F0F4F5]')).toBe(4);
    expect(count('disabled:bg-[#e5e9ec]')).toBe(4);
    expect(count('disabled:bg-[#d8dde0]')).toBe(1);
    // Vòng 87 S2: nút nguy hiểm AppOrgAuthClient thêm
    // aria-disabled:hover:bg-[#f0f4f5] như btnDangerCls.
    expect(count('disabled:hover:bg-[#f0f4f5]')).toBe(5);
    expect(count('disabled:hover:bg-[#e5e9ec]')).toBe(4);
    expect(layerCode).toContain(
      "[class~='disabled:text-[#425466]']:disabled,\n" +
        "  [class~='disabled:text-[#4c6272]']:disabled,\n" +
        "  [class~='disabled:text-[#5A6B76]']:disabled {\n" +
        '    color: var(--his-mau3-text);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='disabled:border-[#D0D7DE]']:disabled,\n" +
        "  [class~='disabled:border-[#d0d7de]']:disabled,\n" +
        "  [class~='disabled:border-[#d8dde0]']:disabled {\n" +
        '    border-color: var(--his-mau3-control-border);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='disabled:bg-[#f0f4f5]']:disabled,\n" +
        "  [class~='disabled:bg-[#F0F4F5]']:disabled,\n" +
        "  [class~='disabled:bg-[#e5e9ec]']:disabled,\n" +
        "  [class~='disabled:bg-[#d8dde0]']:disabled,\n" +
        "  [class~='disabled:hover:bg-[#f0f4f5]']:disabled:hover,\n" +
        "  [class~='disabled:hover:bg-[#e5e9ec]']:disabled:hover {\n" +
        '    background-color: var(--his-mau3-header-grey);\n' +
        '  }',
    );
  });

  it('(3) in ấn: gạch chân liên kết và vạch nhóm đang xem thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn vòng 83 mới trả đen cho chữ cảnh báo đỏ và vạch hộp
    // lỗi; gạch chân xanh của liên kết mã người dùng và vạch
    // dưới xanh của nhóm menu đang xem vẫn in xanh thành xám
    // trung bình trên máy in đen trắng, nhạt hơn chữ đen quanh
    // nó, và vạch nhóm đang xem còn bị trình duyệt bỏ qua khi
    // không in nền nếu không khai lại màu đen rõ ràng.
    expect(layerCode).toContain(
      "[class~='decoration-[#003087]'] {\n" +
        '    text-decoration-color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='shadow-[inset_0_-4px_0_#003087]'] {\n" +
        '    box-shadow: inset 0 -4px 0 black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: phần tử giả ngày giờ và nút danh sách', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 83 đã rút phần tử giả trong
    // trang, thanh cuộn, thanh trượt, nút chọn tệp, chữ gợi ý,
    // nút tự điền và chỉ báo khóa chữ hoa, chưa chạm các trường
    // ngày giờ và nút mở danh sách gợi ý do trình duyệt tự vẽ
    // trên ô nhập ngày, giờ và ô nhập kèm danh sách.
    for (const pseudo of [
      '::-webkit-datetime-edit',
      '::-webkit-datetime-edit-fields-wrapper',
      '::-webkit-datetime-edit-text',
      '::-webkit-datetime-edit-month-field',
      '::-webkit-datetime-edit-day-field',
      '::-webkit-datetime-edit-year-field',
      '::-webkit-datetime-edit-hour-field',
      '::-webkit-datetime-edit-minute-field',
      '::-webkit-datetime-edit-second-field',
      '::-webkit-datetime-edit-ampm-field',
      '::-webkit-list-button',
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

  it('(5) con trỏ thô: chữ mục chọn và nhóm mục chọn tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập 16px chống trình duyệt di động tự phóng to đã
    // phủ ô chọn ở vòng 73 và ô chọn tệp ở vòng 83, nhưng mục
    // chọn và nhóm mục chọn trong danh sách thả xuống vẫn giữ
    // cỡ chữ nhỏ kế thừa khi danh sách mở trên thiết bị chạm.
    expect(layerCode).toContain(
      'body select option,\n' +
        '  body select optgroup {\n' +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
