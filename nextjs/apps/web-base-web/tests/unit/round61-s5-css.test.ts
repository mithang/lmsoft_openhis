import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 61 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang trắng, không thanh bên, nội
 * dung trải hết màn hình, một màu xanh, không chuyển màu; chữ ô
 * nhập 16px chống phóng to mở rộng tới máy tính bảng, in ấn ẩn
 * truy cập nhanh và liên kết phân trang nhưng giữ số trang cùng
 * tên thẻ đang chọn, tương phản cưỡng bức gạch chân mục đang
 * xem/nút đang bật và giữ chấm trạng thái bằng màu hệ thống.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 61 S5 web-base-web');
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
const home = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
const tabs = readFileSync(
  join(root, 'src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx'),
  'utf8',
);
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');

describe('vòng 61 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
  });

  it('một xanh #003087, không chuyển màu, lớp mới không thêm màu lạ', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 61 chỉ khai trực tiếp trắng in ấn (đen dùng từ khóa); xanh mẫu
    // 3 và màu hệ thống đi qua token/từ khóa, không màu mới.
    const declared = new Set(
      [...layerCode.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) =>
        m[0].toLowerCase(),
      ),
    );
    expect([...declared].sort()).toEqual(['#ffffff']);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ và giảm chuyển động vẫn được khóa ở lớp nền', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('scroll-behavior: auto !important;');
  });
});

describe('vòng 61 S5 — chữ ô nhập 16px tới máy tính bảng', () => {
  it('quy tắc 16px áp dưới 1024px, không chỉ dưới 640px', () => {
    // Lớp vòng 45 chỉ phủ điện thoại hẹp; lớp vòng 61 phủ thêm
    // máy tính bảng 641–1023px vẫn dùng chữ nhỏ tại chỗ.
    expect(css).toContain('@media (width < 640px)');
    expect(layer).toContain('@media (width < 1024px) {');
    expect(layer).toContain(
      "input:not([type='checkbox']):not([type='radio']):not([type='hidden']):not(\n      [type='range']\n    ):not([type='color']):not([type='file']),",
    );
    expect(layer).toContain(
      'main select[class],\n  main textarea[class],\n  main select,\n  main textarea {\n    font-size: 16px;',
    );
  });
});

describe('vòng 61 S5 — in ấn sạch', () => {
  it('ẩn truy cập nhanh và liên kết phân trang, giữ số trang', () => {
    // Điều hướng truy cập nhanh thật ở trang chủ toàn liên kết;
    // thanh phân trang thật còn liên kết trang trước/trang sau.
    expect(home).toContain('aria-label="Truy cập nhanh"');
    expect(home).toContain('aria-label="Phân trang cách dùng thuốc"');
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain(
      "nav[aria-label='Truy cập nhanh'] {\n    display: none !important;",
    );
    expect(print).toContain(
      "nav[aria-label^='Phân trang'] a {\n    display: none !important;",
    );
    // Không ẩn cả thanh phân trang nên chữ số trang vẫn in.
    expect(print).not.toContain("nav[aria-label^='Phân trang'] {");
  });

  it('dải thẻ chọn chỉ in tên thẻ đang chọn dạng chữ thường', () => {
    expect(tabs).toContain('role="tablist"');
    expect(tabs).toContain('aria-selected={tab === t.key}');
    // Lệnh ẩn nút khi in ở đầu tệp vẫn còn, bộ chọn thẻ đang chọn
    // nặng hơn nên chỉ thẻ đang chọn hiện lại trên giấy.
    expect(css).toContain('button,');
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain(
      "[role='tab'][aria-selected='true'] {\n    display: inline-flex !important;",
    );
    expect(print).toContain('background-color: #ffffff;');
    expect(print).toContain('color: black;');
  });
});

describe('vòng 61 S5 — tương phản cưỡng bức', () => {
  it('mục đang xem và nút đang bật gạch chân, chấm trạng thái thấy rõ', () => {
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
    expect(shell).toContain('his-status-dot');
    const forced = layer.slice(
      layer.indexOf('@media (forced-colors: active)'),
    );
    expect(forced).toContain(".his-menubar a[aria-current='page'],");
    expect(forced).toContain(".his-bottom-nav a[aria-current='page'],");
    expect(forced).toContain("[aria-pressed='true'] {");
    expect(forced).toContain('text-decoration-line: underline;');
    expect(forced).toContain(
      '.his-status-dot {\n    background-color: CanvasText;\n    border: 1px solid CanvasText;',
    );
  });
});
