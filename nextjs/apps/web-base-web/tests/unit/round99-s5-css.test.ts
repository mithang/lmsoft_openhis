import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 99 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Sáu phần
 * còn sót của sáu chế độ hiển thị: chấm trạng thái tròn 8px chỉ
 * phân biệt bằng nền xanh đậm hoặc đỏ nên mất hẳn khi tương
 * phản cưỡng bức, chưa có ranh giới khi tăng tương phản và mất
 * trên giấy khi nền không in, điều khiển con trong vùng đang
 * bận vẫn giữ con trỏ tại chỗ khi vòng quay bị giảm chuyển
 * động làm đứng yên, nút bóng trong ô nhập chưa khai thao tác
 * chạm chống chạm đúp phóng to, và màn hình thấp đệm dưới chân
 * trang vẫn cứng 6rem dù thanh điều hướng nhanh đã thu còn
 * 44px từ vòng 97, đệm thẻ hộp thoại vẫn đầy đủ.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 99 S5 web-base-web');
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

describe('vòng 99 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 99 đứng sau lớp tiện ích ở đầu tệp và sau vòng 98
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 99 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 99 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 98 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 99 chỉ dùng màu hệ thống, đen/trắng in ấn và token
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

describe('vòng 99 S5 — sáu phần còn sót của sáu chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: chấm trạng thái còn thấy và phân biệt được', () => {
    // Chấm tròn 8px ở trang chủ, danh sách người dùng và các thẻ
    // giới thiệu phân biệt chỉ bằng nền xanh đậm hoặc đỏ, không
    // viền; hệ thống cưỡng bức nền về màu nền hệ thống nên chấm
    // mất hẳn, riêng một chấm biểu đồ đã khai nền nhấn tại chỗ.
    // Chấm thường nhận nền nhấn và viền chữ hệ thống, chấm đỏ
    // nhận nền chữ hệ thống nên hai trạng thái vẫn khác nhau
    // ngoài chữ kề bên; hộp tính cả viền nên kích thước ngoài
    // 8px không đổi.
    expect(count('h-2 w-2 shrink-0 rounded-full')).toBeGreaterThan(20);
    expect(count('h-2 w-2 shrink-0 rounded-full bg-red-700')).toBeGreaterThan(0);
    expect(layerCode).toContain(
      '@media (forced-colors: active) {\n' +
        "  [class~='h-2'][class~='w-2'][class~='rounded-full'] {\n" +
        '    border: 1px solid CanvasText;\n' +
        '    background-color: Highlight;\n' +
        '  }\n' +
        "  [class~='h-2'][class~='w-2'][class~='rounded-full'][class~='bg-red-700'] {\n" +
        '    background-color: CanvasText;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(2) tăng tương phản: chấm trạng thái nhận viền điều khiển mẫu 3', () => {
    // Cùng chấm tròn 8px ở mục (1): người dùng yêu cầu tăng
    // tương phản đã nhận chữ, viền nhạt và tiêu điểm đậm lên,
    // nhưng chấm nhỏ vẫn chỉ dựa vào nền xanh đậm hoặc đỏ trên
    // trắng. Viền điều khiển mẫu 3 sẵn có vẽ ranh giới mà không
    // thêm màu mới; hộp tính cả viền nên kích thước ngoài 8px
    // không đổi.
    expect(layerCode).toContain(
      '@media (prefers-contrast: more) {\n' +
        "  [class~='h-2'][class~='w-2'][class~='rounded-full'] {\n" +
        '    border: 1px solid var(--his-mau3-control-border);\n' +
        '  }\n' +
        '}',
    );
  });

  it('(3) in ấn: chấm trạng thái còn đọc được trên giấy', () => {
    // Nền xanh đậm và đỏ của chấm không in khi trình duyệt tắt
    // in nền nên chấm mất hẳn trên giấy trắng, hai trạng thái
    // chỉ còn chữ kề bên. Nay chấm thường trả rỗng ruột viền
    // đen, chấm đỏ trả đặc đen, phân biệt bằng ruột chấm như
    // phân biệt bằng màu trên màn hình mà không cần in màu.
    expect(layerCode).toContain(
      '@media print {\n' +
        "  [class~='h-2'][class~='w-2'][class~='rounded-full'] {\n" +
        '    border: 1px solid black;\n' +
        '    background-color: white;\n' +
        '  }\n' +
        "  [class~='h-2'][class~='w-2'][class~='rounded-full'][class~='bg-red-700'] {\n" +
        '    background-color: black;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(4) giảm chuyển động: điều khiển con trong vùng đang bận còn con trỏ tiến trình', () => {
    // Vòng 98 đã cho vùng đang bận theo aria-busy con trỏ tiến
    // trình khi vòng quay đứng yên, nhưng con trỏ chỉ thừa kế
    // khi điều khiển con không khai riêng; nút, liên kết, nhãn
    // và ô nhập trong biểu mẫu hoặc vùng dữ liệu đang bận vẫn
    // giữ con trỏ tại chỗ, kể cả con trỏ bàn tay của nhãn chọn.
    // Điều khiển con còn dùng được nhận cùng con trỏ tiến
    // trình, điều khiển tắt giữ con trỏ cấm sẵn có.
    expect(count('aria-busy')).toBeGreaterThan(10);
    expect(count('cursor-pointer')).toBeGreaterThan(0);
    expect(css.slice(0, layerStart)).not.toContain("[aria-busy='true'] :where(");
    expect(layerCode).toContain(
      '@media (prefers-reduced-motion: reduce) {\n' +
        "  [aria-busy='true']\n" +
        '    :where(a, button, summary, label, input, select, textarea):not(\n' +
        '      :disabled\n' +
        "    ):not([aria-disabled='true']) {\n" +
        '    cursor: progress;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(5) con trỏ thô: nút bóng trong ô nhập không phóng to khi chạm đúp', () => {
    // Vòng 98 đã khai thao tác chạm chỉ gồm cuộn và chụm phóng
    // cho điều khiển tương tác, nhưng bốn nút do trình duyệt tự
    // vẽ trong ô nhập, gồm chọn tệp, xóa tìm kiếm và mở lịch,
    // chưa được khai tường minh như cỡ chữ của chúng các vòng
    // trước; chạm đúp nhanh lên các nút nhỏ này trên thiết bị
    // cảm ứng vẫn có thể kích hoạt phóng to làm lệch khung
    // trải hết màn hình giữa lúc thao tác.
    expect(count("type=\"search\"") + count("type='date'")).toBeGreaterThan(0);
    expect(css.slice(0, layerStart)).not.toContain('::file-selector-button {\n    touch-action');
    expect(layerCode).toContain(
      '@media (any-pointer: coarse) {\n' +
        '  body input::file-selector-button,\n' +
        '  body input::-webkit-file-upload-button,\n' +
        '  body input::-webkit-search-cancel-button,\n' +
        '  body input::-webkit-calendar-picker-indicator {\n' +
        '    touch-action: manipulation;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(6) màn hình thấp: đệm chân trang theo thanh điều hướng đã thu, thẻ hộp thoại gọn lại', () => {
    // Vòng 97 đã thu thanh điều hướng nhanh cố định dưới từ
    // 56px còn 44px trên màn hình thấp và khai lại token chiều
    // cao, nhưng đệm dưới chân trang dưới 1024px vẫn cứng 6rem
    // để tránh thanh cũ, thừa 36px khoảng trống cuối trang trên
    // khung cao khoảng 360px; thẻ hộp thoại xác nhận vẫn đệm
    // 1,25rem bốn phía. Màn hình thấp đệm chân trang theo đúng
    // token cộng khoảng thở và vùng an toàn, thẻ hộp thoại đệm
    // dọc hẹp lại, vẫn tránh thanh điều hướng và giữ nút bấm
    // trong khung nhìn thấy.
    expect(css.slice(0, layerStart)).toContain(
      'padding-bottom: calc(6rem + env(safe-area-inset-bottom));',
    );
    expect(layerCode).toContain(
      '@media (max-height: 480px) and (max-width: 1023px) {\n' +
        '  .his-footer {\n' +
        '    padding-bottom: calc(\n' +
        '      var(--his-bottom-nav-height) + 1rem + env(safe-area-inset-bottom)\n' +
        '    );\n' +
        '  }\n' +
        '}',
    );
    expect(layerCode).toContain('@media (max-height: 480px) {');
    expect(layerCode).toContain(
      '  .his-dialog-card {\n' +
        '    padding-top: 1rem;\n' +
        '    padding-bottom: 1rem;\n' +
        '  }',
    );
  });
});
