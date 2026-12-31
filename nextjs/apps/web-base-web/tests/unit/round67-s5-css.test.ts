import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 67 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Ba phần
 * còn sót được sửa: liên kết dạng nút chính mất viền khi tương
 * phản cưỡng bức, vùng chọn chữ chưa đậm khi tăng tương phản,
 * và điều hướng cơ sở cùng liên kết bỏ qua còn lộ khi in.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 67 S5 web-base-web');
const nextLayer = css.slice(layerStart + 1).search(/Vòng \d+ S5 web-base-web/);
const layer = css.slice(layerStart, nextLayer === -1 ? undefined : layerStart + 1 + nextLayer);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Mốc vòng nằm trong chú thích mở đầu nên bỏ nốt phần chú thích
// đó trước khi quét mã, tránh tính màu chỉ nhắc trong chú thích.
const layerCode = layer.slice(layer.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(path);
    return entry.name.endsWith('.tsx') ? [path] : [];
  });
}
const source = tsxFiles(join(root, 'src'))
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n');

describe('vòng 67 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 67 đứng sau lớp tiện ích ở đầu tệp và sau vòng 66
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 67 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 67 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 66 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 67 chỉ nằm ở tên lớp tiện ích được
    // khớp; bỏ các bộ chọn đó đi thì không còn mã màu cứng nào,
    // mọi giá trị đều qua token mẫu 3 hoặc màu hệ thống.
    const declarations = layerCode.replace(/\[class~='[^']*'\]/g, '');
    expect(declarations).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ và giảm chuyển động vẫn được khóa ở lớp nền', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('scroll-behavior: auto !important;');
  });

  it('globals.css không CJK, không ký tự thay thế, chuẩn NFC', () => {
    expect(css).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    // Mọi chuỗi content hiển thị đều rỗng, không chữ thiếu dấu
    // nào sinh ra từ CSS.
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 67 S5 — phần còn sót của ba chế độ hiển thị', () => {
  it('tương phản cưỡng bức: liên kết dạng nút chính có viền hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Khớp nguyên tên lớp nền xanh chính, loại điều khiển tắt
    // theo aria-disabled để giữ chữ/viền GrayText của vòng 62.
    expect(layerCode).toContain(
      "main a[class~='bg-[#003087]']:not([aria-disabled='true']) {\n" +
        '    border: 1px solid LinkText;',
    );
    // Khớp nguyên tên lớp, không khớp chuỗi con, nên liên kết
    // chữ thường chỉ đổi nền khi di chuột không bị đóng khung.
    expect(layerCode).not.toContain('[class*=');
    // Nơi dùng thật vẫn còn: liên kết chính trang cơ sở.
    expect(source).toContain('aria-label="Trang cơ sở liên quan"');
    expect(source).toContain('bg-[#003087] px-4 py-2 text-sm font-bold text-white');
    // Vùng chọn chữ hệ thống của vòng 62 vẫn nguyên, không khai
    // lại trong khối tương phản cưỡng bức của vòng này.
    const forced = layerCode.slice(
      layerCode.indexOf('@media (forced-colors: active)'),
      layerCode.indexOf('@media (prefers-contrast: more)'),
    );
    expect(forced).not.toContain('::selection');
  });

  it('tăng tương phản: vùng chọn chữ xanh mẫu 3, chữ trắng', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    expect(layerCode).toContain(
      '::selection {\n' +
        '    background-color: var(--his-mau3-blue);\n' +
        '    color: var(--his-mau3-surface);',
    );
    // Token vùng chọn trỏ về đúng một xanh và trắng mẫu 3 sẵn có.
    expect(css).toContain('--his-mau3-surface: #ffffff;');
    // Đậm chữ phụ/viền của vòng 62 và 66 vẫn nguyên.
    expect(css).toContain('--his-mau3-muted: var(--his-mau3-text);');
    expect(css).toContain("[class~='text-[#4c6272]']");
  });

  it('in ấn: ẩn điều hướng cơ sở và liên kết bỏ qua đang nhận tiêu điểm', () => {
    expect(layerCode).toContain('@media print {');
    expect(layerCode).toContain(
      "nav[aria-label='Trang cơ sở liên quan'],\n" +
        "  a[class~='sr-only'][class~='focus:not-sr-only'] {\n" +
        '    display: none !important;',
    );
    // Hai liên kết bỏ qua thật (khung chính và đăng nhập) đều
    // mang đúng cặp lớp được khớp; nhãn sr-only khác không phải
    // liên kết nên không bị ẩn khỏi bản in.
    expect(source.split("sr-only focus:not-sr-only").length - 1).toBe(2);
    expect(source).toContain('<span className="sr-only">');
    // Điều hướng đã ẩn từ vòng trước vẫn nguyên.
    expect(css).toContain("nav[aria-label='Truy cập nhanh']");
    expect(css).toContain("nav[aria-label='Đường dẫn phân cấp']");
  });
});
