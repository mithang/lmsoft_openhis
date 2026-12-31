import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 76 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: nút gốc của ô tìm, ô ngày và ô số khi tương
 * phản cưỡng bức, chữ và viền tắt theo aria-disabled cùng nền di
 * chuột cưỡng bức khi tăng tương phản, vùng cuộn dọc bị cắt khi
 * in, phần tử giả còn lại khi giảm chuyển động, và ô nhập chữ
 * lớn bị thu về 16px trên thiết bị cảm ứng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 76 S5 web-base-web');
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

describe('vòng 76 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 76 đứng sau lớp tiện ích ở đầu tệp và sau vòng 75
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 76 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 76 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 75 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 76 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có hoặc
    // thuộc tính ngắt trang, chuyển động và cỡ chữ.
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

describe('vòng 76 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: nút gốc của ô tìm, ô ngày, ô số theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Mười một ô tìm gốc, ô ngày và ô số khai qua cấu hình trường
    // đều có nút gốc của trình duyệt; các vòng trước chưa chạm
    // các phần tử giả này nên nút xóa tìm, nút mở lịch và nút
    // tăng giảm số còn mờ theo mặc định trên nền hệ thống.
    expect(source.split('type="search"').length - 1).toBe(11);
    expect(css.split('::-webkit-search-cancel-button').length - 1).toBe(2);
    expect(css.split('::-webkit-calendar-picker-indicator').length - 1).toBe(2);
    expect(layerCode).toContain(
      'body input::-webkit-search-cancel-button,\n' +
        '  body input::-webkit-search-decoration,\n' +
        '  body input::-webkit-calendar-picker-indicator,\n' +
        '  body input::-webkit-inner-spin-button,\n' +
        '  body input::-webkit-outer-spin-button {\n' +
        '    color: CanvasText;\n' +
        '    opacity: 1;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      'body input:disabled::-webkit-search-cancel-button,\n' +
        '  body input:disabled::-webkit-search-decoration,\n' +
        '  body input:disabled::-webkit-calendar-picker-indicator,\n' +
        '  body input:disabled::-webkit-inner-spin-button,\n' +
        '  body input:disabled::-webkit-outer-spin-button {\n' +
        '    color: GrayText;\n' +
        '    opacity: 1;\n' +
        '  }',
    );
    // Nút hiện mật khẩu và nút xóa của Edge tách khối riêng để
    // trình duyệt không hiểu phần tử giả lạ không bỏ cả khối
    // WebKit ở trên.
    expect(layerCode).toContain(
      'body input::-ms-reveal,\n' +
        '  body input::-ms-clear {\n' +
        '    color: CanvasText;\n' +
        '    opacity: 1;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      'body input:disabled::-ms-reveal,\n' +
        '  body input:disabled::-ms-clear {\n' +
        '    color: GrayText;\n' +
        '    opacity: 1;\n' +
        '  }',
    );
  });

  it('tăng tương phản: chữ, viền tắt theo aria-disabled và nền di chuột cưỡng bức đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Chữ phụ và viền nhạt khai kèm tiền tố aria-disabled nên
    // không khớp bộ chọn nguyên tên lớp của vòng trước; nền di
    // chuột cưỡng bức mức cao nhất cũng lọt khỏi vòng 75.
    expect(source.split('aria-disabled:text-[#425466]').length - 1).toBe(9);
    expect(source.split('aria-disabled:text-[#4c6272]').length - 1).toBe(8);
    expect(source.split('aria-disabled:text-[#5A6B76]').length - 1).toBe(2);
    expect(source.split('aria-disabled:!text-[#425466]').length - 1).toBe(5);
    expect(source.split('aria-disabled:border-[#D0D7DE]').length - 1).toBe(4);
    expect(source.split('aria-disabled:border-[#d8dde0]').length - 1).toBe(3);
    expect(source.split('aria-disabled:border-[#d0d7de]').length - 1).toBe(3);
    expect(source.split('aria-disabled:!border-[#d0d7de]').length - 1).toBe(5);
    expect(source.split('hover:!bg-[#f0f4f5]').length - 1).toBe(8);
    expect(layerCode).toContain(
      "[class~='aria-disabled:text-[#425466]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:text-[#4c6272]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:text-[#5A6B76]'][aria-disabled='true'] {\n" +
        '    color: var(--his-mau3-text);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:!text-[#425466]'][aria-disabled='true'] {\n" +
        '    color: var(--his-mau3-text) !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:border-[#D0D7DE]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:border-[#d8dde0]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:border-[#d0d7de]'][aria-disabled='true'] {\n" +
        '    border-color: var(--his-mau3-control-border);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:!border-[#d0d7de]'][aria-disabled='true'] {\n" +
        '    border-color: var(--his-mau3-control-border) !important;\n' +
        '  }',
    );
    // Nền xám tiêu đề mẫu 3 không bị ánh xạ lại khi tăng tương
    // phản như token viền; chữ một xanh trên nền đó đạt 10,03:1,
    // chữ chính đạt 12,21:1. Điều khiển tắt không nhận nền di
    // chuột như đang bật.
    expect(layerCode).toContain(
      "[class~='hover:!bg-[#f0f4f5]']:hover:not(:disabled):not([aria-disabled='true']) {\n" +
        '    background-color: var(--his-mau3-header-grey) !important;\n' +
        '  }',
    );
  });

  it('in ấn: vùng cuộn dọc trong nội dung chính mở hết, không cắt mục trên giấy', () => {
    expect(layerCode).toContain('@media print {');
    // Khung bảng CRUD đã mở hết chiều cao khi in từ trước, nhưng
    // vùng chọn cuộn dọc giới hạn chiều cao trong nội dung chính
    // vẫn cắt các mục ngoài khung nhìn trên giấy. Hộp thoại đã
    // ẩn khi in nên loại trừ để không dựng lại lớp phủ.
    expect(source.split('overflow-y-auto').length - 1).toBe(6);
    expect(source.split('max-h-72').length - 1).toBe(1);
    expect(source.split('max-h-96').length - 1).toBe(1);
    expect(layerCode).toContain(
      "main [class~='overflow-y-auto']:not(.his-dialog-backdrop):not(.his-dialog-card) {\n" +
        '    max-height: none !important;\n' +
        '    overflow-y: visible !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "main [class~='max-h-72'],\n" +
        "  main [class~='max-h-96'] {\n" +
        '    max-height: none !important;\n' +
        '  }',
    );
  });

  it('giảm chuyển động: phần tử giả còn lại rút thời lượng, độ trễ và số vòng lặp', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 73 tới 75 đã phủ phần tử giả gợi ý, dấu đầu mục, nút
    // chọn tệp, lớp nền hộp thoại và chuyển cảnh xem; vùng chọn
    // chữ, dòng và chữ đầu, nội dung khối details, thanh cuộn tùy
    // biến cùng dấu lỗi chính tả, ngữ pháp và đích liên kết còn
    // sót. Tách nhóm theo mức hỗ trợ để trình duyệt không hiểu
    // một phần tử giả không bỏ cả khối.
    const declarations =
      '    animation-duration: 0.01ms !important;\n' +
      '    animation-delay: 0.01ms !important;\n' +
      '    animation-iteration-count: 1 !important;\n' +
      '    transition-duration: 0.01ms !important;\n' +
      '    transition-delay: 0.01ms !important;\n' +
      '  }';
    expect(layerCode).toContain(
      '*::selection,\n  *::first-letter,\n  *::first-line {\n' + declarations,
    );
    expect(layerCode).toContain('*::details-content {\n' + declarations);
    expect(layerCode).toContain(
      '*::grammar-error,\n  *::spelling-error,\n  *::target-text {\n' + declarations,
    );
    expect(layerCode).toContain(
      '*::-webkit-scrollbar,\n' +
        '  *::-webkit-scrollbar-track,\n' +
        '  *::-webkit-scrollbar-thumb {\n' +
        declarations,
    );
  });

  it('thiết bị cảm ứng: ô nhập chữ lớn giữ 18px, không bị thu về 16px chống phóng to', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Ô tra cứu chẩn đoán khai chữ 18px từ khổ sm, nhưng lớp
    // chống phóng to vòng 73 ghim mọi ô nhập về đúng 16px trên
    // thiết bị cảm ứng nên máy tính bảng cảm ứng bị thu chữ.
    // Khôi phục đúng cỡ khai tại chỗ, vẫn trên ngưỡng 16px nên
    // trình duyệt di động không tự phóng to.
    expect(source.split('sm:text-lg').length - 1).toBe(1);
    expect(layerCode).toContain('@media (any-pointer: coarse) and (min-width: 640px) {');
    expect(layerCode).toContain(
      "body input[class~='sm:text-lg']:not([type='checkbox']):not([type='radio']):not(\n" +
        "      [type='hidden']\n" +
        "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
        "  body select[class~='sm:text-lg'],\n" +
        "  body textarea[class~='sm:text-lg'],\n" +
        "  body [contenteditable][class~='sm:text-lg']:not([contenteditable='false']),\n" +
        "  body [role='textbox'][class~='sm:text-lg']:not([aria-disabled='true']),\n" +
        "  body [role='searchbox'][class~='sm:text-lg']:not([aria-disabled='true']),\n" +
        "  body [role='spinbutton'][class~='sm:text-lg']:not([aria-disabled='true']),\n" +
        "  body [role='combobox'][class~='sm:text-lg']:not([aria-disabled='true']) {\n" +
        '    font-size: 1.125rem;\n' +
        '  }',
    );
    // Cùng hàng rào cho cỡ chữ lớn khai không theo khổ màn hình.
    expect(layerCode).toContain(
      "body input[class~='text-lg']:not([type='checkbox']):not([type='radio']):not(\n" +
        "      [type='hidden']\n" +
        "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
        "  body select[class~='text-lg'],\n" +
        "  body textarea[class~='text-lg'],\n" +
        "  body [contenteditable][class~='text-lg']:not([contenteditable='false']),\n" +
        "  body [role='textbox'][class~='text-lg']:not([aria-disabled='true']),\n" +
        "  body [role='searchbox'][class~='text-lg']:not([aria-disabled='true']),\n" +
        "  body [role='spinbutton'][class~='text-lg']:not([aria-disabled='true']),\n" +
        "  body [role='combobox'][class~='text-lg']:not([aria-disabled='true']) {\n" +
        '    font-size: 1.125rem;\n' +
        '  }',
    );
  });
});
