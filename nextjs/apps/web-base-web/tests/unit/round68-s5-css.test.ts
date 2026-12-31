import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 68 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: chữ ô nhập 16px cho thiết bị cảm ứng gắn
 * chuột, viền cảnh báo đậm khi tăng tương phản, huy hiệu và
 * thanh tiêu đề đăng nhập đọc được khi in, biểu đồ đường theo
 * màu hệ thống khi tương phản cưỡng bức, và độ trễ chuyển động
 * rút về gần như không khi giảm chuyển động.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 68 S5 web-base-web');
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

describe('vòng 68 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 68 đứng sau lớp tiện ích ở đầu tệp và sau vòng 67
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 68 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 68 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 67 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 68 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích và thuộc tính trình bày của biểu đồ; bỏ các bộ chọn đó
    // đi thì chỉ còn trắng và đen in ấn, mọi giá trị còn lại đều
    // qua token mẫu 3, token nguy hiểm hoặc màu hệ thống.
    const declarations = layerCode
      .replace(/\[class~='[^']*'\]/g, '')
      .replace(/\[(stroke|fill)='#[0-9a-fA-F]+'\]/g, '');
    expect(declarations).not.toMatch(/#(?!ffffff\b)[0-9a-fA-F]{3,8}\b/);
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

describe('vòng 68 S5 — phần còn sót của năm chế độ hiển thị', () => {
  it('chữ ô nhập 16px cho mọi thiết bị có con trỏ thô', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Cùng phạm vi loại trừ và cùng ba vùng chứa như vòng 62,
    // nên máy tính bảng gắn chuột không còn lọt qua cả hai quy
    // tắc theo bề rộng và theo con trỏ chính của vòng 61, 62.
    expect(layerCode).toContain(
      "input:not([type='checkbox']):not([type='radio']):not([type='hidden']):not(\n" +
        "      [type='range']\n" +
        "    ):not([type='color']):not([type='file']),",
    );
    expect(layerCode).toContain(
      'main select,\n  main textarea,\n  .his-dialog-card select,\n' +
        '  .his-dialog-card textarea {\n    font-size: 16px;',
    );
    expect(css).toContain('@media (hover: none) and (pointer: coarse) {');
    expect(css).toContain('-webkit-text-size-adjust: 100%;');
  });

  it('tăng tương phản: viền cảnh báo đậm, viền tắt vẫn nhạt', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    expect(layerCode).toContain(
      "[class~='border-red-200'] {\n    border-color: var(--his-danger);",
    );
    // Nơi dùng thật duy nhất của lớp nguyên tên là hộp cảnh báo
    // lỗi đăng xuất; hai biến thể khi tắt theo aria-disabled là
    // tên lớp khác nên không bị khớp nguyên tên chạm tới.
    expect(source.split('border border-red-200').length - 1).toBe(1);
    expect(source.split('aria-disabled:border-red-200').length - 1).toBe(2);
    expect(layerCode).not.toContain('aria-disabled:border-red-200');
  });

  it('in ấn: huy hiệu nền xanh và thanh tiêu đề đăng nhập đọc được', () => {
    expect(layerCode).toContain('@media print {');
    expect(layerCode).toContain(
      "main :not(a):not(button)[class~='bg-[#003087]'][class~='text-white'] {\n" +
        '    background-color: #ffffff;\n' +
        '    border: 1px solid black;',
    );
    expect(layerCode).toContain(
      ".his-login-shell header[class~='bg-[#003087]'] {\n" +
        '    background-color: #ffffff;\n' +
        '    border-bottom: 1px solid black;',
    );
    expect(layerCode).toContain(
      ".his-login-shell header [class~='text-white'] {\n    color: black;",
    );
    // Nơi dùng thật vẫn còn: huy hiệu số và chữ cái trong nội
    // dung, thanh tiêu đề đăng nhập ngoài nội dung chính.
    expect(source).toContain('bg-[#003087] text-base font-extrabold text-white');
    expect(source).toContain('bg-[#003087] px-4 py-3 shadow-none');
    // Chữ trắng trong nội dung đã trả về đen từ vòng 62.
    expect(css).toContain("main [class*='text-white'] {\n    color: black;");
  });

  it('tương phản cưỡng bức: biểu đồ đường theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Hai đường phân biệt bằng nét liền và nét đứt như chú thích
    // chữ, nay thêm độ đậm hệ thống khác nhau; lưới, trục và
    // nhãn không còn màu cố định tại chỗ.
    expect(layerCode).toContain(
      "main svg polyline[stroke='#003087'] {\n    stroke: CanvasText;",
    );
    expect(layerCode).toContain(
      "main svg polyline[stroke='#768692'] {\n    stroke: GrayText;",
    );
    expect(layerCode).toContain("main svg line[stroke='#D0D7DE'],");
    expect(layerCode).toContain(
      "main svg text[fill='#5A6B76'] {\n    fill: CanvasText;",
    );
    expect(layerCode).toContain(
      "main svg circle[stroke='#FFFFFF'] {\n    stroke: Canvas;",
    );
    // Thuộc tính trình bày thật của biểu đồ vẫn còn nguyên để
    // bộ chọn khớp đúng, gồm ba nhãn chữ xám và hai điểm dữ liệu.
    expect(source.split('fill="#5A6B76"').length - 1).toBe(3);
    expect(source.split('stroke="#FFFFFF"').length - 1).toBe(2);
    expect(source).toContain('strokeDasharray="6 3"');
  });

  it('giảm chuyển động: độ trễ rút về gần như không như thời lượng', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    expect(layerCode).toContain(
      '*,\n  *::before,\n  *::after {\n' +
        '    animation-delay: 0.01ms !important;\n' +
        '    transition-delay: 0.01ms !important;',
    );
    // Thời lượng và số vòng lặp của vòng 44 vẫn nguyên, lớp này
    // chỉ bổ sung độ trễ còn thiếu.
    expect(css).toContain('animation-iteration-count: 1 !important;');
  });
});
