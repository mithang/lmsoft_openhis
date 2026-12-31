import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 100 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Sáu phần
 * còn sót của sáu chế độ hiển thị quanh hộp trạng thái vạch trái
 * 4px cao tối thiểu 72px hoặc 96px (đang tải, trống, cảnh báo):
 * hộp đang tải chỉ khác hộp trống bằng vòng quay nhỏ và chữ, vạch
 * trái vẫn nét liền như hộp thông tin nên tương phản cưỡng bức,
 * tăng tương phản và in ấn đều chưa có dấu phân biệt bằng kiểu
 * nét, hộp trạng thái in còn giữ chiều cao tối thiểu của màn
 * hình và có thể bị cắt đôi trang, giảm chuyển động làm vòng
 * quay đứng yên mà hộp đang tải không có aria-busy nên chưa có
 * con trỏ tiến trình như vòng 98, điều khiển cảm ứng còn vệt
 * xám chạm mặc định của trình duyệt di động, và màn hình thấp
 * hộp trạng thái vẫn cao tối thiểu 72px tới 96px kèm đệm đầy đủ
 * trên khung cao khoảng 360px.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 100 S5 web-base-web');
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

describe('vòng 100 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 100 đứng sau lớp tiện ích ở đầu tệp và sau vòng 99
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 100 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 100 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 99 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 100 chỉ đổi kiểu nét, con trỏ, vệt chạm, chiều cao
    // và đệm nên không khai mã màu nào, kể cả trong bộ chọn.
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

describe('vòng 100 S5 — sáu phần còn sót của sáu chế độ hiển thị', () => {
  it('(1) tương phản cưỡng bức: hộp đang tải vạch trái nét đứt', () => {
    // Hộp trạng thái đang tải nhận biết bằng vòng quay con trực
    // tiếp, gồm vòng quay chung và vòng quay họ CRUD; hộp trống
    // và hộp thông tin không có vòng quay nên không bị chạm tới.
    // Vạch trái nét đứt nghĩa là chưa xong, phân biệt bằng kiểu
    // nét với hộp thông tin nét liền và hộp lỗi nét đôi các vòng
    // trước, không dựa vào màu xanh đã bị hệ thống ép.
    expect(count('min-h-[72px]')).toBeGreaterThan(5);
    expect(count('min-h-[96px]')).toBeGreaterThan(5);
    expect(count('his-crud-spinner')).toBeGreaterThan(5);
    expect(css.slice(0, layerStart)).not.toContain('border-left-style: dashed');
    expect(layerCode).toContain(
      '@media (forced-colors: active) {\n' +
        "  [role='status']:has(> [class~='animate-spin'], > .his-crud-spinner) {\n" +
        '    border-left-style: dashed;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(2) tăng tương phản: hộp đang tải vạch trái nét đứt', () => {
    // Người dùng yêu cầu tăng tương phản đã nhận chữ, viền và
    // vòng quay đậm lên, nhưng hộp đang tải vẫn cùng vạch trái
    // nét liền một xanh như hộp trống và hộp thông tin, chỉ khác
    // vòng quay nhỏ. Cùng nét đứt như tương phản cưỡng bức vẽ
    // dấu chưa xong bằng kiểu nét mà không thêm màu mới.
    expect(layerCode).toContain(
      '@media (prefers-contrast: more) {\n' +
        "  [role='status']:has(> [class~='animate-spin'], > .his-crud-spinner) {\n" +
        '    border-left-style: dashed;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(3) in ấn: hộp đang tải nét đứt, hộp vạch nhấn không cắt đôi trang, bỏ chiều cao tối thiểu', () => {
    // Khi in vòng quay đã ẩn từ các vòng trước, chữ đang tải vẫn
    // in làm ngữ cảnh nên hộp đang tải cần nét đứt để còn khác
    // hộp trống trên giấy đen trắng. Hộp vạch nhấn trái hoặc trên
    // 4px không bị cắt đôi trang, và chiều cao tối thiểu 72px
    // hoặc 96px của màn hình không giữ khoảng trống thừa trên
    // giấy; đệm tại chỗ giữ nguyên.
    expect(layerCode).toContain(
      '@media print {\n' +
        "  [role='status']:has(> [class~='animate-spin'], > .his-crud-spinner) {\n" +
        '    border-left-style: dashed;\n' +
        '  }\n' +
        "  [class~='border-l-4'],\n" +
        "  [class~='border-t-4'] {\n" +
        '    break-inside: avoid;\n' +
        '  }\n' +
        "  [class~='min-h-[72px]'],\n" +
        "  [class~='min-h-[96px]'] {\n" +
        '    min-height: 0;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(4) giảm chuyển động: hộp đang tải còn con trỏ tiến trình', () => {
    // Giảm chuyển động làm vòng quay đứng yên; vùng đang bận
    // theo aria-busy đã có con trỏ tiến trình từ vòng 98, nhưng
    // hộp trạng thái đang tải không khai aria-busy nên chưa có
    // dấu hiệu tĩnh nào ngoài chữ. Hộp nhận biết bằng vòng quay
    // con trực tiếp nhận cùng con trỏ tiến trình của hệ điều
    // hành, chữ trạng thái kề bên giữ nguyên như trước.
    expect(count('role="status"')).toBeGreaterThan(20);
    expect(css.slice(0, layerStart)).not.toContain(
      "[role='status']:has(> [class~='animate-spin']",
    );
    expect(layerCode).toContain(
      '@media (prefers-reduced-motion: reduce) {\n' +
        "  [role='status']:has(> [class~='animate-spin'], > .his-crud-spinner) {\n" +
        '    cursor: progress;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(5) con trỏ thô: điều khiển cảm ứng không vệt xám chạm mặc định', () => {
    // Chạm đúp phóng to đã chống ở vòng 98 và 99, nhưng trình
    // duyệt di động vẫn vẽ vệt xám mặc định phủ điều khiển khi
    // chạm, một màu xám ngoài mẫu 3 làm nhiễu trạng thái di
    // chuột, tiêu điểm và đang bấm đã khai tại chỗ. Mọi thiết bị
    // có bất kỳ con trỏ thô nào đều bỏ vệt chạm cho cùng nhóm
    // điều khiển tương tác vòng 98; máy tính chỉ có chuột giữ
    // nguyên.
    expect(css.slice(0, layerStart)).not.toContain('-webkit-tap-highlight-color');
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
        '    -webkit-tap-highlight-color: transparent;\n' +
        '  }\n' +
        '}',
    );
  });

  it('(6) màn hình thấp: hộp trạng thái thu chiều cao tối thiểu và đệm dọc', () => {
    // Màn hình thấp vòng 97 tới 99 đã thu menu, điều hướng
    // nhanh, chân trang và hộp thoại, nhưng hộp trạng thái trống
    // và đang tải vẫn cao tối thiểu 72px hoặc 96px kèm đệm dọc
    // 1rem, chiếm gần một phần ba khung cao khoảng 360px trước
    // cả nội dung. Màn hình thấp hạ chiều cao tối thiểu về vùng
    // chạm 44px và đệm dọc hẹp lại, chữ trạng thái vẫn đủ chỗ;
    // màn hình cao hơn 480px giữ nguyên mọi lớp trước.
    expect(css.slice(0, layerStart)).not.toContain("[class~='min-h-[72px]']");
    expect(layerCode).toContain(
      '@media (max-height: 480px) {\n' +
        "  [class~='min-h-[72px]'],\n" +
        "  [class~='min-h-[96px]'] {\n" +
        '    min-height: 44px;\n' +
        '    padding-top: 0.75rem;\n' +
        '    padding-bottom: 0.75rem;\n' +
        '  }\n' +
        '}',
    );
  });
});
