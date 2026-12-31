import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 45 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm #003087, menu ngang dính trên, không thanh bên,
 * nội dung trải hết màn hình, trắng trong nghiêm túc, một màu
 * xanh, không chuyển màu; đệm cuộn dưới tránh thanh điều hướng
 * nhanh cố định, chiều cao theo vùng nhìn thấy thật dvh, vòng
 * tiêu điểm trong khung bảng cuộn không bị cắt mép, chữ ô nhập
 * điện thoại tối thiểu 16px chống tự phóng to.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
// Vòng 54 S1: lát cắt lớp phải chặn ở mốc vòng sau, nếu không
// màu xám của lớp vòng 49/52 bị tính nhầm vào lớp vòng 45.
const layer = css.slice(
  css.indexOf('Vòng 45 S5 web-base-web'),
  css.indexOf('Vòng 46 S5 web-base-web'),
);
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

describe('vòng 45 S5 — cấu trúc tệp CSS mẫu 3', () => {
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
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    expect(css).toContain('overflow-x: clip;');
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    // Lớp vòng 45 không tự mang màu lạc tông nào ngoài xanh mẫu 3.
    const layerColors = new Set(
      [...layer.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()),
    );
    expect([...layerColors]).toEqual(['#003087']);
  });
});

describe('vòng 45 S5 — khung dính và cố định không che nội dung', () => {
  it('đệm cuộn dưới tránh thanh điều hướng nhanh cố định dưới 1024px', () => {
    expect(css).toContain('scroll-padding-top: 5rem;');
    expect(layer).toContain('@media (width < 1024px)');
    expect(layer).toContain('scroll-padding-bottom: calc(');
    expect(layer).toContain('var(--his-bottom-nav-height)');
    expect(layer).toContain('env(safe-area-inset-bottom)');
    expect(css).toContain('--his-bottom-nav-height: 56px;');
  });

  it('chiều cao khung và danh mục theo vùng nhìn thấy thật dvh, có dự phòng vh', () => {
    expect(layer).toContain('.his-shell,\n.his-login-shell {');
    expect(layer).toContain('min-height: 100vh;\n  min-height: 100dvh;');
    expect(layer).toContain('.his-menubar .his-menu-details > ul,');
    expect(layer).toContain('.his-menubar .his-nav-details > nav {');
    expect(layer).toContain('max-height: 70vh;\n  max-height: 70dvh;');
    expect(layer).toContain('max-height: min(70dvh, 640px);');
    expect(layer).toContain('max-height: min(62dvh, 520px);');
  });
});

describe('vòng 45 S5 — tiêu điểm và ô nhập điện thoại', () => {
  it('vòng tiêu điểm trong khung bảng cuộn vẽ vào trong, không bị cắt mép', () => {
    expect(layer).toContain('.his-crud-table :where(button, a):focus-visible,');
    expect(layer).toContain('.his-crud-scroll:focus-visible,');
    expect(layer).toContain('main .overflow-x-auto:focus-visible {');
    expect(layer).toContain('outline: 3px solid #003087;\n  outline-offset: -3px;');
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
    // Tiêu điểm trên thanh xanh đậm vẫn vàng như lớp mẫu 3 trước.
    expect(css).toContain('outline: 3px solid #ffdd00;');
  });

  it('chữ ô nhập điện thoại tối thiểu 16px, trừ ô tích và ô đặc biệt', () => {
    expect(layer).toContain('@media (width < 640px)');
    expect(layer).toContain('font-size: 16px;');
    expect(layer).toContain("input:not([type='checkbox'])");
    expect(layer).toContain(":not([type='radio'])");
    expect(layer).toContain(":not([type='hidden'])");
    expect(layer).toContain(":not([type='file'])");
    expect(layer).toContain('main select[class],');
    expect(layer).toContain('main textarea[class],');
    // Chiều cao điều khiển tối thiểu 44px của vòng 44 vẫn còn.
    expect(css).toContain('min-height: 44px;');
  });
});
