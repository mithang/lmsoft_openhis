import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 95 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm cụm
 * còn sót của năm chế độ hiển thị được sửa: viền nhạt bốn phía
 * khi tương phản cưỡng bức, viền nhạt viết hoa khi tăng tương
 * phản, viền nhạt bốn phía khi in, trạng thái mặc định, chưa
 * xác định và ghi được khi giảm chuyển động, tay kéo giãn ô
 * chữ nhiều dòng cùng khung trang trí ô chữ họ WebKit khi con
 * trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 95 S5 web-base-web');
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

describe('vòng 95 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 95 đứng sau lớp tiện ích ở đầu tệp và sau vòng 94
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 95 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 95 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 94 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 95 chỉ nằm ở bộ chọn khớp lớp tiện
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

describe('vòng 95 S5 — năm cụm còn sót của năm chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: viền nhạt bốn phía theo màu chữ hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Viền điều khiển đậm và vạch chia danh sách đã theo màu hệ
    // thống ở các vòng trước, nhưng năm mã viền nhạt bốn phía
    // khai tại chỗ chưa từng được chạm tới khi tương phản cưỡng
    // bức, nên ranh giới thẻ và hộp vẫn dựa vào màu tác giả bị
    // hệ thống cưỡng bức thay vì màu chữ hệ thống tường minh.
    // Vạch nhấn trái và trên một xanh khai lại sau viền chung
    // để không bị viền chung lấn mất dấu nhấn hệ thống.
    expect(count('border-[#d8dde0]')).toBe(69);
    expect(count('border-[#D0D7DE]')).toBe(158);
    expect(count('border-[#d0d7de]')).toBe(51);
    expect(count('border-[#e5e9ec]')).toBe(10);
    expect(count('border-[#E5E9EC]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='border-[#d8dde0]'],\n" +
        "  [class~='border-[#D0D7DE]'],\n" +
        "  [class~='border-[#d0d7de]'],\n" +
        "  [class~='border-[#e5e9ec]'],\n" +
        "  [class~='border-[#E5E9EC]'] {\n" +
        '    border-color: CanvasText;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-l-[#003087]'] {\n" +
        '    border-left-color: Highlight;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-t-[#003087]'] {\n" +
        '    border-top-color: Highlight;\n' +
        '  }',
    );
  });

  it('(2) tăng tương phản: viền nhạt viết hoa đậm về viền điều khiển', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Vòng 66 đã đậm bốn mã viền nhạt về viền điều khiển mẫu 3
    // khi tăng tương phản, nhưng bộ chọn khớp nguyên tên lớp
    // phân biệt hoa thường nên mã viết hoa ở màn hình đang tải
    // chưa từng được chạm tới, vẫn giữ viền gần như trắng.
    expect(count('border-[#E5E9EC]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='border-[#E5E9EC]'] {\n" +
        '    border-color: var(--his-mau3-control-border);\n' +
        '  }',
    );
  });

  it('(3) in ấn: viền nhạt bốn phía thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // In ấn các vòng trước mới trả đen cho chữ, viền một xanh,
    // viền đỏ và vạch chia danh sách; năm mã viền nhạt bốn phía
    // vẫn in xám rất nhạt, gần như mất trên giấy đen trắng nên
    // thẻ và hộp dính liền nền giấy. Vạch nhấn trái và trên một
    // xanh khai lại đen sau viền chung như các vòng trước.
    expect(count('border-[#d8dde0]')).toBe(69);
    expect(count('border-[#E5E9EC]')).toBe(1);
    expect(layerCode).toContain(
      "[class~='border-[#d8dde0]'],\n" +
        "  [class~='border-[#D0D7DE]'],\n" +
        "  [class~='border-[#d0d7de]'],\n" +
        "  [class~='border-[#e5e9ec]'],\n" +
        "  [class~='border-[#E5E9EC]'] {\n" +
        '    border-color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-l-[#003087]'] {\n" +
        '    border-left-color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='border-t-[#003087]'] {\n" +
        '    border-top-color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: trạng thái mặc định, chưa xác định và ghi được', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Giảm chuyển động vòng 73 tới 94 đã rút phần tử giả trong
    // trang, do trình duyệt tự vẽ, trạng thái riêng của từng họ
    // trình duyệt và trạng thái chuẩn tự điền, hợp lệ, chữ gợi
    // ý, đã tích, tắt, đang bật, bắt buộc, không bắt buộc, chỉ
    // đọc, chưa chạm ba trạng thái chuẩn mặc định, chưa xác
    // định và ghi được. Tách từng trạng thái thành khối riêng
    // để trình duyệt không hiểu một trạng thái không bỏ cả
    // khối; trạng thái hiển thị cuối giữ nguyên.
    expect(count('required')).toBe(154);
    expect(count('readOnly')).toBe(13);
    for (const state of ['*:default', '*:indeterminate', '*:read-write']) {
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

  it('(5) con trỏ thô: tay kéo giãn và khung trang trí ô chữ họ WebKit 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập, nút xóa, lịch, nút tăng giảm số và trang trí
    // tìm kiếm đã ghim 16px chống trình duyệt di động tự phóng
    // to ở các vòng trước, nhưng tay kéo giãn góc ô chữ nhiều
    // dòng và khung trang trí bao quanh ô chữ do họ WebKit tự
    // vẽ vẫn giữ cỡ chữ nhỏ tại chỗ khi chạm.
    expect(count('<textarea')).toBe(1);
    expect(count('type="search"')).toBe(11);
    expect(layerCode).toContain(
      'body textarea::-webkit-resizer,\n' +
        '  body input::-webkit-textfield-decoration-container {\n' +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
