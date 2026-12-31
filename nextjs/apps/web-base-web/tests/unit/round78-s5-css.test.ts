import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 78 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: thanh cuộn và vòng quay tải khai cưỡng bức
 * mức cao nhất tại chỗ khi tương phản cưỡng bức, viền ô bảng
 * cùng nền tiêu đề và dòng bảng khai cưỡng bức mức cao nhất
 * tại chỗ khi tăng tương phản, viền ô bảng và bóng trong tiêu
 * đề bảng khi in, phần tử giả thanh trượt và nút chọn tệp cũ
 * khi giảm chuyển động, và ô nhập chữ 24px, 30px bị thu về
 * 16px trên cảm ứng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 78 S5 web-base-web');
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

describe('vòng 78 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 78 đứng sau lớp tiện ích ở đầu tệp và sau vòng 77
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 78 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 78 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 77 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 78 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có, đen
    // in ấn hoặc thuộc tính chuyển động và cỡ chữ.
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

  it('đếm vạch trái hộp lỗi vòng 73 theo nguồn hiện tại, bộ chọn CSS phủ cả ba', () => {
    // Vòng 73 đếm hai hộp lỗi vạch đỏ sẫm; một hộp lỗi nữa cùng
    // lớp đã thêm ở màn chi tiết người dùng nên nay là ba. Bộ
    // chọn vòng 73 khớp theo tên lớp nên hộp mới tự được phủ
    // vạch đôi ở tương phản cưỡng bức và in ấn, không cần thêm
    // quy tắc; chỉ số đếm trong kiểm tra vòng 73 là cũ.
    expect(source.split('border-l-red-700').length - 1).toBe(12);
    expect(source.split('border-l-[#B91C1C]').length - 1).toBe(3);
    expect(css.split("[class~='border-l-[#B91C1C]']").length - 1).toBeGreaterThanOrEqual(2);
  });
});

