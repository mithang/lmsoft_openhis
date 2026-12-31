import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 77 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: màu nhấn ô tích, ô chọn tròn và thanh trượt
 * đang bật khi tương phản cưỡng bức, nền tắt theo aria-disabled
 * và nền chỉ đọc khi tăng tương phản, cột bảng giới hạn bề rộng
 * khi in, cặp ảnh chuyển cảnh xem và phụ đề khi giảm chuyển
 * động, và ô nhập chữ rất lớn bị thu về 16px trên cảm ứng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 77 S5 web-base-web');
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

describe('vòng 77 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 77 đứng sau lớp tiện ích ở đầu tệp và sau vòng 76
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 77 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 77 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 76 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 77 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 77 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: màu nhấn đang bật theo Highlight, thanh trượt tắt xám hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Năm ô tích khai màu nhấn một xanh tại chỗ và lớp nền trong
    // nội dung chính cũng ghim màu nhấn xanh cho ô tích, ô chọn
    // tròn và thanh trượt đang bật; vòng 64 mới trả màu nhấn
    // xám cho ô tích và ô chọn tròn đang tắt, nên dấu tích đang
    // bật vẫn xanh cố định trên nền hệ thống, kể cả nền tối, và
    // thanh trượt tắt chưa có màu nhấn xám như ô tắt khác.
    expect(source.split('accent-[#003087]').length - 1).toBe(5);
    expect(css.split('accent-color: Highlight;').length - 1).toBe(1);
    expect(layerCode).toContain(
      "body input[type='checkbox']:not(:disabled):not([aria-disabled='true']),\n" +
        "  body input[type='radio']:not(:disabled):not([aria-disabled='true']),\n" +
        "  body input[type='range']:not(:disabled):not([aria-disabled='true']) {\n" +
        '    accent-color: Highlight;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "body input[type='range']:disabled,\n" +
        "  body input[type='range'][aria-disabled='true'] {\n" +
        '    accent-color: GrayText;\n' +
        '  }',
    );
  });

  it('tăng tương phản: nền tắt theo aria-disabled và nền chỉ đọc đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 76 đã đậm chữ và viền tắt theo aria-disabled, nhưng
    // nền tắt khai kèm tiền tố aria-disabled và nền chỉ đọc vẫn
    // xám rất nhạt, lệch nhẹ khỏi trắng nên trạng thái tắt và
    // chỉ đọc khó nhận ra khi tăng tương phản; nền di chuột
    // trên điều khiển tắt cũng khai riêng tại chỗ nên không bị
    // hàng rào điều khiển tắt của vòng 75 và 76 chạm tới.
    expect(source.split('aria-disabled:bg-[#f0f4f5]').length - 1).toBe(10);
    expect(source.split('aria-disabled:bg-[#F0F4F5]').length - 1).toBe(4);
    expect(source.split('aria-disabled:bg-[#e5e9ec]').length - 1).toBe(4);
    expect(source.split('aria-disabled:bg-[#d8dde0]').length - 1).toBe(1);
    expect(source.split('aria-disabled:!bg-[#f0f4f5]').length - 1).toBe(5);
    expect(source.split('aria-disabled:hover:bg-[#f0f4f5]').length - 1).toBe(4);
    expect(source.split('aria-disabled:hover:bg-[#e5e9ec]').length - 1).toBe(4);
    expect(source.split('aria-disabled:hover:!bg-[#f0f4f5]').length - 1).toBe(5);
    expect(source.split('read-only:bg-[#f0f4f5]').length - 1).toBe(2);
    // Nền xám tiêu đề mẫu 3 không bị ánh xạ lại khi tăng tương
    // phản như token viền; chữ chính trên nền đó đạt 12,21:1,
    // chữ một xanh đạt 10,03:1 như vòng 76 đã đo.
    expect(layerCode).toContain(
      "[class~='aria-disabled:bg-[#f0f4f5]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:bg-[#F0F4F5]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:bg-[#e5e9ec]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:bg-[#d8dde0]'][aria-disabled='true'],\n" +
        "  [class~='read-only:bg-[#f0f4f5]']:read-only {\n" +
        '    background-color: var(--his-mau3-header-grey);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:!bg-[#f0f4f5]'][aria-disabled='true'] {\n" +
        '    background-color: var(--his-mau3-header-grey) !important;\n' +
        '  }',
    );
    // Di chuột trên điều khiển tắt giữ nguyên nền tắt đã đậm,
    // không sáng lên như đang bật; bản cưỡng bức mức cao nhất
    // tại chỗ được thắng bằng cùng mức cưỡng bức.
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:bg-[#f0f4f5]'][aria-disabled='true']:hover,\n" +
        "  [class~='aria-disabled:hover:bg-[#e5e9ec]'][aria-disabled='true']:hover {\n" +
        '    background-color: var(--his-mau3-header-grey);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:!bg-[#f0f4f5]'][aria-disabled='true']:hover {\n" +
        '    background-color: var(--his-mau3-header-grey) !important;\n' +
        '  }',
    );
  });

  it('in ấn: cột bảng và nhãn lỗi giới hạn bề rộng mở hết khổ giấy', () => {
    expect(layerCode).toContain('@media print {');
    // Bảng đã bỏ bề rộng tối thiểu và mở vùng cuộn khi in từ
    // trước, nhưng ô dữ liệu giới hạn bề rộng tối đa 240px và
    // nhãn lỗi giới hạn 10rem trong nội dung chính vẫn bó cột
    // hẹp trên giấy, chữ dài xuống dòng nhiều hơn cần thiết dù
    // khổ giấy còn chỗ.
    expect(source.split('max-w-[240px]').length - 1).toBe(1);
    expect(source.split('max-w-40').length - 1).toBe(1);
    expect(layerCode).toContain(
      "main td[class~='max-w-[240px]'],\n" +
        "  main [class~='max-w-40'] {\n" +
        '    max-width: none !important;\n' +
        '  }',
    );
  });

  it('giảm chuyển động: cặp ảnh chuyển cảnh xem và phụ đề rút thời lượng, độ trễ, vòng lặp', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 74 và 75 đã phủ chuyển cảnh xem, nhóm, ảnh cũ và ảnh
    // mới, vòng 76 phủ các phần tử giả còn lại trong trang, nhưng
    // cặp ảnh chứa ảnh cũ và ảnh mới cùng phụ đề video chưa được
    // chạm tới nên hoạt hình ở đó vẫn chạy đủ thời lượng, độ trễ
    // và số vòng lặp. Tách nhóm theo mức hỗ trợ để trình duyệt
    // không hiểu một phần tử giả không bỏ cả khối.
    const declarations =
      '    animation-duration: 0.01ms !important;\n' +
      '    animation-delay: 0.01ms !important;\n' +
      '    animation-iteration-count: 1 !important;\n' +
      '    transition-duration: 0.01ms !important;\n' +
      '    transition-delay: 0.01ms !important;\n' +
      '  }';
    expect(layerCode).toContain('::view-transition-image-pair(*) {\n' + declarations);
    expect(layerCode).toContain(
      '*::cue,\n  *::cue-region {\n' + declarations,
    );
  });

  it('thiết bị cảm ứng: ô nhập chữ rất lớn giữ 20px, không bị thu về 16px chống phóng to', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Vòng 76 đã khôi phục chữ lớn 18px khai tại chỗ, nhưng cỡ
    // rất lớn 20px vẫn bị lớp chống phóng to vòng 73 thu về
    // đúng 16px trên thiết bị cảm ứng dù cỡ khai đã trên ngưỡng
    // phóng to; khôi phục đúng cỡ khai, trình duyệt di động
    // vẫn không tự phóng to. Cỡ khai theo khổ sm chỉ khôi phục
    // từ 640px như tiện ích tại chỗ.
    expect(source.split('text-xl').length - 1).toBe(7);
    expect(layerCode).toContain('@media (any-pointer: coarse) and (min-width: 640px) {');
    expect(layerCode).toContain(
      "body input[class~='text-xl']:not([type='checkbox']):not([type='radio']):not(\n" +
        "      [type='hidden']\n" +
        "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
        "  body select[class~='text-xl'],\n" +
        "  body textarea[class~='text-xl'],\n" +
        "  body [contenteditable][class~='text-xl']:not([contenteditable='false']),\n" +
        "  body [role='textbox'][class~='text-xl']:not([aria-disabled='true']),\n" +
        "  body [role='searchbox'][class~='text-xl']:not([aria-disabled='true']),\n" +
        "  body [role='spinbutton'][class~='text-xl']:not([aria-disabled='true']),\n" +
        "  body [role='combobox'][class~='text-xl']:not([aria-disabled='true']) {\n" +
        '    font-size: 1.25rem;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "body input[class~='sm:text-xl']:not([type='checkbox']):not([type='radio']):not(\n" +
        "      [type='hidden']\n" +
        "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
        "  body select[class~='sm:text-xl'],\n" +
        "  body textarea[class~='sm:text-xl'],\n" +
        "  body [contenteditable][class~='sm:text-xl']:not([contenteditable='false']),\n" +
        "  body [role='textbox'][class~='sm:text-xl']:not([aria-disabled='true']),\n" +
        "  body [role='searchbox'][class~='sm:text-xl']:not([aria-disabled='true']),\n" +
        "  body [role='spinbutton'][class~='sm:text-xl']:not([aria-disabled='true']),\n" +
        "  body [role='combobox'][class~='sm:text-xl']:not([aria-disabled='true']) {\n" +
        '    font-size: 1.25rem;\n' +
        '  }',
    );
  });
});
