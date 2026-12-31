import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 94 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: vạch chia danh sách
 * khi tương phản cưỡng bức, liên kết nhận tiêu điểm khi tăng
 * tương phản, vạch chia danh sách khi in, trạng thái bắt buộc,
 * không bắt buộc và chỉ đọc khi giảm chuyển động, phần trang
 * trí tìm kiếm họ WebKit khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 94 S5 web-base-web');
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

describe('vòng 94 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 94 đứng sau lớp tiện ích ở đầu tệp và sau vòng 93
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 94 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 94 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 93 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 94 chỉ nằm ở bộ chọn khớp lớp tiện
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

  it('toàn bộ mã nguồn chữ trong src không CJK, CSS không ký tự thay thế', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const text = readFileSync(path, 'utf8');
      expect(text, path).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    }
    // Ký tự thay thế chỉ khóa trong globals.css thuộc phạm vi
    // vòng này; sáu tệp lib trên nền đã nhắc ký tự đó trong chú
    // thích mô tả dữ liệu hỏng mã hóa, ngoài phạm vi S5.
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 94 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: vạch chia danh sách theo màu chữ hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vạch chia giữa các dòng danh sách khai xám nhạt tại chỗ,
    // tăng tương phản vòng 66 đã đậm vạch này về viền điều
    // khiển mẫu 3 nhưng tương phản cưỡng bức chưa từng chạm
    // tới, nên ranh giới từng dòng vẫn dựa vào màu tác giả bị
    // hệ thống cưỡng bức thay vì màu chữ hệ thống tường minh.
    expect(count('divide-[#d8dde0]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='divide-[#d8dde0]'] > :not([hidden]) ~ :not([hidden]) {\n" +
        '    border-color: CanvasText;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: liên kết nhận tiêu điểm về một xanh mẫu 3', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 91 tới 93 đã trả liên kết đã thăm, đang bấm và di
    // chuột về xanh mẫu 3 khi tăng tương phản; liên kết đang
    // nhận tiêu điểm chưa khai riêng nên tiện ích chữ khi tiêu
    // điểm tại chỗ vẫn đổi màu liên kết khỏi một xanh mẫu 3.
    // Liên kết dạng nút có nền không bị chạm tới như quy tắc
    // lớp nền, viền tiêu điểm lớp nền vẫn giữ nguyên.
    expect(count('href=')).toBe(41);
    expect(layerCode).toContain(
      "main a:focus:not([class*='bg-']):not(.his-btn):not(.his-btn-primary) {\n" +
        '    color: var(--his-mau3-blue);\n' +
        '    text-decoration-thickness: 2px;\n' +
        '  }',
    );
  });

  it('(3) in ấn: vạch chia danh sách thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn các vòng trước mới trả đen cho chữ, viền nhấn và
    // vạch trái cảnh báo; vạch chia xám nhạt giữa các dòng
    // danh sách vẫn in xám nhạt, gần như mất trên giấy đen
    // trắng nên các dòng dính liền nhau.
    expect(count('divide-[#d8dde0]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='divide-[#d8dde0]'] > :not([hidden]) ~ :not([hidden]) {\n" +
        '    border-color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: trạng thái bắt buộc, không bắt buộc và chỉ đọc', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 93 đã rút phần tử giả trong
    // trang, do trình duyệt tự vẽ, trạng thái riêng của từng họ
    // trình duyệt và trạng thái chuẩn tự điền, hợp lệ, chữ gợi
    // ý, đã tích, tắt, đang bật, chưa chạm ba trạng thái chuẩn
    // bắt buộc, không bắt buộc và chỉ đọc. Tách từng trạng thái
    // thành khối riêng để trình duyệt không hiểu một trạng thái
    // không bỏ cả khối; trạng thái hiển thị cuối giữ nguyên.
    expect(count('required')).toBe(154);
    expect(count('readOnly')).toBe(13);
    for (const state of ['*:required', '*:optional', '*:read-only']) {
      expect(layerCode).toContain(
        state +
          ' {\n' +
          '    animation-duration: 0.01ms !important;\n' +
          '    animation-delay: 0.01ms !important;\n' +
          '    animation-iteration-count: 1 !important;\n' +
          '    transition-duration: 0.01ms !important;\n' +
          '    transition-delay: 0.01ms !important;\n' +
          '  }',
      );
    }
  });

  it('(5) con trỏ thô: trang trí tìm kiếm họ WebKit tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô tìm kiếm và nút xóa tìm đã ghim 16px chống trình
    // duyệt di động tự phóng to ở vòng 90, nhưng ba phần trang
    // trí do họ WebKit tự vẽ trong ô tìm vẫn giữ cỡ chữ nhỏ tại
    // chỗ khi chạm. Ô tìm đang dùng thật ở nhiều danh sách.
    expect(count('type="search"')).toBe(11);
    expect(layerCode).toContain(
      "body input[type='search']::-webkit-search-decoration,\n" +
        "  body input[type='search']::-webkit-search-results-button,\n" +
        "  body input[type='search']::-webkit-search-results-decoration {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
