import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 62 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang trắng, không thanh bên, nội
 * dung trải hết màn hình, một màu xanh, không chuyển màu; chữ ô
 * nhập 16px chống phóng to theo thiết bị cảm ứng thuần ở mọi bề
 * rộng, tương phản cưỡng bức giữ dấu trạng thái lỗi/tắt/chọn/mở
 * bằng nét và màu hệ thống, in ấn mở khối details đang đóng và
 * không để chữ trắng mất trên giấy, tăng tương phản đậm token.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 62 S5 web-base-web');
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
const coSo = readFileSync(join(root, 'src/app/co-so/page.tsx'), 'utf8');
const clients = readFileSync(
  join(root, 'src/components/ClientsDataPanel.tsx'),
  'utf8',
);
const tabs = readFileSync(
  join(root, 'src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx'),
  'utf8',
);
const orgs = readFileSync(join(root, 'src/components/OrgsClient.tsx'), 'utf8');
const auth = readFileSync(
  join(root, 'src/components/AppOrgAuthClient.tsx'),
  'utf8',
);
const dialog = readFileSync(
  join(root, 'src/components/OceanConfirmDialog.tsx'),
  'utf8',
);
const login = readFileSync(join(root, 'src/app/login/page.tsx'), 'utf8');

describe('vòng 62 S5 — cấu trúc tệp CSS mẫu 3', () => {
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
    // Lớp vòng 62 chỉ khai trực tiếp trắng in ấn (đen dùng từ
    // khóa); xanh mẫu 3 và màu hệ thống đi qua token/từ khóa.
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

describe('vòng 62 S5 — chống phóng to trên thiết bị cảm ứng', () => {
  it('chữ ô nhập 16px theo con trỏ thô ở mọi bề rộng', () => {
    // Lớp vòng 61 chỉ phủ dưới 1024px; máy tính bảng cảm ứng
    // xoay ngang rộng hơn vẫn bị trình duyệt tự phóng to.
    expect(css).toContain('@media (width < 1024px) {');
    expect(layer).toContain('@media (hover: none) and (pointer: coarse) {');
    expect(layer).toContain(
      ".his-dialog-card\n    input:not([type='checkbox']):not([type='radio']):not([type='hidden']):not(",
    );
    expect(layer).toContain(
      'main select,\n  main textarea,\n  .his-dialog-card select,\n  .his-dialog-card textarea {\n    font-size: 16px;',
    );
    expect(dialog).toContain('his-dialog-card');
    expect(login).toContain('his-login-shell');
  });

  it('chữ không tự phình khi xoay ngang thiết bị', () => {
    expect(layer).toContain('-webkit-text-size-adjust: 100%;');
    expect(layer).toContain('text-size-adjust: 100%;');
  });
});

describe('vòng 62 S5 — tương phản cưỡng bức giữ dấu trạng thái', () => {
  it('ô lỗi viền đứt nét, điều khiển tắt chữ hệ thống xám', () => {
    expect(auth).toContain('aria-invalid=');
    expect(auth).toContain('aria-disabled=');
    const forced = layer.slice(
      layer.indexOf('@media (forced-colors: active)'),
      layer.indexOf('@media print'),
    );
    expect(forced).toContain(
      "main [aria-invalid='true'] {\n    outline: 2px dashed CanvasText;",
    );
    expect(forced).toContain(
      "[aria-disabled='true'] {\n    color: GrayText;\n    border-color: GrayText;",
    );
  });

  it('thẻ đang chọn và nút đang mở gạch chân, gợi ý/chọn chữ hệ thống', () => {
    expect(tabs).toContain('aria-selected={tab === t.key}');
    expect(orgs).toContain('aria-expanded={selected !== null');
    const forced = layer.slice(
      layer.indexOf('@media (forced-colors: active)'),
      layer.indexOf('@media print'),
    );
    expect(forced).toContain("[role='tab'][aria-selected='true'],");
    expect(forced).toContain("[aria-expanded='true'] {");
    expect(forced).toContain('text-decoration-line: underline;');
    expect(forced).toContain(
      'main :where(input, textarea)::placeholder {\n    color: GrayText;',
    );
    expect(forced).toContain(
      '::selection {\n    background-color: Highlight;\n    color: HighlightText;',
    );
  });
});

describe('vòng 62 S5 — in ấn sạch', () => {
  it('mở nội dung khối details đang đóng trong main khi in', () => {
    expect(coSo).toContain('data-testid="co-so-load-guidance"');
    expect(clients).toContain('<details>');
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain(
      'main details:not([open]) > *:not(summary) {\n    display: revert !important;',
    );
    expect(print).toContain(
      'main details::details-content {\n    content-visibility: visible;',
    );
  });

  it('chữ trắng trả về đen, bỏ chiều cao toàn màn hình và tiêu điểm', () => {
    const print = layer.slice(layer.indexOf('@media print'));
    expect(print).toContain(
      "main [class*='text-white'] {\n    color: black;",
    );
    expect(print).toContain(
      "main a[class*='bg-'] {\n    background-color: #ffffff;\n    border: 1px solid black;",
    );
    expect(print).toContain('min-height: auto !important;');
    expect(print).toContain(
      ':focus-visible {\n    outline: none !important;\n    box-shadow: none !important;',
    );
  });
});

describe('vòng 62 S5 — tăng tương phản theo hệ điều hành', () => {
  it('chữ phụ và viền token đậm lên mức mẫu 3 sẵn có', () => {
    const contrast = layer.slice(
      layer.indexOf('@media (prefers-contrast: more)'),
    );
    expect(contrast).toContain('--his-mau3-muted: var(--his-mau3-text);');
    expect(contrast).toContain(
      '--his-mau3-border: var(--his-mau3-control-border);',
    );
  });
});
