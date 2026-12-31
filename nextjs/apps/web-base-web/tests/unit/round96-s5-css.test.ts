import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 96 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Năm chế
 * độ hiển thị chưa từng được khai trong tệp được sửa: giảm
 * trong suốt, màn hình làm mới chậm, ứng dụng đã cài độc lập,
 * thiết bị không có con trỏ và phần trang trí tự điền của ô
 * mật khẩu khi con trỏ thô.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
const manifest = readFileSync(join(root, 'src/app/manifest.ts'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 96 S5 web-base-web');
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

describe('vòng 96 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 96 đứng sau lớp tiện ích ở đầu tệp và sau vòng 95
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 96 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 96 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 95 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 96 không khai mã màu nào: giá trị chỉ là token
    // mẫu 3 và kích thước, nên bỏ bộ chọn cũng không còn mã màu.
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
  });

  it('toàn bộ mã nguồn chữ trong src không CJK, CSS không ký tự thay thế', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const text = readFileSync(path, 'utf8');
      expect(text, path).not.toMatch(/[㐀-䶿一-鿿豈-﫿]/);
    }
    // Ký tự thay thế chỉ khóa trong globals.css thuộc phạm vi
    // vòng này; sáu tệp lib trên nền đã nhắc ký tự đó trong chú
    // thích mô tả dữ liệu hỏng mã hóa, ngoài phạm vi S5.
    expect(css).not.toContain('�');
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 96 S5 — năm chế độ hiển thị chưa từng được khai', () => {
  it('(1) giảm trong suốt: hậu cảnh hộp thoại đặc, bỏ mờ', () => {
    expect(layerCode).toContain('@media (prefers-reduced-transparency: reduce) {');
    // Hậu cảnh hộp thoại xác nhận là bề mặt bán trong suốt duy
    // nhất còn lại kèm mờ hậu cảnh 3px; tương phản cưỡng bức và
    // tăng tương phản đã bỏ mờ nhưng vẫn giữ nền bán trong suốt
    // khai tại chỗ, còn yêu cầu giảm trong suốt của hệ điều
    // hành chưa từng được lớp nào chạm tới.
    expect(count('his-dialog-backdrop')).toBe(1);
    expect(layerCode).toContain(
      '.his-dialog-backdrop {\n' +
        '    backdrop-filter: none;\n' +
        '    background-color: var(--his-mau3-text);\n' +
        '  }',
    );
  });

  it('(2) màn hình làm mới chậm: chuyển động về gần như không', () => {
    expect(layerCode).toContain('@media (update: slow) {');
    // Giảm chuyển động đã rút mọi chuyển động khi người dùng yêu
    // cầu, nhưng màn hình mực điện tử làm mới chậm chưa từng
    // được khai: chuyển sắc tại chỗ, vòng quay tải và hộp thoại
    // xuất hiện vẫn chạy từng khung hình trên thiết bị không
    // theo kịp, để lại vệt mờ. Trạng thái cuối hiện ngay như
    // giảm chuyển động, vòng quay đứng yên vẫn còn cung xanh
    // chỉ trạng thái đang tải kèm chữ.
    expect(count('transition')).toBe(72);
    expect(count('his-crud-spinner')).toBe(9);
    expect(layerCode).toContain(
      '*,\n' +
        '  *::before,\n' +
        '  *::after {\n' +
        '    animation-duration: 0.01ms !important;\n' +
        '    animation-delay: 0.01ms !important;\n' +
        '    animation-iteration-count: 1 !important;\n' +
        '    transition-duration: 0.01ms !important;\n' +
        '    transition-delay: 0.01ms !important;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      'html {\n' + '    scroll-behavior: auto !important;\n' + '  }',
    );
  });

  it('(3) ứng dụng đã cài độc lập: không kéo quá đà dọc', () => {
    expect(layerCode).toContain('@media (display-mode: standalone) {');
    // Manifest khai ứng dụng cài độc lập nhưng chế độ hiển thị
    // độc lập chưa từng được khai trong CSS: kéo quá đà dọc
    // trong ứng dụng đã cài làm lộ khoảng trống sau thanh trên
    // và có thể kích hoạt tải lại trang ngoài ý muốn giữa lúc
    // đang nhập liệu quản trị. Trình duyệt thường giữ nguyên
    // hành vi kéo quá đà mặc định.
    expect(manifest).toContain("display: 'standalone'");
    expect(layerCode).toContain(
      'body {\n' + '    overscroll-behavior-y: none;\n' + '  }',
    );
  });

  it('(4) không có con trỏ: viền tiêu điểm dày 4px', () => {
    expect(layerCode).toContain('@media (pointer: none) {');
    // Thiết bị chỉ có bàn phím hoặc điều khiển từ xa, không có
    // con trỏ để định vị, chưa từng được khai: viền tiêu điểm
    // vẫn 3px như máy tính có chuột, khó quét vị trí đang đứng
    // trên màn hình lớn đặt xa. Chỉ nâng độ dày, màu và phía
    // lệch viền tại chỗ giữ nguyên, kể cả viền vàng trên thanh
    // xanh đậm và vòng ring của phần tử chủ đích bỏ viền.
    expect(count('focus-visible:outline')).toBe(470);
    expect(layerCode).toContain(
      ':focus-visible,\n' +
        '  [class]:focus-visible {\n' +
        '    outline-width: 4px;\n' +
        '  }',
    );
  });

  it('(5) con trỏ thô: trang trí tự điền ô mật khẩu họ WebKit 16px', () => {
    expect(layerCode).toContain('@media (any-pointer: coarse) {');
    // Chữ ô nhập và các nút trang trí tìm kiếm, lịch, tăng giảm
    // số đã ghim 16px chống trình duyệt di động tự phóng to ở
    // các vòng trước, nhưng chỉ báo khóa hoa và ba nút tự điền
    // thông tin đăng nhập, liên hệ, mật khẩu mạnh do họ WebKit
    // tự vẽ trong ô tên đăng nhập và mật khẩu vẫn giữ cỡ chữ
    // nhỏ tại chỗ khi chạm, dù biểu mẫu đăng nhập và đổi mật
    // khẩu đều khai tự điền.
    expect(count('type="password"')).toBe(3);
    expect(count('autoComplete="new-password"')).toBe(2);
    expect(count('autoComplete="username"')).toBe(2);
    expect(layerCode).toContain(
      'body input::-webkit-caps-lock-indicator,\n' +
        '  body input::-webkit-credentials-auto-fill-button,\n' +
        '  body input::-webkit-contacts-auto-fill-button,\n' +
        '  body input::-webkit-strong-password-auto-fill-button {\n' +
        '    font-size: 16px;\n' +
        '  }',
    );
  });
});
