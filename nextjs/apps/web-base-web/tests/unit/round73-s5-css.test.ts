import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 73 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: vạch mức độ hộp lỗi và hộp thoại khi tương
 * phản cưỡng bức, gạch chân liên kết khi tăng tương phản, nút
 * mở đóng hướng dẫn cùng dòng lẻ và vạch hộp lỗi khi in, phần
 * tử giả còn lại khi giảm chuyển động, và chữ ô nhập 16px ngoài
 * ba vùng cũ trên thiết bị cảm ứng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 73 S5 web-base-web');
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

describe('vòng 73 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 73 đứng sau lớp tiện ích ở đầu tệp và sau vòng 72
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 73 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 73 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 72 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 73 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là kiểu nét, độ dày hoặc cỡ chữ.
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

describe('vòng 73 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: hộp lỗi vạch đôi, hộp thoại nguy hiểm viền trên đứt', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vạch trái đỏ hộp lỗi và vạch xanh hộp thông tin cùng bị ép
    // về một màu hệ thống; hộp thoại nguy hiểm và thông tin cùng
    // viền trên màu nhấn hệ thống tại chỗ.
    expect(source.split('border-l-red-700').length - 1).toBe(12);
    expect(source.split('border-l-[#B91C1C]').length - 1).toBe(3); // vòng 78 S5: thêm một hộp lỗi cùng lớp
    expect(source.split('border-t-red-700').length - 1).toBe(1);
    expect(layerCode).toContain(
      "[class~='border-l-red-700'],\n" +
        "  [class~='border-l-[#B91C1C]'] {\n" +
        '    border-left-style: double;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      ".his-dialog-card[class~='border-t-red-700'] {\n" +
        '    border-top-style: dashed;\n' +
        '  }',
    );
  });

  it('tăng tương phản: gạch chân liên kết chữ dày 2px như khi di chuột', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Lớp nền gạch chân liên kết chữ dày 1px, chỉ khi di chuột
    // mới dày 2px; yêu cầu tăng tương phản chưa chạm tới nó.
    expect(css).toContain('text-decoration-thickness: 1px;');
    expect(layerCode).toContain(
      "main a:not([class*='bg-']):not(.his-btn):not(.his-btn-primary) {\n" +
        '    text-decoration-thickness: 2px;\n' +
        '  }',
    );
  });

  it('in ấn: ẩn nút mở đóng hướng dẫn và dấu summary, chống dòng lẻ, vạch lỗi nét đôi', () => {
    expect(layerCode).toContain('@media print {');
    // Nội dung details đã mở sẵn khi in từ vòng 62 nhưng nút mở
    // và đóng hướng dẫn vẫn in thành điều khiển trên giấy.
    expect(source.split('group-open:hidden').length - 1).toBe(1);
    expect(source.split('Mở hướng dẫn').length - 1).toBe(1);
    expect(layerCode).toContain(
      "main details > summary > span:has(> [class~='group-open:hidden']) {\n" +
        '    display: none !important;\n' +
        '  }',
    );
    expect(layerCode).toContain('main summary::marker {\n    content: none;\n  }');
    expect(layerCode).toContain(
      'main p,\n  main li {\n    orphans: 3;\n    widows: 3;\n  }',
    );
    // Vạch trái hộp lỗi nét đôi cũng trong khối in, sau khối
    // tương phản cưỡng bức nên xuất hiện hai lần ở lớp này.
    expect(layerCode.split('border-left-style: double;').length - 1).toBe(2);
  });

  it('giảm chuyển động: phần tử giả còn lại rút thời lượng và độ trễ', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    expect(layerCode).toContain(
      '*::placeholder,\n' +
        '  *::marker,\n' +
        '  *::file-selector-button,\n' +
        '  *::-webkit-details-marker {',
    );
    expect(layerCode).toContain('animation-duration: 0.01ms !important;');
    expect(layerCode).toContain('transition-delay: 0.01ms !important;');
  });

  it('thiết bị cảm ứng: chữ ô nhập 16px ở mọi vùng, loại trừ ô không nhập chữ', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Vòng 68 mới phủ nội dung chính, khung đăng nhập và hộp
    // thoại; lớp này phủ mọi vùng của trang trên thiết bị có
    // bất kỳ con trỏ thô nào, cùng phạm vi loại trừ cũ.
    expect(layerCode).toContain('body\n    input:not(');
    expect(layerCode).toContain("body select[class],\n  body textarea[class],");
    expect(layerCode).toContain('font-size: 16px;');
    for (const excluded of ['checkbox', 'radio', 'hidden', 'range', 'color', 'file']) {
      expect(layerCode).toContain(`[type='${excluded}']`);
    }
  });
});
