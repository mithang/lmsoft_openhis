import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 55 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087 chữ trắng, menu ngang trắng phẳng không
 * bóng, không thanh bên, nội dung trải hết màn hình, một màu
 * xanh, không chuyển màu; in ấn ẩn đường dẫn phân cấp, thanh
 * hành động dính đáy và lớp phủ hộp thoại xác nhận; tiêu điểm
 * đích bỏ qua đăng nhập vẽ vào trong mép, không bị cắt hai mép.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 55 S5 web-base-web');
const nextLayer = css
  .slice(layerStart + 1)
  .search(/Vòng \d+ S5 web-base-web/);
const layer = css.slice(
  layerStart,
  nextLayer === -1 ? undefined : layerStart + 1 + nextLayer,
);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const layerCode = layer.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const dialog = readFileSync(
  join(root, 'src/components/OceanConfirmDialog.tsx'),
  'utf8',
);
const crud = readFileSync(join(root, 'src/components/BaseCrudClient.tsx'), 'utf8');
const login = readFileSync(join(root, 'src/app/login/page.tsx'), 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 55 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
  });

  it('một xanh #003087, không chuyển màu, nội dung trải hết màn hình', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Lớp vòng 55 chỉ khai màu mẫu 3; hai xanh nhạt chỉ còn xuất
    // hiện trong bộ chọn của lớp bị nhuộm lại thành trắng.
    const declared = new Set(
      [...layerCode.matchAll(/#[0-9a-fA-F]{6}\b/g)]
        .map((m) => m[0].toLowerCase())
        .filter((hex) => hex !== '#c2dcec' && hex !== '#eaf4fa'),
    );
    expect([...declared].sort()).toEqual(['#003087', '#ffffff']);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 55 S5 — thanh trên một xanh, menu ngang phẳng', () => {
  it('chữ phụ và nhãn cổng trên thanh trên trả về trắng', () => {
    // Hai lớp xanh nhạt thật vẫn còn trong Shell nên lớp nhuộm
    // lại ở globals.css là cần thiết, không phải bộ chọn chết.
    expect(shell).toContain('text-[#C2DCEC]');
    expect(shell).toContain('text-[#EAF4FA]');
    expect(layer).toContain(".his-topbar [class~='text-[#C2DCEC]'],");
    expect(layer).toContain(".his-topbar [class~='text-[#EAF4FA]'] {");
    expect(layer).toContain('color: #ffffff;');
  });

  it('danh mục thả xuống menu ngang bỏ bóng đổ lớn', () => {
    expect(shell).toContain('his-menu-details');
    expect(shell).toContain('shadow-lg');
    expect(layer).toContain('.his-menu-details > ul {\n  box-shadow: none;\n}');
  });
});

describe('vòng 55 S5 — in ấn chỉ còn nội dung chính', () => {
  it('ẩn đường dẫn phân cấp, thanh hành động và lớp phủ hộp thoại', () => {
    // Ba khối thật vẫn tồn tại trong component/trang tương ứng.
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(crud).toContain('his-form-actions sticky bottom-0');
    expect(dialog).toContain('his-dialog-backdrop fixed inset-0');
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain("nav[aria-label='Đường dẫn phân cấp'],");
    expect(print).toContain('.his-dialog-backdrop,');
    expect(print).toContain('.his-form-actions {');
    expect(print).toContain('display: none !important;');
    // Khung điều hướng ẩn khi in của lớp mẫu 3 phía trên giữ nguyên.
    expect(css).toContain('.his-menubar,\n  .his-footer,\n  .his-bottom-nav {');
  });
});

describe('vòng 55 S5 — tiêu điểm đích bỏ qua đăng nhập', () => {
  it('vòng tiêu điểm vẽ vào trong mép, thắng tiện ích bỏ viền', () => {
    expect(login).toContain('his-login-panel');
    expect(login).toContain('tabIndex={-1}');
    expect(login).toContain('outline-none');
    expect(layer).toContain(
      '.his-login-panel:focus-visible {\n  outline: 3px solid #003087;\n  outline-offset: -3px;\n}',
    );
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
    // Tương phản cưỡng bức trả màu nhấn hệ thống.
    const forced = layer.slice(layer.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.his-login-panel:focus-visible {');
    expect(forced).toContain('outline-color: Highlight;');
  });
});
