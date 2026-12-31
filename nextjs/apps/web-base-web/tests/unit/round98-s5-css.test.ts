import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 98 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Sáu phần
 * còn sót của sáu chế độ hiển thị: dấu thương hiệu vuông không
 * viền mất ranh giới khi tương phản cưỡng bức, tăng tương phản
 * và in ấn (chữ trắng đầu trang đăng nhập cũng mất trên giấy
 * khi nền xanh không in), trạng thái đang bận mất dấu hiệu khi
 * vòng quay bị giảm chuyển động làm đứng yên, chạm đúp trên
 * điều khiển cảm ứng vẫn kích hoạt phóng to, và màn hình thấp
 * vòng 97 chưa thu gọn thanh trên cùng với phần giới thiệu
 * đăng nhập.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 98 S5 web-base-web');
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

describe('vòng 98 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 98 đứng sau lớp tiện ích ở đầu tệp và sau vòng 97
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 98 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 98 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 97 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 98 chỉ dùng màu hệ thống, đen/trắng in ấn và token
    // mẫu 3 sẵn có nên không khai mã màu nào, kể cả trong bộ chọn.
    expect(layerCode).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ, giảm chuyển động và chữ ô nhập vẫn được khóa', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('animation-delay: 0.01ms !important;');
    expect(css).toContain('@media (any-pointer: coarse) {');
    expect(css).toContain('font-size: 16px;');
    expect(css).toContain('@media (max-height: 480px) {');
  });

  it('toàn bộ mã nguồn chữ trong src không CJK, CSS không ký tự thay thế', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const text = readFileSync(path, 'utf8');
      expect(text, path).not.toMatch(/[㐀-䶿一-鿿豈-﫿]/);
    }
    // Ký tự thay thế chỉ khóa trong globals.css thuộc phạm vi
    // vòng này; các tệp lib trên nền đã nhắc ký tự đó trong chú
    // thích mô tả dữ liệu hỏng mã hóa, ngoài phạm vi S5.
    expect(css).not.toContain('�');
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 98 S5 — sáu phần còn sót của sáu chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: dấu thương hiệu không viền nhận viền hệ thống', () => {
    // Dấu vuông 44px ở thanh trên, đầu trang đăng nhập, trang
    // tải/lỗi và các thẻ giới thiệu phân biệt chỉ bằng nền xanh
    // hoặc trắng, không viền; hệ thống cưỡng bức nền và chữ về
    // màu hệ thống nên hộp dấu mất ranh giới. Dấu đã có viền tại
    // chỗ được loại ra vì viền của chúng đã trả màu hệ thống ở
    // các vòng trước.
    expect(count('h-11 w-11')).toBeGreaterThan(10);
    expect(layerCode).toContain(
      '@media (forced-colors: active) {\n' +
        "  :where(span, p)[class~='h-11'][class~='w-11']:not([class~='border']) {\n" +
        '    border: 1px solid CanvasText;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(2) tăng tương phản: dấu thương hiệu không viền nhận viền điều khiển mẫu 3', () => {
    // Cùng dấu vuông không viền ở mục (1): người dùng yêu cầu
    // tăng tương phản đã nhận chữ, viền nhạt và tiêu điểm đậm
    // lên, nhưng ranh giới hộp dấu trắng trên xanh đậm và xanh
    // đậm trên trắng vẫn chỉ dựa vào nền. Viền điều khiển mẫu 3
    // sẵn có vẽ ranh giới mà không thêm màu mới; hộp tính cả
    // viền nên kích thước ngoài 44px không đổi.
    expect(layerCode).toContain(
      '@media (prefers-contrast: more) {\n' +
        "  :where(span, p)[class~='h-11'][class~='w-11']:not([class~='border']) {\n" +
        '    border: 1px solid var(--his-mau3-control-border);\n' +
        '  }\n' +
        '}',
    );
  });

  it('(3) in ấn: dấu thương hiệu và đầu trang đăng nhập còn đọc được trên giấy', () => {
    // Dấu xanh chữ trắng mất chữ khi trình duyệt không in nền,
    // dấu trắng chữ xanh mất hộp; đầu trang đăng nhập chữ trắng
    // trên nền xanh đậm khai tại chỗ cũng mất hẳn trên giấy
    // trắng vì quy tắc chữ trắng khi in các vòng trước chỉ phủ
    // trong nội dung chính. Nay dấu trả đen trên trắng kèm viền
    // đen, đầu trang đăng nhập trả nền trắng, vạch dưới đen và
    // chữ đen như nội dung chính.
    expect(count('his-login-shell')).toBeGreaterThan(0);
    expect(layerCode).toContain(
      "  :where(span, p)[class~='h-11'][class~='w-11']:not([class~='border']) {\n" +
        '    border: 1px solid black;\n' +
        '    background-color: white;\n' +
        '    color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      '  .his-login-shell > header {\n' +
        '    border-bottom: 2px solid black;\n' +
        '    background-color: white;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "  .his-login-shell > header [class~='text-white'] {\n" +
        '    color: black;\n' +
        '  }',
    );
  });

  it('(4) giảm chuyển động: trạng thái đang bận còn con trỏ tiến trình', () => {
    // Vòng quay tải bị rút thời lượng và số vòng lặp về gần như
    // không khi giảm chuyển động nên đứng yên, vùng đang bận chỉ
    // còn chữ trạng thái kề bên. Con trỏ tiến trình của hệ điều
    // hành là dấu hiệu tĩnh không cần chuyển động trong trang,
    // khai theo aria-busy mà mã nguồn đã gắn ở nút, biểu mẫu và
    // vùng dữ liệu đang tải hoặc đang ghi.
    expect(count('aria-busy')).toBeGreaterThan(10);
    expect(css.slice(0, layerStart)).not.toContain("[aria-busy='true']");
    expect(layerCode).toContain(
      '@media (prefers-reduced-motion: reduce) {\n' +
        "  [aria-busy='true'] {\n" +
        '    cursor: progress;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(5) con trỏ thô: điều khiển không phóng to khi chạm đúp', () => {
    // Chữ ô nhập 16px đã chống tự phóng to khi chạm vào ô, nhưng
    // chạm đúp nhanh lên nút, liên kết, nhãn và tiêu đề khối mở
    // trên thiết bị cảm ứng vẫn kích hoạt phóng to của trình
    // duyệt di động, làm lệch khung trải hết màn hình giữa lúc
    // thao tác. Khai thao tác chạm chỉ gồm cuộn và chụm phóng
    // cho điều khiển tương tác; vùng bảng và biểu đồ nhận tiêu
    // điểm bằng tabindex không khai nên vẫn chạm đúp phóng to
    // để đọc số liệu được như trước.
    expect(css.slice(0, layerStart)).not.toContain('touch-action');
    expect(layerCode).toContain(
      '@media (any-pointer: coarse) {\n' +
        '  body a,\n' +
        '  body button,\n' +
        '  body summary,\n' +
        '  body label,\n' +
        '  body input,\n' +
        '  body select,\n' +
        '  body textarea,\n' +
        "  body [role='button'],\n" +
        "  body [role='tab'] {\n" +
        '    touch-action: manipulation;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(6) màn hình thấp: thanh trên và giới thiệu đăng nhập thu gọn thêm', () => {
    // Vòng 97 đã trả chiều cao cho nội dung bằng cách bỏ dính
    // menu ngang, thu điều hướng nhanh và bỏ dính thanh hành
    // động, nhưng thanh trên cùng vẫn đệm dọc đầy đủ kèm dòng
    // huy hiệu thứ ba, phần giới thiệu và khung biểu mẫu đăng
    // nhập vẫn đệm lớn, nội dung chính vẫn đệm trên đầy đủ; trên
    // khung cao 360px biểu mẫu đăng nhập bị đẩy xuống dưới mép
    // màn hình. Màn hình thấp thu các đệm đó, ẩn dòng huy hiệu
    // trang trí và giữ vùng an toàn phía trên của thanh trên.
    expect(count('his-menubar sticky')).toBe(1);
    expect(layerCode).toContain('@media (max-height: 480px) {');
    expect(layerCode).toContain(
      '  .his-topbar > div {\n' +
        '    padding-top: max(0.5rem, env(safe-area-inset-top));\n' +
        '    padding-bottom: 0.5rem;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      '  .his-brand a > span:last-child > span:last-child {\n' +
        '    display: none;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      '  .his-login-shell > section {\n' + '    padding-top: 1rem;\n' + '  }',
    );
    expect(layerCode).toContain(
      '  .his-login-panel {\n' +
        '    padding-top: 1rem;\n' +
        '    padding-bottom: 1.5rem;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      '  .his-main {\n' + '    padding-top: 0.75rem;\n' + '  }',
    );
  });
});
