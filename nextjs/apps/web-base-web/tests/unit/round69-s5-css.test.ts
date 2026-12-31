import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 69 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Ba phần
 * còn sót được sửa: chấm trạng thái và vòng quay tải theo màu
 * hệ thống khi tương phản cưỡng bức, viền tiêu điểm và vòng
 * quay tải đậm hơn khi tăng tương phản, và chấm trạng thái
 * cùng vòng quay tải đọc được khi in.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 69 S5 web-base-web');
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

describe('vòng 69 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 69 đứng sau lớp tiện ích ở đầu tệp và sau vòng 68
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 69 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 69 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 68 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 69 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích; bỏ các bộ chọn đó đi thì chỉ còn trắng in ấn, mọi giá
    // trị còn lại đều qua token mẫu 3, màu hệ thống hoặc đen.
    const declarations = layerCode.replace(/\[class~='[^']*'\]/g, '');
    expect(declarations).not.toMatch(/#(?!ffffff\b)[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ và giảm chuyển động vẫn được khóa ở lớp nền', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('animation-delay: 0.01ms !important;');
    expect(css).toContain('@media (any-pointer: coarse) {');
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

describe('vòng 69 S5 — phần còn sót của ba chế độ hiển thị', () => {
  it('tương phản cưỡng bức: chấm thường đặc, chấm nguy hiểm rỗng viền', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Chấm tròn thường và chấm vuông tài khoản không khóa nhận
    // nền màu chữ hệ thống; huy hiệu chữ trắng không mang lớp
    // tròn/vuông nhỏ này nên không bị chạm tới.
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-full'][class~='bg-[#003087]'],",
    );
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-full'][class~='bg-[#768692]'],",
    );
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-[2px]'][class~='bg-[#003087]'] {\n" +
        '    background-color: CanvasText;\n' +
        '    border: 1px solid CanvasText;',
    );
    // Chấm nguy hiểm rỗng ruột viền dày hơn nên vẫn phân biệt
    // được với chấm thường khi mọi màu bị hệ thống cưỡng bức,
    // luôn kèm chữ trạng thái kề bên như trước.
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-full'][class~='bg-red-700'],",
    );
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-[2px]'][class~='bg-[#B91C1C]'] {\n" +
        '    background-color: Canvas;\n' +
        '    border: 2px solid CanvasText;',
    );
    // Nơi dùng thật vẫn còn đủ bốn dạng chấm.
    expect(source.split('rounded-full bg-[#003087]').length - 1).toBe(27);
    expect(source.split('rounded-full bg-red-700').length - 1).toBe(3);
    expect(source.split('rounded-full bg-[#768692]').length - 1).toBe(3);
    expect(source.split("bg-[#B91C1C]'").length - 1).toBe(1);
    // Vòng quay tải hai họ cùng theo màu hệ thống: vòng xám hệ
    // thống, cung trên màu chữ hệ thống nên chuyển động còn thấy.
    expect(layerCode).toContain(
      ".his-crud-spinner,\n  [class~='animate-spin'] {\n" +
        '    border-color: GrayText;\n' +
        '    border-top-color: CanvasText;',
    );
    expect(source.split('animate-spin').length - 1).toBe(1);
  });

  it('tăng tương phản: viền tiêu điểm 3px và vòng quay tải đậm', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Tiện ích viền tiêu điểm 2px tại chỗ nặng hơn quy tắc nền
    // 3px nên phần lớn điều khiển chỉ có viền 2px; lớp này chỉ
    // nâng độ dày, giữ nguyên kiểu và màu viền tại chỗ, và loại
    // phần tử chủ đích bỏ viền để dựa vào vòng ring.
    expect(layerCode).toContain(
      "[class]:not([class~='focus-visible:outline-none']):focus-visible {\n" +
        '    outline-width: 3px;',
    );
    expect(source.split('focus-visible:outline-2').length - 1).toBe(154);
    expect(source.split('focus-visible:outline-none').length - 1).toBe(8);
    // Vòng quay tải hết vòng nhạt: vòng nền về viền điều khiển
    // mẫu 3, cung trên giữ một xanh mẫu 3 qua token.
    expect(layerCode).toContain(
      ".his-crud-spinner,\n  [class~='animate-spin'] {\n" +
        '    border-color: var(--his-mau3-control-border);\n' +
        '    border-top-color: var(--his-mau3-blue);',
    );
  });

  it('in ấn: ẩn vòng quay tải, chấm trạng thái còn thấy trên giấy', () => {
    expect(layerCode).toContain('@media print {');
    // Vòng quay tải của trạng thái tải chung không mang lớp họ
    // CRUD đã ẩn khi in từ trước, nên còn in thành vòng tròn
    // trống cạnh chữ đang tải.
    expect(layerCode).toContain(
      "[class~='animate-spin'] {\n    display: none !important;",
    );
    expect(css).toContain('.his-crud-spinner {\n    display: none;');
    // Chấm thường nền đen viền đen, chấm nguy hiểm rỗng ruột
    // viền đen dày hơn: trình duyệt không in nền thì viền vẫn
    // giữ dấu chấm và độ dày viền vẫn phân biệt hai trạng thái.
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-[2px]'][class~='bg-[#003087]'] {\n" +
        '    background-color: black;\n' +
        '    border: 1px solid black;',
    );
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='rounded-[2px]'][class~='bg-[#B91C1C]'] {\n" +
        '    background-color: #ffffff;\n' +
        '    border: 2px solid black;',
    );
  });
});
