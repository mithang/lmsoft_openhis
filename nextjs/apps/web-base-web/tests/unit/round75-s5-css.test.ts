import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 75 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm phần
 * còn sót được sửa: con trỏ nhập liệu và chữ gợi ý ngoài nội
 * dung chính khi tương phản cưỡng bức, nền di chuột và nhãn ô
 * tích đã chọn khi tăng tương phản, biểu đồ và chú thích bảng
 * khi in, số vòng lặp phần tử giả khi giảm chuyển động, và vùng
 * nhập khai bằng vai trò truy cập trên thiết bị cảm ứng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 75 S5 web-base-web');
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

describe('vòng 75 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 75 đứng sau lớp tiện ích ở đầu tệp và sau vòng 74
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 75 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 75 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 74 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 75 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích tại chỗ; bỏ các bộ chọn đó đi thì không còn mã màu
    // nào, mọi giá trị đều là màu hệ thống, token sẵn có hoặc
    // thuộc tính ngắt trang, vòng lặp và cỡ chữ.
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

describe('vòng 75 S5 — năm chế độ hiển thị còn sót', () => {
  it('tương phản cưỡng bức: con trỏ nhập liệu và chữ gợi ý theo màu hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vòng 62 mới trả chữ gợi ý cho ô trong nội dung chính, con
    // trỏ nhập liệu còn xanh đậm tại chỗ ở nội dung chính và ô
    // tự điền đăng nhập; ô tắt và ô chỉ đọc đã có chữ, viền
    // GrayText ở vòng 65 và 74 nhưng con trỏ chưa theo.
    expect(source.split('placeholder=').length - 1).toBe(19);
    expect(css).toContain('caret-color: var(--his-ocean-primary);');
    expect(css).toContain('caret-color: #003087;');
    expect(layerCode).toContain(
      'body input,\n' +
        '  body textarea,\n' +
        "  body [contenteditable]:not([contenteditable='false']) {\n" +
        '    caret-color: CanvasText;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      'main input:-webkit-autofill,\n' +
        '  .his-login-shell input:-webkit-autofill {\n' +
        '    caret-color: CanvasText;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      'body input:disabled,\n' +
        '  body textarea:disabled,\n' +
        '  body input:read-only,\n' +
        '  body textarea:read-only {\n' +
        '    caret-color: GrayText;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      'body :where(input, textarea)::placeholder {\n' +
        '    color: GrayText;\n' +
        '    opacity: 1;\n' +
        '  }',
    );
  });

  it('tăng tương phản: nền di chuột và nhãn ô tích đã chọn đậm về viền mẫu 3', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Nền xám rất nhạt khi di chuột và nền nhãn đã chọn chỉ
    // lệch nhẹ khỏi trắng; đậm về token viền mẫu 3 sẵn có, chữ
    // chính trên nền đó đạt 10,53:1, chữ một xanh đạt 8,65:1.
    expect(source.split('hover:bg-[#f0f4f5]').length - 1).toBe(38);
    expect(source.split('hover:bg-[#F0F4F5]').length - 1).toBe(29);
    expect(source.split('hover:bg-[#e5e9ec]').length - 1).toBe(4);
    expect(source.split('has-[:checked]:bg-[#f0f4f5]').length - 1).toBe(2);
    expect(layerCode).toContain(
      "[class~='hover:bg-[#f0f4f5]']:hover:not(:disabled):not([aria-disabled='true']),\n" +
        "  [class~='hover:bg-[#F0F4F5]']:hover:not(:disabled):not([aria-disabled='true']),\n" +
        "  [class~='hover:bg-[#e5e9ec]']:hover:not(:disabled):not([aria-disabled='true']) {\n" +
        '    background-color: var(--his-mau3-border);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "[class~='has-[:checked]:bg-[#f0f4f5]']:has(:checked) {\n" +
        '    background-color: var(--his-mau3-border);\n' +
        '  }',
    );
  });

  it('in ấn: biểu đồ không tách đôi trang, chú thích bảng không tách khỏi bảng', () => {
    expect(layerCode).toContain('@media print {');
    // Biểu đồ lượt khám là hình vẽ vai trò img duy nhất; ba chú
    // thích bảng hiện đều chỉ dành cho trình đọc màn hình nên
    // quy tắc chú thích là hàng rào cho chú thích hiện rõ sau
    // này, không làm lộ chú thích đang ẩn.
    expect(source.split('role="img"').length - 1).toBe(1);
    expect(source.split('<caption className="sr-only">').length - 1).toBe(3);
    expect(layerCode).toContain(
      "main svg[role='img'] {\n    break-inside: avoid;\n  }",
    );
    expect(layerCode).toContain(
      'main caption:not(.sr-only) {\n    break-after: avoid;\n  }',
    );
  });

  it('giảm chuyển động: phần tử giả còn lại rút số vòng lặp về một', () => {
    expect(layerCode).toContain('@media (prefers-reduced-motion: reduce) {');
    // Vòng 44 rút số vòng lặp của phần tử thường, vòng 73 và 74
    // rút thời lượng và độ trễ của các phần tử giả này nhưng
    // chưa rút số vòng lặp nên hoạt hình lặp vẫn lặp lại.
    expect(layerCode).toContain(
      '*::placeholder,\n' +
        '  *::marker,\n' +
        '  *::file-selector-button,\n' +
        '  *::-webkit-details-marker,\n' +
        '  *::backdrop,\n' +
        '  ::view-transition,\n' +
        '  ::view-transition-group(*),\n' +
        '  ::view-transition-old(*),\n' +
        '  ::view-transition-new(*) {\n' +
        '    animation-iteration-count: 1 !important;\n' +
        '  }',
    );
  });

  it('thiết bị cảm ứng: vùng nhập khai bằng vai trò truy cập cũng tối thiểu 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Vòng 73 đã phủ ô nhập gốc, ô chọn và vùng chữ, vòng 74
    // vùng sửa trực tiếp; vùng nhập khai bằng vai trò truy cập
    // nhận tiêu điểm nhập chữ như ô nhập nên cũng bị trình
    // duyệt di động tự phóng to nếu cỡ chữ nhỏ hơn 16px. Hiện
    // chưa nơi nào dùng, lớp này là hàng rào chống hồi quy cùng
    // phạm vi với vòng 74.
    expect(source).not.toContain('role="textbox"');
    expect(source).not.toContain("role='textbox'");
    expect(source).not.toContain('role="combobox"');
    expect(layerCode).toContain(
      "body [role='textbox']:not([aria-disabled='true']),\n" +
        "  body [role='searchbox']:not([aria-disabled='true']),\n" +
        "  body [role='spinbutton']:not([aria-disabled='true']),\n" +
        "  body [role='combobox']:not([aria-disabled='true']) {\n" +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