describe('vòng 78 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: thanh cuộn và vòng quay tải cưỡng bức tại chỗ theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Hai khung bảng khai màu thanh cuộn và màu viền vòng quay
    // tải ở mức cưỡng bức cao nhất tại chỗ, nên quy tắc màu hệ
    // thống không cưỡng bức của các vòng trước không thắng được
    // và hai phần đó giữ màu cố định trên nền hệ thống.
    expect(source.split('![scrollbar-color:#768692_#f0f4f5]').length - 1).toBe(2);
    expect(
      source.split('[&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de]').length - 1,
    ).toBe(2);
    expect(layerCode).toContain(
      "[class~='![scrollbar-color:#768692_#f0f4f5]'] {\n" +
        '    scrollbar-color: CanvasText Canvas !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de]']\n" +
        '    .his-crud-spinner {\n' +
        '    border-color: GrayText !important;\n' +
        '    border-top-color: CanvasText !important;\n' +
        '  }',
    );
  });

  it('tăng tương phản: viền ô bảng, nền tiêu đề và dòng bảng cưỡng bức tại chỗ đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Tám khung bảng khai viền ô dữ liệu, nền ô tiêu đề, nền
    // dòng khi di chuột và nền ô khi dòng chứa tiêu điểm ở mức
    // cưỡng bức cao nhất tại chỗ với màu rất nhạt, nên các quy
    // tắc tăng tương phản không cưỡng bức không chạm tới được.
    expect(source.split('[&_tbody_td]:!border-[#e5e9ec]').length - 1).toBe(8);
    expect(source.split('[&_thead_th]:!bg-[#f0f4f5]').length - 1).toBe(8);
    expect(source.split('[&_tbody_tr:hover]:!bg-[#f0f4f5]').length - 1).toBe(7);
    expect(source.split('[&_tbody_tr:focus-within_td]:!bg-[#f0f4f5]').length - 1).toBe(7);
    expect(layerCode).toContain(
      "[class~='[&_tbody_td]:!border-[#e5e9ec]'] tbody td {\n" +
        '    border-color: var(--his-mau3-control-border) !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:!bg-[#f0f4f5]'] thead th {\n" +
        '    background-color: var(--his-mau3-header-grey) !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_tbody_tr:hover]:!bg-[#f0f4f5]'] tbody tr:hover,\n" +
        "  [class~='[&_tbody_tr:focus-within_td]:!bg-[#f0f4f5]'] tbody tr:focus-within td {\n" +
        '    background-color: var(--his-mau3-border) !important;\n' +
        '  }',
    );
  });

  it('in ấn: viền ô bảng cưỡng bức tại chỗ thành đen, bóng trong tiêu đề bảng bỏ', () => {
    expect(layerCode).toContain('@media print {');
    // Viền ô dữ liệu khai cưỡng bức mức cao nhất tại chỗ vẫn
    // xám rất nhạt trên giấy, và bóng trong dưới ô tiêu đề
    // cũng khai cưỡng bức nên quy tắc bỏ bóng khi in không
    // thắng được; cả hai làm bảng in mờ hơn nội dung.
    expect(source.split('[&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de]').length - 1).toBe(3);
    expect(layerCode).toContain(
      "[class~='[&_tbody_td]:!border-[#e5e9ec]'] tbody td {\n" +
        '    border-color: black !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de]'] thead th {\n" +
        '    box-shadow: none !important;\n' +
        '  }',
    );
  });

  it('giảm chuyển động: phần tử giả thanh trượt và nút chọn tệp cũ rút thời lượng, độ trễ, vòng lặp', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 73 tới 77 đã rút phần tử giả trong trang, lớp nền
    // hộp thoại, chuyển cảnh xem và phụ đề, nhưng tay nắm cùng
    // rãnh thanh trượt của hai họ trình duyệt và nút chọn tệp
    // theo tên cũ chưa được chạm tới. Tách nhóm theo họ để
    // trình duyệt không hiểu một phần tử giả không bỏ cả khối.
    const declarations =
      '    animation-duration: 0.01ms !important;\n' +
      '    animation-delay: 0.01ms !important;\n' +
      '    animation-iteration-count: 1 !important;\n' +
      '    transition-duration: 0.01ms !important;\n' +
      '    transition-delay: 0.01ms !important;\n' +
      '  }';
    expect(layerCode).toContain(
      '*::-webkit-slider-thumb,\n  *::-webkit-slider-runnable-track {\n' + declarations,
    );
    expect(layerCode).toContain(
      '*::-moz-range-thumb,\n  *::-moz-range-track,\n  *::-moz-range-progress {\n' + declarations,
    );
    expect(layerCode).toContain('*::-webkit-file-upload-button {\n' + declarations);
  });

  it('thiết bị cảm ứng: ô nhập chữ 24px và 30px giữ nguyên, không bị thu về 16px chống phóng to', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Vòng 76 và 77 đã khôi phục chữ 18px và 20px khai tại chỗ,
    // nhưng cỡ 24px và cỡ 30px theo khổ sm vẫn bị lớp chống
    // phóng to vòng 73 thu về đúng 16px trên thiết bị cảm ứng
    // dù cỡ khai đã trên ngưỡng phóng to; khôi phục đúng cỡ
    // khai, trình duyệt di động vẫn không tự phóng to.
    expect(source.split('text-2xl').length - 1).toBe(28);
    expect(source.split('sm:text-2xl').length - 1).toBe(1);
    expect(source.split('sm:text-3xl').length - 1).toBe(13);
    expect(layerCode).toContain('@media (any-pointer: coarse) and (min-width: 640px) {');
    const inputSelectors = (cls: string) =>
      `body input[class~='${cls}']:not([type='checkbox']):not([type='radio']):not(\n` +
      "      [type='hidden']\n" +
      "    ):not([type='range']):not([type='color']):not([type='file']),\n" +
      `  body select[class~='${cls}'],\n` +
      `  body textarea[class~='${cls}'],\n` +
      `  body [contenteditable][class~='${cls}']:not([contenteditable='false']),\n` +
      `  body [role='textbox'][class~='${cls}']:not([aria-disabled='true']),\n` +
      `  body [role='searchbox'][class~='${cls}']:not([aria-disabled='true']),\n` +
      `  body [role='spinbutton'][class~='${cls}']:not([aria-disabled='true']),\n` +
      `  body [role='combobox'][class~='${cls}']:not([aria-disabled='true']) {\n`;
    expect(layerCode).toContain(inputSelectors('text-2xl') + '    font-size: 1.5rem;\n  }');
    expect(layerCode).toContain(inputSelectors('sm:text-2xl') + '    font-size: 1.5rem;\n  }');
    expect(layerCode).toContain(inputSelectors('sm:text-3xl') + '    font-size: 1.875rem;\n  }');
  });
});
