import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 81 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: hộp trạng thái rỗng trong bảng cùng viền ô
 * dữ liệu và bóng trong ô tiêu đề khai cưỡng bức mức cao nhất
 * tại chỗ khi tương phản cưỡng bức, bóng trong ô tiêu đề khi
 * tăng tương phản, nền và chữ hộp trạng thái rỗng khi in, nút
 * thanh cuộn và chữ gợi ý theo tên cũ ba họ trình duyệt khi
 * giảm chuyển động, và ô nhập chữ tùy ý 13px, 15px bị lớp ghim
 * theo bề rộng nâng lên 16px trong cửa sổ hẹp chỉ dùng chuột
 * tinh.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 81 S5 web-base-web');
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

describe('vòng 81 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 81 đứng sau lớp tiện ích ở đầu tệp và sau vòng 80
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 81 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 81 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 80 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 81 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có, trắng
    // đen in ấn hoặc thuộc tính chuyển động và cỡ chữ.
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

describe('vòng 81 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: hộp trạng thái rỗng, viền ô dữ liệu và bóng tiêu đề cưỡng bức tại chỗ theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Lớp dùng chung cho trạng thái rỗng trong bảng khai nền
    // trắng, chữ một xanh và chữ đoạn mô tả tối ở mức cưỡng
    // bức cao nhất tại chỗ, nên quy tắc màu hệ thống không
    // cưỡng bức của các vòng trước không thắng được; viền ô
    // dữ liệu và bóng trong ô tiêu đề cũng khai cưỡng bức tại
    // chỗ mà mới chỉ được chạm ở tăng tương phản và in ấn.
    expect(source.split('[&_[role=status]]:!bg-white').length - 1).toBe(1);
    expect(source.split('[&_[role=status]]:!text-[#003087]').length - 1).toBe(1);
    expect(source.split('[&_[role=status]_p]:!text-[#212b32]').length - 1).toBe(1);
    expect(source.split('[&_tbody_td]:!border-[#e5e9ec]').length - 1).toBe(8);
    expect(
      source.split('[&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de]').length - 1,
    ).toBe(3);
    expect(layerCode).toContain(
      "[class~='[&_[role=status]]:!bg-white'] [role='status'],\n" +
        "  [class~='[&_[role=status]]:!text-[#003087]'] [role='status'] {\n" +
        '    background-color: Canvas !important;\n' +
        '    color: CanvasText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_[role=status]_p]:!text-[#212b32]'] [role='status'] p {\n" +
        '    color: CanvasText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_tbody_td]:!border-[#e5e9ec]'] tbody td {\n" +
        '    border-color: GrayText !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de]'] thead th {\n" +
        '    box-shadow: none !important;\n' +
        '  }',
    );
  });

  it('tăng tương phản: bóng trong ô tiêu đề cưỡng bức tại chỗ đậm về viền điều khiển', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Viền ô tiêu đề đã đậm ở vòng 79 và bóng trong dưới ô
    // tiêu đề đã bỏ khi in ở vòng 78, nhưng bóng đó khai cưỡng
    // bức mức cao nhất tại chỗ vẫn xám rất nhạt khi người dùng
    // yêu cầu tăng tương phản, nên đường kẻ dưới hàng tiêu đề
    // vẫn mờ hơn viền ô.
    expect(layerCode).toContain(
      "[class~='[&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de]'] thead th {\n" +
        '    box-shadow: inset 0 -1px 0 var(--his-mau3-control-border) !important;\n' +
        '  }',
    );
  });

  it('in ấn: nền hộp trạng thái rỗng trả trắng, chữ thành đen', () => {
    expect(layerCode).toContain('@media print {');
    // Nền trắng, chữ một xanh và chữ đoạn mô tả tối của hộp
    // trạng thái rỗng khai cưỡng bức mức cao nhất tại chỗ thắng
    // lệnh bỏ nền, chữ đen không cưỡng bức của khối in cũ, nên
    // hộp trạng thái in chữ xanh trên giấy thay vì đen hẳn.
    expect(layerCode).toContain(
      "[class~='[&_[role=status]]:!bg-white'] [role='status'],\n" +
        "  [class~='[&_[role=status]]:!text-[#003087]'] [role='status'] {\n" +
        '    background-color: white !important;\n' +
        '    color: black !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='[&_[role=status]_p]:!text-[#212b32]'] [role='status'] p {\n" +
        '    color: black !important;\n' +
        '  }',
    );
  });

  it('giảm chuyển động: nút thanh cuộn và chữ gợi ý tên cũ ba họ rút thời lượng, độ trễ, vòng lặp', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 73 tới 80 đã rút phần tử giả trong trang, lớp nền
    // hộp thoại, chuyển cảnh xem, phụ đề, thanh trượt, nút
    // chọn tệp, trang trí tìm kiếm, nút tăng giảm số, nút hiện
    // mật khẩu, nút xóa, nút xóa tìm, nút mở lịch, góc thanh
    // cuộn, tay nắm đổi cỡ cùng khung, rãnh và tay nắm thanh
    // cuộn, nhưng nút thanh cuộn và chữ gợi ý theo tên cũ của
    // ba họ trình duyệt chưa được chạm tới.
    const declarations =
      '    animation-duration: 0.01ms !important;\n' +
      '    animation-delay: 0.01ms !important;\n' +
      '    animation-iteration-count: 1 !important;\n' +
      '    transition-duration: 0.01ms !important;\n' +
      '    transition-delay: 0.01ms !important;\n' +
      '  }';
    expect(layerCode).toContain('*::-webkit-scrollbar-button {\n' + declarations);
    expect(layerCode).toContain('*::-webkit-input-placeholder {\n' + declarations);
    expect(layerCode).toContain('*::-moz-placeholder {\n' + declarations);
    expect(layerCode).toContain('*::-ms-input-placeholder {\n' + declarations);
  });

  it('cửa sổ hẹp chỉ chuột tinh: ô nhập chữ tùy ý 13px, 15px giữ nguyên, không bị lớp ghim theo bề rộng nâng lên 16px', () => {
    // Lớp ghim 16px theo bề rộng dưới 1024px áp cả cửa sổ hẹp
    // chỉ có chuột tinh, nơi không có nguy cơ trình duyệt di
    // động tự phóng to; vòng 80 mới khôi phục cỡ khai theo tên
    // 12px và 14px, cỡ khai tùy ý 13px và 15px vẫn bị nâng lên
    // 16px. Khôi phục đúng cỡ khai chỉ khi có con trỏ tinh và
    // không có con trỏ thô nào, nên thiết bị cảm ứng kể cả gắn
    // chuột vẫn giữ 16px chống phóng to như vòng 73.
    expect(source.split('text-[13px]').length - 1).toBe(9); // vòng 82 S2: 3 mã mono trong src/app lên text-sm, còn ở src/components
    expect(source.split('text-[15px]').length - 1).toBe(3);
    expect(layerCode).toContain(
      '@media (width < 1024px) and (any-pointer: fine) and (not (any-pointer: coarse)) {',
    );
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
    expect(layerCode).toContain(inputSelectors('text-[13px]') + '    font-size: 13px;\n  }');
    expect(layerCode).toContain(inputSelectors('text-[15px]') + '    font-size: 15px;\n  }');
  });
});
