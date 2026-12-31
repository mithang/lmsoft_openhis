import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 79 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: nút chính và nút phụ khai cưỡng bức mức cao
 * nhất tại chỗ khi tương phản cưỡng bức, viền ô tiêu đề bảng
 * khai cưỡng bức mức cao nhất tại chỗ khi tăng tương phản và
 * khi in, phần tử giả ô tìm kiếm, số, mật khẩu và xóa
 * khi giảm chuyển động, và ô nhập chữ lớn bị lớp ghim theo bề
 * rộng thu về 16px trong cửa sổ hẹp dùng chuột tinh.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 79 S5 web-base-web');
const nextLayer = css.slice(layerStart + 1).search(/Vòng \d+ S5 web-base-web/);
const layer = css.slice(layerStart, nextLayer === -1 ? undefined : layerStart + 1 + nextLayer);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Mốc vòng nằm trong chú thích mở đầu nên bỏ nốt phần chú thích
// đó trước khi quét mã, tránh tính màu chỉ nhắc trong chú thích.
const layerCode = layer.slice(layer.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');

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

describe('vòng 79 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 79 đứng sau lớp tiện ích ở đầu tệp và sau vòng 78
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 79 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 79 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 78 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 79 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có, đen
    // in ấn hoặc thuộc tính chuyển động và cỡ chữ.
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
    // Rà cả tệp ts, tsx và css dưới src, không chỉ globals.css;
    // tệp nhị phân như biểu tượng không thuộc phạm vi rà chữ.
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

describe('vòng 79 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: nút chính và nút phụ cưỡng bức tại chỗ theo màu nút hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Ba nút chính nền xanh đậm chữ trắng cùng nền di chuột
    // xanh sẫm hơn và ba nút phụ viền xám khai cưỡng bức mức
    // cao nhất tại chỗ, nên quy tắc màu hệ thống không cưỡng
    // bức của các vòng trước không thắng được và nút giữ màu
    // cố định trên nền hệ thống.
    expect(source.split('!bg-[#003087]').length - 1).toBe(3);
    expect(source.split('!text-white').length - 1).toBe(3);
    expect(source.split('hover:!bg-[#00215c]').length - 1).toBe(3);
    expect(source.split('!border-[#768692]').length - 1).toBe(3);
    expect(layerCode).toContain(
      "[class~='!bg-[#003087]'],\n" +
        "  [class~='!border-[#768692]'] {\n" +
        '    background-color: ButtonFace !important;\n' +
        '    color: ButtonText !important;\n' +
        '    border: 1px solid ButtonText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='hover:!bg-[#00215c]']:hover {\n" +
        '    background-color: Highlight !important;\n' +
        '    color: HighlightText !important;\n' +
        '  }',
    );
  });

  it('tăng tương phản: viền ô tiêu đề bảng cưỡng bức tại chỗ đậm về viền điều khiển', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Bảy khung bảng khai viền ô tiêu đề ở mức cưỡng bức cao
    // nhất tại chỗ với màu rất nhạt, nên quy tắc tăng tương
    // phản không cưỡng bức không chạm tới được.
    expect(source.split('[&_thead_th]:!border-[#d0d7de]').length - 1).toBe(4);
    expect(source.split('[&_thead_th]:!border-[#d8dde0]').length - 1).toBe(3);
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:!border-[#d0d7de]'] thead th,\n" +
        "  [class~='[&_thead_th]:!border-[#d8dde0]'] thead th {\n" +
        '    border-color: var(--his-mau3-control-border) !important;\n' +
        '  }',
    );
  });

  it('in ấn: viền ô tiêu đề bảng cưỡng bức tại chỗ thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // Viền ô tiêu đề khai cưỡng bức mức cao nhất tại chỗ vẫn
    // xám rất nhạt trên giấy, hàng tiêu đề mờ hơn viền ô dữ
    // liệu đen của vòng 78.
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:!border-[#d0d7de]'] thead th,\n" +
        "  [class~='[&_thead_th]:!border-[#d8dde0]'] thead th {\n" +
        '    border-color: black !important;\n' +
        '  }',
    );
  });

  it('giảm chuyển động: phần tử giả tìm kiếm, số, mật khẩu và xóa rút thời lượng, độ trễ, vòng lặp', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 73 tới 78 đã rút phần tử giả trong trang, lớp nền
    // hộp thoại, chuyển cảnh xem, phụ đề, thanh trượt và nút
    // chọn tệp, nhưng trang trí tìm kiếm, nút tăng giảm số
    // cùng nút hiện mật khẩu và nút xóa
    // chưa được chạm tới. Tách nhóm theo họ để trình duyệt
    // không hiểu một phần tử giả không bỏ cả khối.
    const declarations =
      '    animation-duration: 0.01ms !important;\n' +
      '    animation-delay: 0.01ms !important;\n' +
      '    animation-iteration-count: 1 !important;\n' +
      '    transition-duration: 0.01ms !important;\n' +
      '    transition-delay: 0.01ms !important;\n' +
      '  }';
    expect(layerCode).toContain(
      '*::-webkit-search-decoration,\n' +
        '  *::-webkit-inner-spin-button,\n' +
        '  *::-webkit-outer-spin-button {\n' +
        declarations,
    );
    expect(layerCode).toContain('*::-ms-reveal,\n  *::-ms-clear {\n' + declarations);
  });

  it('cửa sổ hẹp: ô nhập chữ lớn giữ nguyên, không bị lớp ghim theo bề rộng thu về 16px', () => {
    expect(layerCode).toContain('@media (width < 1024px) {');
    // Lớp ghim 16px theo bề rộng dưới 640px và dưới 1024px áp
    // cả cửa sổ hẹp dùng chuột tinh, trong khi khôi phục chữ
    // lớn vòng 76 tới 78 chỉ áp thiết bị cảm ứng; khôi phục
    // đúng cỡ khai dưới 1024px, trên cảm ứng giá trị trùng
    // khôi phục cũ nên không đổi hiển thị.
    expect(source.split('text-lg').length - 1).toBe(24);
    expect(source.split('text-xl').length - 1).toBe(7);
    expect(source.split('text-2xl').length - 1).toBe(28);
    expect(source.split('sm:text-lg').length - 1).toBe(1);
    expect(source.split('sm:text-2xl').length - 1).toBe(1);
    expect(source.split('sm:text-3xl').length - 1).toBe(13);
    expect(layerCode).toContain('@media (width < 1024px) and (min-width: 640px) {');
    const inputSelectors = (cls: string) =>
      `body input[class~='${cls}']:not([type='checkbox']):not([type='radio']):not(\n` +
      "      [type='hidden']\n" +
      "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
      `  body select[class~='${cls}'],\n` +
      `  body textarea[class~='${cls}'],\n` +
      `  body [contenteditable][class~='${cls}']:not([contenteditable='false']),\n` +
      `  body [role='textbox'][class~='${cls}']:not([aria-disabled='true']),\n` +
      `  body [role='searchbox'][class~='${cls}']:not([aria-disabled='true']),\n` +
      `  body [role='spinbutton'][class~='${cls}']:not([aria-disabled='true']),\n` +
      `  body [role='combobox'][class~='${cls}']:not([aria-disabled='true']) {\n`;
    expect(layerCode).toContain(inputSelectors('text-lg') + '    font-size: 1.125rem;\n  }');
    expect(layerCode).toContain(inputSelectors('text-xl') + '    font-size: 1.25rem;\n  }');
    expect(layerCode).toContain(inputSelectors('text-2xl') + '    font-size: 1.5rem;\n  }');
    expect(layerCode).toContain(inputSelectors('sm:text-lg') + '    font-size: 1.125rem;\n  }');
    expect(layerCode).toContain(inputSelectors('sm:text-2xl') + '    font-size: 1.5rem;\n  }');
    expect(layerCode).toContain(inputSelectors('sm:text-3xl') + '    font-size: 1.875rem;\n  }');
  });
});
