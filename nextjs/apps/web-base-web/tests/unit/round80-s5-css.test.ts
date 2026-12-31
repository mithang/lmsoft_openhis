import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 80 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: nền và chữ bảng khai cưỡng bức mức cao nhất
 * tại chỗ khi tương phản cưỡng bức, màu thanh cuộn và viền vòng
 * quay trong khung bảng khi tăng tương phản, nền và chữ tiêu đề
 * cùng chữ ô dữ liệu bảng khi in, phần tử giả nút xóa tìm, nút
 * mở lịch, góc thanh cuộn và tay nắm đổi cỡ khi giảm chuyển
 * động, và ô nhập chữ nhỏ bị lớp ghim theo bề rộng nâng lên
 * 16px trong cửa sổ hẹp chỉ dùng chuột tinh.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 80 S5 web-base-web');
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

describe('vòng 80 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 80 đứng sau lớp tiện ích ở đầu tệp và sau vòng 79
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 80 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 80 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 79 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 80 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có, trắng
    // đen in ấn hoặc thuộc tính chuyển động và cỡ chữ.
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

describe('vòng 80 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: nền và chữ bảng cưỡng bức tại chỗ theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Tám khung bảng khai nền bảng, nền tiêu đề, nền dòng và
    // chữ tiêu đề, chữ ô dữ liệu ở mức cưỡng bức cao nhất tại
    // chỗ, nên quy tắc màu hệ thống không cưỡng bức của các
    // vòng trước không thắng được; nền di chuột nút phụ cũng
    // vậy, riêng nút tắt theo aria-disabled giữ màu xám hệ
    // thống của các vòng trước.
    expect(source.split('[&_table]:!bg-white').length - 1).toBe(8);
    expect(source.split('[&_thead_th]:!bg-[#f0f4f5]').length - 1).toBe(8);
    expect(source.split('[&_tbody_tr]:!bg-white').length - 1).toBe(8);
    expect(source.split('[&_thead_th]:!text-[#1f2a33]').length - 1).toBe(4);
    expect(source.split('[&_thead_th]:!text-[#212b32]').length - 1).toBe(4);
    expect(source.split('[&_tbody_td]:!text-[#212b32]').length - 1).toBe(4);
    expect(source.split('[&_tbody_td]:!text-[#1f2a33]').length - 1).toBe(2);
    expect(source.split('[&_tbody_tr:hover]:!bg-[#f0f4f5]').length - 1).toBe(7);
    expect(source.split('[&_tbody_tr:focus-within_td]:!bg-[#f0f4f5]').length - 1).toBe(7);
    // Dấu cách đứng trước để không tính biến thể aria-disabled
    // của cùng nền di chuột ở năm nút phân trang.
    expect(source.split(' hover:!bg-[#f0f4f5]').length - 1).toBe(3);
    expect(layerCode).toContain(
      "[class~='[&_table]:!bg-white'] table,\n" +
        "  [class~='[&_thead_th]:!bg-[#f0f4f5]'] thead th,\n" +
        "  [class~='[&_tbody_tr]:!bg-white'] tbody tr {\n" +
        '    background-color: Canvas !important;\n' +
        '    color: CanvasText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:!text-[#1f2a33]'] thead th,\n" +
        "  [class~='[&_thead_th]:!text-[#212b32]'] thead th,\n" +
        "  [class~='[&_tbody_td]:!text-[#212b32]'] tbody td,\n" +
        "  [class~='[&_tbody_td]:!text-[#1f2a33]'] tbody td {\n" +
        '    color: CanvasText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_tbody_tr:hover]:!bg-[#f0f4f5]'] tbody tr:hover,\n" +
        "  [class~='[&_tbody_tr:focus-within_td]:!bg-[#f0f4f5]'] tbody tr:focus-within td {\n" +
        '    background-color: Highlight !important;\n' +
        '    color: HighlightText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_tbody_tr:hover]:!bg-[#f0f4f5]'] tbody tr:hover td {\n" +
        '    color: HighlightText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='hover:!bg-[#f0f4f5]']:hover:not(:disabled):not([aria-disabled='true']) {\n" +
        '    background-color: Highlight !important;\n' +
        '    color: HighlightText !important;\n' +
        '  }',
    );
  });

  it('tăng tương phản: màu thanh cuộn và viền vòng quay bảng cưỡng bức tại chỗ đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Hai khung bảng khai màu thanh cuộn và màu viền vòng quay
    // ở mức cưỡng bức cao nhất tại chỗ, nên thanh cuộn đậm vòng
    // 72 và vòng quay đậm vòng 68 không chạm tới được.
    expect(source.split('![scrollbar-color:#768692_#f0f4f5]').length - 1).toBe(2);
    expect(
      source.split('[&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de]').length - 1,
    ).toBe(2);
    expect(layerCode).toContain(
      "[class~='![scrollbar-color:#768692_#f0f4f5]'] {\n" +
        '    scrollbar-color: var(--his-mau3-text) var(--his-mau3-surface) !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de]']\n" +
        '    .his-crud-spinner {\n' +
        '    border-color: var(--his-mau3-control-border) !important;\n' +
        '    border-top-color: var(--his-mau3-blue) !important;\n' +
        '  }',
    );
  });

  it('in ấn: nền tiêu đề bảng cưỡng bức tại chỗ trả trắng, chữ bảng thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // Nền xám tiêu đề và chữ tối khai cưỡng bức mức cao nhất
    // tại chỗ thắng lệnh bỏ nền, chữ đen không cưỡng bức của
    // khối in cũ, nên hàng tiêu đề in xám khi trình duyệt in
    // nền và chữ bảng chưa đen hẳn trên giấy.
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:!bg-[#f0f4f5]'] thead th {\n" +
        '    background-color: white !important;\n' +
        '    color: black !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:!text-[#1f2a33]'] thead th,\n" +
        "  [class~='[&_thead_th]:!text-[#212b32]'] thead th,\n" +
        "  [class~='[&_tbody_td]:!text-[#212b32]'] tbody td,\n" +
        "  [class~='[&_tbody_td]:!text-[#1f2a33]'] tbody td {\n" +
        '    color: black !important;\n' +
        '  }',
    );
  });

  it('giảm chuyển động: nút xóa tìm, nút mở lịch, góc thanh cuộn và tay nắm đổi cỡ rút thời lượng, độ trễ, vòng lặp', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 73 tới 79 đã rút phần tử giả trong trang, lớp nền
    // hộp thoại, chuyển cảnh xem, phụ đề, thanh trượt, nút
    // chọn tệp, trang trí tìm kiếm, nút tăng giảm số cùng nút
    // hiện mật khẩu và nút xóa, nhưng nút xóa tìm, nút mở lịch,
    // góc thanh cuộn và tay nắm đổi cỡ chưa được chạm tới.
    const declarations =
      '    animation-duration: 0.01ms !important;\n' +
      '    animation-delay: 0.01ms !important;\n' +
      '    animation-iteration-count: 1 !important;\n' +
      '    transition-duration: 0.01ms !important;\n' +
      '    transition-delay: 0.01ms !important;\n' +
      '  }';
    expect(layerCode).toContain(
      '*::-webkit-search-cancel-button,\n' +
        '  *::-webkit-calendar-picker-indicator {\n' +
        declarations,
    );
    expect(layerCode).toContain(
      '*::-webkit-scrollbar-corner,\n' + '  *::-webkit-resizer {\n' + declarations,
    );
  });

  it('cửa sổ hẹp chỉ chuột tinh: ô nhập chữ nhỏ giữ nguyên, không bị lớp ghim theo bề rộng nâng lên 16px', () => {
    // Lớp ghim 16px theo bề rộng dưới 1024px áp cả cửa sổ hẹp
    // chỉ có chuột tinh, nơi không có nguy cơ trình duyệt di
    // động tự phóng to; khôi phục đúng cỡ khai 12px và 14px
    // chỉ khi có con trỏ tinh và không có con trỏ thô nào, nên
    // thiết bị cảm ứng kể cả gắn chuột vẫn giữ 16px chống
    // phóng to như vòng 73. Cỡ khai theo khổ sm chỉ khôi phục
    // từ 640px như tiện ích tại chỗ.
    expect(source.split('text-xs').length - 1).toBe(27); // vòng 82 S2: src/app hết text-xs, còn ở src/components
    expect(source.split('text-sm').length - 1).toBe(424); // vòng 82 S2: +26 text-xs và +3 text-[13px] trong src/app lên text-sm
    expect(source.split('sm:text-sm').length - 1).toBe(6);
    expect(layerCode).toContain(
      '@media (width < 1024px) and (any-pointer: fine) and (not (any-pointer: coarse)) {',
    );
    expect(layerCode).toContain(
      '@media (width < 1024px) and (min-width: 640px) and (any-pointer: fine) and\n' +
        '  (not (any-pointer: coarse)) {',
    );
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
    expect(layerCode).toContain(inputSelectors('text-xs') + '    font-size: 0.75rem;\n  }');
    expect(layerCode).toContain(inputSelectors('text-sm') + '    font-size: 0.875rem;\n  }');
    expect(layerCode).toContain(inputSelectors('sm:text-sm') + '    font-size: 0.875rem;\n  }');
  });
});
