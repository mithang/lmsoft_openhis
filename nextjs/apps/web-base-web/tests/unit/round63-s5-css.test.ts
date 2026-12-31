import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 63 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang trắng, không thanh bên, nội
 * dung trải hết màn hình, một màu xanh, không chuyển màu. Cải
 * thiện duy nhất của vòng này: điều khiển tắt không bị mờ chồng
 * độ mờ của tiện ích tại chỗ khi người dùng bật tương phản
 * cưỡng bức hoặc yêu cầu tăng tương phản, vì hệ thống đã tự
 * phân biệt trạng thái tắt bằng màu hệ thống/chữ xám sẵn có.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 63 S5 web-base-web');
const nextLayer = css
  .slice(layerStart + 1)
  .search(/Vòng \d+ S5 web-base-web/);
const layer = css.slice(
  layerStart,
  nextLayer === -1 ? undefined : layerStart + 1 + nextLayer,
);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Mốc vòng nằm trong chú thích mở đầu nên bỏ nốt phần chú thích
// đó trước khi quét mã, tránh tính màu chỉ nhắc trong chú thích.
const layerCode = layer
  .slice(layer.indexOf('*/') + 2)
  .replace(/\/\*[\s\S]*?\*\//g, '');
const crud = readFileSync(
  join(root, 'src/components/BaseCrudClient.tsx'),
  'utf8',
);
const changePassword = readFileSync(
  join(root, 'src/app/doi-mat-khau/ChangePasswordClient.tsx'),
  'utf8',
);
const dot160 = readFileSync(
  join(root, 'src/components/BaseDot160Tools.tsx'),
  'utf8',
);

describe('vòng 63 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 63 đứng sau lớp tiện ích ở đầu tệp và sau vòng 62
    // nên thắng tiện ích độ mờ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 63 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 63 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 62 S5 web-base-web'),
    );
  });

  it('một xanh #003087, không chuyển màu, lớp mới không thêm màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 63 chỉ trả độ mờ về 1, không khai mã màu nào.
    expect(layerCode).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ và giảm chuyển động vẫn được khóa ở lớp nền', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('scroll-behavior: auto !important;');
  });

  it('globals.css không CJK, không ký tự thay thế, chuẩn NFC', () => {
    expect(css).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    // Mọi chuỗi content hiển thị đều rỗng, không chữ thiếu dấu
    // nào sinh ra từ CSS.
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map(
      (m) => m[1],
    );
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 63 S5 — điều khiển tắt không mờ chồng khi tăng tương phản', () => {
  it('nơi dùng thật còn độ mờ 0,7 đã có dự phòng tương phản', () => {
    // Hai ô tích trong lưới CRUD mờ theo aria-disabled và từ
    // vòng 64 S3 đã trả độ mờ khi tương phản cưỡng bức.
    expect(crud.match(/aria-disabled:opacity-70/g)).toHaveLength(2);
    expect(crud.match(/aria-disabled:forced-colors:opacity-100/g)).toHaveLength(2);
    // Ô mật khẩu tắt theo disabled gốc cũng mờ 0,7 tại chỗ.
    expect(changePassword).toContain('disabled:opacity-70');
    // Tiền lệ đúng đã có tại chỗ ở công cụ đợt 160: trả độ mờ
    // về 1 khi tương phản cưỡng bức, vòng này nâng thành lớp nền.
    expect(dot160).toContain('aria-disabled:forced-colors:opacity-100');
  });

  it('một quy tắc chung cho tương phản cưỡng bức và tăng tương phản', () => {
    expect(layer).toContain(
      '@media (forced-colors: active), (prefers-contrast: more) {',
    );
    // Bộ chọn kèm [class] đạt cùng độ ưu tiên với tiện ích độ mờ
    // tại chỗ và đứng cuối tệp nên thắng khi hòa, không cần
    // cưỡng bức mức cao nhất.
    expect(layer).toContain(
      "[class]:disabled,\n  [class][aria-disabled='true'] {\n    opacity: 1;\n  }",
    );
    expect(layerCode).not.toContain('!important');
  });
});
