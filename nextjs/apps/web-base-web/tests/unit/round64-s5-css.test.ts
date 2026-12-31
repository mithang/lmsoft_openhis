import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 64 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang trắng, không thanh bên, nội
 * dung trải hết màn hình, một màu xanh, không chuyển màu. Cải
 * thiện duy nhất của vòng này: ô tích và ô chọn tròn đang tắt
 * dùng màu nhấn hệ thống GrayText khi tương phản cưỡng bức, vì
 * dấu tích vẫn theo màu nhấn tại chỗ chứ không theo màu chữ và
 * viền GrayText đã khai ở vòng 62, và độ mờ phân biệt trạng thái
 * tắt đã được trả về 1 ở vòng 63.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 64 S5 web-base-web');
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
const appOrgAuth = readFileSync(
  join(root, 'src/components/AppOrgAuthClient.tsx'),
  'utf8',
);
const dot160 = readFileSync(
  join(root, 'src/components/BaseDot160Tools.tsx'),
  'utf8',
);

describe('vòng 64 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 64 đứng sau lớp tiện ích ở đầu tệp và sau vòng 63
    // nên thắng tiện ích màu nhấn cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 64 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 64 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 63 S5 web-base-web'),
    );
  });

  it('một xanh #003087, không chuyển màu, lớp mới không thêm màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 64 chỉ dùng màu hệ thống GrayText, không khai mã
    // màu cứng nào.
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

describe('vòng 64 S5 — ô tích tắt giữ màu hệ thống khi cưỡng bức', () => {
  it('nơi dùng thật giữ màu nhấn hệ thống cho ô tích tắt', () => {
    // Hai ô tích trong lưới CRUD mang màu nhấn xanh tại chỗ, mờ
    // theo aria-disabled và nay đã khai màu nhấn GrayText khi
    // tương phản cưỡng bức tại chỗ như ba nơi khác; lớp chung
    // vòng 64 vẫn khóa thêm ô tắt theo disabled gốc.
    expect(crud.match(/accent-\[#003087\]/g)).toHaveLength(2);
    expect(crud.match(/aria-disabled:opacity-70/g)).toHaveLength(2);
    expect(
      crud.match(/aria-disabled:forced-colors:accent-\[GrayText\]/g),
    ).toHaveLength(2);
    expect(appOrgAuth.match(/aria-disabled:forced-colors:accent-\[GrayText\]/g)).toHaveLength(1);
    expect(dot160.match(/aria-disabled:forced-colors:accent-\[GrayText\]/g)).toHaveLength(2);
  });

  it('một quy tắc chung cho ô tích và ô chọn tròn đang tắt', () => {
    expect(layer).toContain('@media (forced-colors: active) {');
    // Bộ chọn kèm thuộc tính loại ô và trạng thái tắt nặng hơn
    // tiện ích màu nhấn tại chỗ nên thắng mà không cần cưỡng
    // bức mức cao nhất, và chỉ áp khi tương phản cưỡng bức.
    expect(layer).toContain(
      "input[type='checkbox']:disabled,\n" +
        "  input[type='radio']:disabled,\n" +
        "  input[type='checkbox'][aria-disabled='true'],\n" +
        "  input[type='radio'][aria-disabled='true'] {\n" +
        '    accent-color: GrayText;\n' +
        '  }',
    );
    expect(layerCode).not.toContain('!important');
    expect(layerCode).not.toContain('prefers-contrast');
    expect(layerCode).not.toContain('@media print');
  });
});
