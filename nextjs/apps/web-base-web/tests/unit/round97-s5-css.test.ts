import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 97 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Nhóm khuyết
 * còn sót là chiều cao màn hình thấp (điện thoại xoay ngang, cửa
 * sổ chia đôi, hộp truyền hình): tệp chưa từng khai theo chiều
 * cao nên menu ngang dính trên, thanh điều hướng nhanh cố định
 * dưới và thanh hành động biểu mẫu dính đáy cùng ăn gần nửa khung
 * nhìn 360px, đệm cuộn phía trên chừa 5rem cho menu dính và hộp
 * thoại xác nhận đệm 1rem bốn phía.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 97 S5 web-base-web');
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

describe('vòng 97 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 97 đứng sau lớp tiện ích ở đầu tệp và sau vòng 96
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 97 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 97 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 96 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 97 chỉ đổi vị trí, đệm và chiều cao nên không khai
    // mã màu nào, kể cả trong bộ chọn.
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

describe('vòng 97 S5 — chiều cao màn hình thấp chưa từng được khai', () => {
  it('cả nhóm nằm trong một khối chiều cao tối đa 480px', () => {
    // Trước vòng này tệp chỉ khai theo chiều ngang, con trỏ và
    // các yêu cầu hiển thị của người dùng, chưa từng khai theo
    // chiều cao: điện thoại xoay ngang cao khoảng 360 tới 430px
    // nhận nguyên khung cố định của màn hình cao.
    expect(layerCode).toContain('@media (max-height: 480px) {');
    expect(layerCode.split('@media (max-height: 480px) {').length - 1).toBe(1);
  });

  it('(1) menu ngang bỏ dính trên, trả chiều cao cho nội dung', () => {
    // Menu ngang dính trên cùng cao ít nhất 44px cộng đệm dọc,
    // trên khung 360px là hơn một phần bảy màn hình luôn bị giữ
    // lại khi cuộn bảng và biểu mẫu dài. Màn hình thấp menu nằm
    // yên ở đầu trang như thanh trên, cuộn lên đầu là thấy lại.
    expect(count('his-menubar sticky')).toBe(1);
    expect(layerCode).toContain(
      '.his-menubar {\n' + '    position: static;\n' + '  }',
    );
  });

  it('(2) đệm cuộn phía trên rút theo menu không còn dính', () => {
    // Đệm cuộn phía trên 5rem chừa chỗ cho menu dính; menu đã
    // nằm yên ở đầu trang mà đệm giữ nguyên thì neo trong trang
    // và phần tử nhận tiêu điểm bằng bàn phím nhảy xuống chừa
    // khoảng trống 80px, gần một phần tư khung 360px.
    expect(css).toContain('scroll-padding-top: 5rem;');
    expect(layerCode).toContain(
      'html {\n' + '    scroll-padding-top: 0.75rem;\n' + '  }',
    );
  });

  it('(3) điều hướng nhanh thu về 44px, chỉ còn nhãn chữ', () => {
    // Thanh điều hướng nhanh cố định dưới cao 56px cộng vùng an
    // toàn; nội dung biểu tượng 20px, nhãn chữ và đệm dọc tự nó
    // đã gần 56px nên chỉ hạ chiều cao tối thiểu không thu được.
    // Màn hình thấp ẩn biểu tượng trang trí, nhãn chữ giữ nguyên
    // và vùng chạm vẫn đạt 44px; token chiều cao khai lại 44px
    // để đệm cuộn phía dưới vòng 45 tự khớp theo biến.
    expect(count('min-h-[56px]')).toBe(1);
    expect(css).toContain('--his-bottom-nav-height: 56px;');
    expect(layerCode).toContain(
      ':root {\n' + '    --his-bottom-nav-height: 44px;\n' + '  }',
    );
    expect(layerCode).toContain(
      '.his-bottom-nav a {\n' +
        '    min-height: 44px;\n' +
        '    padding-top: 0.25rem;\n' +
        '    padding-bottom: 0.25rem;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      '.his-bottom-nav svg {\n' + '    display: none;\n' + '  }',
    );
  });

  it('(4) thanh hành động biểu mẫu bỏ dính đáy', () => {
    // Thanh hành động dính đáy cao khoảng 68px nằm ngay trên
    // thanh điều hướng nhanh; cộng menu dính phía trên, ba lớp
    // cố định giữ gần nửa khung 360px và biểu mẫu chỉ còn một
    // ô nhập nhìn thấy. Màn hình thấp thanh hành động nằm yên
    // cuối biểu mẫu, nút lưu và hủy vẫn đủ 44px tại chỗ.
    expect(count('his-form-actions sticky')).toBe(1);
    expect(layerCode).toContain(
      '.his-form-actions {\n' + '    position: static;\n' + '  }',
    );
  });

  it('(5) hộp thoại xác nhận đệm hẹp, thẻ cao thêm 1rem', () => {
    // Hậu cảnh hộp thoại đệm 1rem bốn phía và thẻ giới hạn chiều
    // cao trừ 2rem; trên khung 360px thẻ mất 32px cho đệm trong
    // khi nội dung xác nhận phải cuộn trong thẻ. Màn hình thấp
    // đệm còn 0,5rem và trần chiều cao thẻ trừ đúng 1rem khớp
    // đệm mới, nút xác nhận và hủy dễ thấy hơn mà không tràn.
    expect(count('his-dialog-backdrop')).toBe(1);
    expect(layerCode).toContain(
      '.his-dialog-backdrop {\n' + '    padding: 0.5rem;\n' + '  }',
    );
    expect(layerCode).toContain(
      '.his-dialog-card {\n' +
        '    max-height: calc(100dvh - 1rem);\n' +
        '  }',
    );
  });
});
