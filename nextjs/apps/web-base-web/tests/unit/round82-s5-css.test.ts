import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 82 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Một cụm
 * còn sót được sửa: nền điều khiển tắt theo aria-disabled khai
 * tại chỗ (kể cả bản cưỡng bức mức cao nhất và nền di chuột
 * trên điều khiển tắt) khi tương phản cưỡng bức.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 82 S5 web-base-web');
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

describe('vòng 82 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 82 đứng sau lớp tiện ích ở đầu tệp và sau vòng 81
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 82 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 82 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 81 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 82 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, giá trị duy nhất là màu nút hệ thống.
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

describe('vòng 82 S5 — nền tắt aria-disabled khi tương phản cưỡng bức', () => {
  it('nền tắt khai tại chỗ theo màu nút hệ thống, kể cả di chuột', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vòng 77 mới đậm nền tắt khi người dùng yêu cầu tăng tương
    // phản, vòng 79 mới trả nút phụ đang bật về màu nút hệ
    // thống; nền tắt khai kèm tiền tố aria-disabled vẫn xám cố
    // định khi tương phản cưỡng bức, vì tiện ích tại chỗ mang
    // thêm thuộc tính trạng thái nên nặng hơn bộ chọn nút phụ
    // vòng 79 và quy tắc aria-disabled chung chỉ chạm chữ, viền.
    // Lớp tại chỗ cũng chỉ khai viền, chữ xám hệ thống cho
    // trạng thái tắt, không khai nền hệ thống.
    expect(count("aria-disabled:bg-[#f0f4f5]")).toBe(10);
    expect(count("aria-disabled:bg-[#F0F4F5]")).toBe(4);
    expect(count("aria-disabled:bg-[#e5e9ec]")).toBe(4);
    expect(count("aria-disabled:bg-[#d8dde0]")).toBe(1);
    expect(count("aria-disabled:hover:bg-[#f0f4f5]")).toBe(4);
    expect(count("aria-disabled:hover:bg-[#e5e9ec]")).toBe(4);
    expect(layerCode).toContain(
      "[class~='aria-disabled:bg-[#f0f4f5]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:bg-[#F0F4F5]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:bg-[#e5e9ec]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:bg-[#d8dde0]'][aria-disabled='true'] {\n" +
        '    background-color: ButtonFace;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='aria-disabled:hover:bg-[#f0f4f5]'][aria-disabled='true']:hover,\n" +
        "  [class~='aria-disabled:hover:bg-[#e5e9ec]'][aria-disabled='true']:hover {\n" +
        '    background-color: ButtonFace;\n' +
        '  }',
    );
  });

  it('nền tắt cưỡng bức mức cao nhất tại chỗ được thắng cùng mức', () => {
    // Năm nút phân trang khai nền tắt và nền di chuột trên nút
    // tắt ở mức cưỡng bức cao nhất tại chỗ, nên quy tắc màu hệ
    // thống không cưỡng bức không thắng được; phải thắng bằng
    // cùng mức cưỡng bức, di chuột trên nút tắt giữ màu nút hệ
    // thống thay vì sáng lên như nút đang bật vòng 80.
    expect(count("aria-disabled:!bg-[#f0f4f5]")).toBe(5);
    expect(count("aria-disabled:hover:!bg-[#f0f4f5]")).toBe(5);
    expect(count("aria-disabled:forced-colors:!text-[GrayText]")).toBe(5);
    expect(layerCode).toContain(
      "[class~='aria-disabled:!bg-[#f0f4f5]'][aria-disabled='true'],\n" +
        "  [class~='aria-disabled:hover:!bg-[#f0f4f5]'][aria-disabled='true']:hover {\n" +
        '    background-color: ButtonFace !important;\n' +
        '  }',
    );
  });
});
