import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 44 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang, không thanh bên, nội dung
 * trải hết màn hình, trắng trong nghiêm túc, một màu xanh,
 * không chuyển màu; điều khiển biểu mẫu có tiêu điểm rõ, chiều
 * cao tối thiểu, bảng trắng đầu xám nhạt, lỗi và trạng thái tắt
 * đạt tương phản AA, điện thoại 390px không tràn ngang, giảm
 * chuyển động tắt cả chuyển động của lớp tiện ích.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
const layer = css.slice(css.indexOf('Vòng 44 S5 web-base-web'));
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');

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

describe('vòng 44 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    // Sau khi bỏ chú thích không còn dấu đóng chú thích sót lại.
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
  });

  it('một xanh #003087, không chuyển màu, nội dung trải hết màn hình', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('max-width: none;');
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
  });

  it('bảng trắng, đầu bảng xám nhạt chữ tối đạt AA', () => {
    expect(css).toContain('main table,\n.his-crud-table table {\n  background-color: #ffffff;');
    expect(css).toContain('background-color: #e8edee;');
    expect(contrast('212b32', 'e8edee')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'e8edee')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vòng 44 S5 — điều khiển biểu mẫu', () => {
  it('tiêu điểm bàn phím rõ: viền 3px xanh đậm, vàng trên thanh đậm', () => {
    expect(css).toContain(':focus-visible');
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('outline: 3px solid #ffdd00;');
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('ffdd00', '003087')).toBeGreaterThanOrEqual(3);
  });

  it('ô nhập, ô chọn, vùng chữ và nút cao tối thiểu 44px ở lớp nền', () => {
    expect(layer).toContain('min-height: 44px;');
    for (const selector of ['button', 'select', 'textarea']) {
      expect(layer).toContain(selector);
    }
    expect(layer).toContain("input:not([type='checkbox'])");
    expect(layer).toContain("input:not([type='checkbox']):not([type='radio'])");
    expect(layer).toContain(":not([type='hidden'])");
  });

  it('ô lỗi aria-invalid có viền đỏ đậm đạt AA, không chỉ dựa vào component', () => {
    expect(layer).toContain("[aria-invalid='true']");
    expect(layer).toContain('border-color: var(--his-danger);');
    expect(css).toContain('--his-danger: #b91c1c;');
    expect(contrast('b91c1c', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('nút tắt không mờ dưới AA: bỏ opacity 0,55, dùng xám chữ phụ', () => {
    expect(layer).toContain(':where(.his-btn:disabled, .his-btn-primary:disabled)');
    expect(layer).toContain('opacity: 1;');
    expect(layer).toContain('color: #4c6272;');
    // Chữ phụ trên nền tắt xám nhạt và trên đầu bảng xám đều đạt AA.
    expect(contrast('4c6272', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4c6272', 'e8edee')).toBeGreaterThanOrEqual(4.5);
    // Ô nhập tắt ở lớp trước giữ chữ phụ trên nền xám nhạt.
    expect(css).toContain(
      ':where(main input:disabled, main select:disabled, main textarea:disabled)',
    );
  });
});

describe('vòng 44 S5 — điện thoại 390px và giảm chuyển động', () => {
  it('điều khiển không vượt khung, bảng rộng cuộn trong khung chứa', () => {
    expect(layer).toContain('max-width: calc(100%);');
    expect(layer).toContain('min-width: 0;');
    expect(layer).toContain('overflow-x: auto;');
    expect(layer).toContain('.his-table-wrap');
    expect(css).toContain('overflow-x: clip;');
  });

  it('giảm chuyển động tắt cả lớp tiện ích của component', () => {
    const reduced = layer.slice(layer.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('transition-duration: 0.01ms !important;');
    expect(reduced).toContain('animation-duration: 0.01ms !important;');
    expect(reduced).toContain('animation-iteration-count: 1 !important;');
    expect(reduced).toContain('scroll-behavior: auto !important;');
  });
});
