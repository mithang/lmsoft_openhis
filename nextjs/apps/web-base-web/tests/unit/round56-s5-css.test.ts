import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 56 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang trắng, không thanh bên, nội
 * dung trải hết màn hình, một màu xanh, không chuyển màu; di
 * chuột nút chính giữ một xanh và gạch chân, nút tắt theo
 * aria-disabled giữ xám, tiêu điểm bàn phím ở tương phản cưỡng
 * bức có viền hệ thống thật, in ấn đầu bảng CRUD tĩnh, tự điền
 * trình duyệt giữ nền trắng chữ chính.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 56 S5 web-base-web');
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
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const crud = readFileSync(join(root, 'src/components/BaseCrudClient.tsx'), 'utf8');
const loginForm = readFileSync(join(root, 'src/components/LoginForm.tsx'), 'utf8');
const appOrgAuth = readFileSync(
  join(root, 'src/components/AppOrgAuthClient.tsx'),
  'utf8',
);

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

describe('vòng 56 S5 — cấu trúc tệp CSS mẫu 3', () => {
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
    // Lớp vòng 56 chỉ khai trực tiếp xanh mẫu 3 và trắng; xám/chữ
    // đi qua token mẫu 3, xanh thứ hai chỉ nằm trong bộ chọn khớp
    // tiện ích tại chỗ nên không thành màu khai mới.
    const declared = new Set(
      [...layerCode.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) =>
        m[0].toLowerCase(),
      ),
    );
    expect([...declared].sort()).toEqual(['#003087', '#ffffff']);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 56 S5 — di chuột nút chính chỉ một xanh', () => {
  it('nút chính giữ #003087 và gạch chân, kể cả biến thể cưỡng bức', () => {
    // Tiện ích xanh thứ hai thật vẫn còn ở component nên bộ chọn
    // nhuộm lại ở globals.css không phải bộ chọn chết.
    expect(crud).toContain('hover:bg-[#00215c]');
    expect(loginForm).toContain('hover:bg-[#00215C]');
    expect(layer).toContain(
      "[class*='hover:bg-[#00215']:not([aria-disabled='true']):hover {\n  background-color: #003087;\n  text-decoration-line: underline;",
    );
    expect(layer).toContain(
      "[class*='hover:!bg-[#00215']:not([aria-disabled='true']):hover {\n  background-color: #003087 !important;",
    );
    expect(layer).toContain(
      "[class*='hover:text-[#00215']:hover {\n  color: #003087;",
    );
  });

  it('nút tắt theo aria-disabled giữ xám mẫu 3 khi di chuột', () => {
    // Component này có trạng thái tắt nhưng thiếu quy tắc di chuột
    // riêng cho trạng thái tắt ở tiện ích tại chỗ.
    expect(appOrgAuth).toContain('aria-disabled:bg-[#d8dde0]');
    expect(appOrgAuth).not.toContain('aria-disabled:hover:bg-');
    expect(layer).toContain(
      "[aria-disabled='true'][class*='hover:bg-[#00215']:hover,",
    );
    expect(layer).toContain(
      'background-color: var(--his-mau3-header-grey) !important;\n  color: var(--his-mau3-muted);\n  text-decoration-line: none;',
    );
    expect(contrast('4c6272', 'e8edee')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 56 S5 — tiêu điểm tương phản cưỡng bức', () => {
  it('phần tử chỉ có ring bóng đổ vẫn có viền hệ thống thật', () => {
    // Liên kết bỏ qua điều hướng bỏ viền và chỉ dựa vào ring.
    expect(shell).toContain('focus:outline-none focus:ring-2');
    const forced = layer.slice(layer.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain(
      '[class]:focus-visible {\n    outline: 3px solid Highlight;\n    outline-offset: 2px;\n  }',
    );
    // Đích vẽ vòng vào trong mép giữ lệch âm, không bị cắt mép.
    expect(forced).toContain('.his-main:focus-visible,');
    expect(forced).toContain('.his-login-panel:focus-visible,');
    expect(forced).toContain('.his-bottom-nav a:focus-visible,');
    expect(forced).toContain('outline-offset: -3px;');
    expect(forced).toContain(
      "[class~='focus-visible:outline-offset-[-2px]']:focus-visible {\n    outline-offset: -2px;",
    );
  });
});

describe('vòng 56 S5 — in ấn và tự điền', () => {
  it('đầu bảng CRUD dính khi cuộn trả về tĩnh khi in', () => {
    expect(css).toContain('.his-crud-table thead th {\n  position: sticky;');
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain(
      '.his-crud-table thead th {\n    position: static;\n  }',
    );
  });

  it('tự điền đăng nhập giữ nền trắng, chữ chính đạt AA', () => {
    expect(loginForm).toContain('autoComplete="username"');
    expect(loginForm).toContain('autoComplete="current-password"');
    expect(layer).toContain('main input:-webkit-autofill,');
    expect(layer).toContain('-webkit-box-shadow: 0 0 0 1000px #ffffff inset;');
    expect(layer).toContain('-webkit-text-fill-color: var(--his-mau3-text);');
    expect(layer).toContain('caret-color: #003087;');
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    const forced = layer.slice(layer.lastIndexOf('@media (forced-colors: active)'));
    expect(forced).toContain('-webkit-text-fill-color: CanvasText;');
  });
});
