import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 70 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Ba phần
 * còn sót được sửa: dấu nhóm đang xem bằng bóng đổ khi tương
 * phản cưỡng bức, viền tiêu điểm của phần tử chỉ dựa vòng ring
 * cùng viền ô bảng khai mức cao nhất tại chỗ khi tăng tương
 * phản, và viền ô bảng đọc được khi in.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 70 S5 web-base-web');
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

describe('vòng 70 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 70 đứng sau lớp tiện ích ở đầu tệp và sau vòng 69
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 70 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 70 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 69 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 70 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích; bỏ các bộ chọn đó đi thì không còn mã màu nào, mọi
    // giá trị đều qua token mẫu 3, màu hệ thống hoặc đen in ấn.
    const declarations = layerCode.replace(/\[class~='[^']*'\]/g, '').replace(
      /\[class\*='[^']*'\]/g,
      '',
    );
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

  it('globals.css không CJK, không ký tự thay thế, chuẩn NFC', () => {
    expect(css).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 70 S5 — phần còn sót của ba chế độ hiển thị', () => {
  it('tương phản cưỡng bức: nhóm đang xem còn dấu khi bóng đổ bị loại', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Nhóm đang xem trên menu ngang chỉ phân biệt bằng vạch bóng
    // đổ lồng trong 4px và độ đậm chữ; hệ thống loại bỏ bóng đổ
    // nên vạch mất hẳn. Nay gạch chân dày màu chữ hệ thống thay
    // vạch đó, chữ chỉ dành cho trình đọc màn hình vẫn nguyên.
    expect(layerCode).toContain(
      ".his-menubar summary[class*='shadow-[inset'] {\n" +
        '    text-decoration-line: underline;\n' +
        '    text-decoration-thickness: 3px;\n' +
        '    text-underline-offset: 0.3em;',
    );
    expect(source.split('shadow-[inset_0_-4px_0_#003087]').length - 1).toBe(1);
  });

  it('tăng tương phản: phần tử chỉ dựa vòng ring có viền 3px cùng màu ring', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Tám phần tử khung chủ đích bỏ viền để dựa vào vòng ring
    // 2px (phần còn sót vòng 69): tiện ích bỏ viền chỉ đặt viền
    // trong suốt nên lớp này dựng lại viền thật 3px đúng màu và
    // phía lệch của vòng ring tại chỗ, không đổi màu nào.
    expect(source.split('focus-visible:outline-none').length - 1).toBe(8);
    expect(source.split('focus-visible:ring-[#ffdd00]').length - 1).toBe(1);
    expect(source.split('focus-visible:ring-white').length - 1).toBe(1);
    expect(layerCode).toContain(
      "[class~='focus-visible:outline-none'][class~='focus-visible:ring-[#ffdd00]']:focus-visible {\n" +
        '    outline: 3px solid var(--his-focus-on-dark);\n' +
        '    outline-offset: 2px;',
    );
    expect(layerCode).toContain(
      "[class~='focus-visible:outline-none'][class~='focus-visible:ring-white']:focus-visible {\n" +
        '    outline: 3px solid var(--his-mau3-surface);\n' +
        '    outline-offset: -3px;',
    );
    expect(layerCode).toContain(
      "[class~='focus-visible:outline-none'][class~='focus-visible:ring-inset'][class~='focus-visible:ring-[#003087]']:focus-visible {\n" +
        '    outline: 3px solid var(--his-mau3-blue);\n' +
        '    outline-offset: -3px;',
    );
    expect(layerCode).toContain(
      "[class~='focus-visible:outline-none'][class~='focus-visible:ring-offset-2'][class~='focus-visible:ring-[#003087]']:focus-visible {\n" +
        '    outline: 3px solid var(--his-mau3-blue);\n' +
        '    outline-offset: 2px;',
    );
  });

  it('tăng tương phản và in ấn: viền ô bảng mức cao nhất tại chỗ vẫn đậm lên', () => {
    // Viền ô bảng khai bằng tiện ích tùy biến mức cao nhất tại
    // chỗ nên quy tắc viền nhạt vòng 66 không khớp tên lớp và
    // cũng không thắng được mức cao nhất đó; lớp này khai cùng
    // mức cao nhất với bộ chọn nặng hơn nên thắng.
    expect(source.split('[&_tbody_td]:!border-[#e5e9ec]').length - 1).toBe(8);
    expect(source.split('[&_thead_th]:!border-[#d0d7de]').length - 1).toBe(4);
    expect(source.split('[&_thead_th]:!border-[#d8dde0]').length - 1).toBe(3);
    expect(layerCode).toContain(
      'main .his-crud-table thead th,\n' +
        '  main .his-crud-table tbody td {\n' +
        '    border-color: var(--his-mau3-control-border) !important;',
    );
    // Khi in, viền ô nhạt gần như mất trên giấy trắng nên hàng
    // và cột không còn ranh giới; trả về đen như viền dưới đầu
    // bảng đã in từ trước, không giữ nền xám.
    expect(layerCode).toContain('@media print {');
    expect(layerCode).toContain(
      'main .his-crud-table thead th,\n' +
        '  main .his-crud-table tbody td {\n' +
        '    border-color: black !important;',
    );
  });
});
