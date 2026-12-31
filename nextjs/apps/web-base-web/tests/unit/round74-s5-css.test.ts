import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 74 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: điều khiển tắt gốc khi tương phản cưỡng bức,
 * chữ xanh nhạt trên thanh trên và mờ hậu cảnh hộp thoại khi
 * tăng tương phản, tiêu đề khối và cặp thuật ngữ khi in, phần
 * tử giả hộp thoại và chuyển cảnh khi giảm chuyển động, và vùng
 * chữ sửa trực tiếp trên thiết bị cảm ứng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 74 S5 web-base-web');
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

describe('vòng 74 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 74 đứng sau lớp tiện ích ở đầu tệp và sau vòng 73
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 74 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 74 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 73 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 74 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có hoặc
    // thuộc tính ngắt trang và cỡ chữ.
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

describe('vòng 74 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: điều khiển tắt gốc chữ và viền GrayText', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vòng 62 trả chữ và viền cho aria-disabled, vòng 65 cho ô
    // chỉ đọc, vòng 64 màu nhấn ô tích tắt; điều khiển tắt gốc
    // mang tiện ích màu chữ tại chỗ vẫn bị ép về chữ hệ thống
    // thường nên trông như đang bật.
    expect(source.split('disabled').length - 1).toBeGreaterThan(200);
    expect(layerCode).toContain(
      'button:disabled,\n' +
        '  input:disabled,\n' +
        '  select:disabled,\n' +
        '  textarea:disabled {\n' +
        '    color: GrayText;\n' +
        '    border-color: GrayText;\n' +
        '  }',
    );
  });

  it('tăng tương phản: chữ xanh nhạt trên thanh trên về trắng, bỏ mờ hậu cảnh', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Hai dòng chữ phụ trên thanh trên xanh đậm khai xanh rất
    // nhạt tại chỗ, vòng 66 mới đậm chữ phụ trên nền trắng;
    // hậu cảnh hộp thoại mờ 3px cũng chưa tắt khi tăng tương
    // phản như đã tắt khi tương phản cưỡng bức.
    expect(source.split('text-[#C2DCEC]').length - 1).toBe(1);
    expect(source.split('text-[#EAF4FA]').length - 1).toBe(1);
    expect(css).toContain('backdrop-filter: blur(3px);');
    expect(layerCode).toContain(
      "[class~='text-[#C2DCEC]'],\n" +
        "  [class~='text-[#EAF4FA]'] {\n" +
        '    color: var(--his-mau3-surface);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      '.his-dialog-backdrop {\n    backdrop-filter: none;\n  }',
    );
  });

  it('in ấn: tiêu đề khối và thuật ngữ không tách khỏi nội dung theo sau', () => {
    expect(layerCode).toContain('@media print {');
    // Tiêu đề h1 tới h3 đã chống tách cuối trang từ lớp nền,
    // nhưng summary của khối hướng dẫn đã mở khi in và cặp
    // thuật ngữ, định nghĩa trong danh sách mô tả chưa có.
    // Bốn summary: hai trong nội dung chính, hai ở khung điều
    // hướng đã ẩn hẳn khi in nên quy tắc chỉ nhắm main.
    expect(source.split('<summary').length - 1).toBe(4);
    expect(source.split('<dt').length - 1).toBe(12);
    expect(source.split('<dd').length - 1).toBe(12);
    expect(layerCode).toContain(
      'main summary,\n  main dt {\n    break-after: avoid;\n  }',
    );
    expect(layerCode).toContain('main dd {\n    break-inside: avoid;\n  }');
  });

  it('giảm chuyển động: phần tử giả hộp thoại và chuyển cảnh rút thời lượng', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 44, 68 và 73 đã rút thời lượng và độ trễ của phần
    // tử, hai phần tử giả trước sau và các phần tử giả còn lại
    // trong trang; lớp nền hộp thoại gốc và chuyển cảnh xem
    // chưa được chạm tới.
    expect(layerCode).toContain(
      '*::backdrop,\n' +
        '  ::view-transition,\n' +
        '  ::view-transition-group(*),\n' +
        '  ::view-transition-old(*),\n' +
        '  ::view-transition-new(*) {',
    );
    expect(layerCode).toContain('animation-duration: 0.01ms !important;');
    expect(layerCode).toContain('transition-delay: 0.01ms !important;');
  });

  it('thiết bị cảm ứng: vùng chữ sửa trực tiếp cũng tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Vòng 73 đã phủ ô nhập, ô chọn và vùng chữ ở mọi vùng của
    // trang; vùng sửa trực tiếp nhận tiêu điểm nhập chữ như ô
    // nhập nên cũng bị trình duyệt di động tự phóng to nếu cỡ
    // chữ nhỏ hơn 16px. Hiện chưa nơi nào dùng, lớp này là hàng
    // rào chống hồi quy cùng phạm vi với vòng 73.
    expect(source).not.toContain('contentEditable');
    expect(layerCode).toContain(
      "body [contenteditable]:not([contenteditable='false']) {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
