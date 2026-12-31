import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 53 S1 web-base-web — bỏ xanh lá lớp cũ khỏi globals.css
 * về mẫu 3: một xanh biển duy nhất #003087, trắng/xám chủ đạo,
 * tương phản AA, không chuyển màu, không thẻ nhiều màu.
 *
 * Trước vòng này token --his-success, nền chấm trạng thái mặc
 * định và nền viên thuốc trạng thái tốt còn xanh lá/mint của
 * lớp cũ, lệch chuẩn mẫu 3 đã chốt (thanh trên xanh đậm, menu
 * ngang trắng, nội dung trải hết màn hình). Nay trạng thái tốt
 * trỏ về token mẫu 3 như --his-info: chữ xanh #003087 trên nền
 * xám #f0f4f5, chấm mặc định xanh mẫu 3 trên nền trắng, chấm
 * trên nền xanh đậm là trắng; mọi trạng thái luôn kèm chữ nên
 * không dựa vào màu đơn độc. Cảnh báo/nguy hiểm giữ màu ngữ
 * nghĩa kèm chữ như cũ, ngoài phạm vi slice này.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
const cssLower = css.toLowerCase();
const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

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

describe('vòng 53 S1 — trạng thái tốt mẫu 3, không xanh lá', () => {
  it('globals.css không còn mã/bóng xanh lá của lớp cũ', () => {
    for (const green of ['#047857', '#ecfdf5', '#6ee7b7']) {
      expect(cssLower, green).not.toContain(green);
    }
    expect(css).not.toContain('rgb(4 120 87');
    expect(css).not.toContain('rgb(110 231 183');
  });

  it('token trạng thái tốt trỏ về xanh/xám mẫu 3 như thông tin', () => {
    expect(noComments).toContain('--his-mau3-blue: #003087;');
    expect(noComments).toContain('--his-mau3-bg: #f0f4f5;');
    expect(noComments).toContain('--his-success: var(--his-mau3-blue);');
    expect(noComments).toContain('--his-success-bg: var(--his-mau3-bg);');
    expect(noComments).toContain('--his-info: var(--his-mau3-blue);');
    expect(noComments).toContain('--his-info-bg: var(--his-mau3-bg);');
    // Viên thuốc trạng thái tốt dùng đúng cặp token trên.
    expect(noComments).toMatch(
      /\.his-kpi-status--ok \{\n  background: var\(--his-success-bg\);\n  color: var\(--his-success\);\n\}/,
    );
  });

  it('chấm trạng thái: xanh mẫu 3 trên trắng, trắng trên xanh đậm', () => {
    expect(noComments).toMatch(
      /\.his-status-dot \{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    expect(noComments).toMatch(
      /\.his-sidebar \.his-status-dot,\n\.his-home-hero \.his-status-dot \{\n  background-color: #ffffff;/,
    );
    // Dải giới thiệu trắng thắng lớp trên nhờ khai sau: chấm xanh.
    const heroDot = noComments.indexOf(
      '.his-home-hero .his-status-dot {\n  background-color: var(--his-success);\n}',
    );
    expect(heroDot).toBeGreaterThan(
      noComments.indexOf('.his-sidebar .his-status-dot,'),
    );
    expect(noComments).toMatch(
      /\.his-topbar \.his-status-dot \{\n  background-color: #ffffff;\n\}/,
    );
    // Lớp chấm mặc định cuối tệp vẫn là xanh mẫu 3 phẳng.
    const lastDot = noComments.lastIndexOf('.his-status-dot {');
    expect(noComments.slice(lastDot)).toContain('background-color: #003087;');
  });

  it('tương phản AA cho chữ trạng thái và thành phần giao diện', () => {
    // Chữ nhỏ: xanh mẫu 3 trên trắng/xám và trắng trên xanh đậm.
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    // Chấm trạng thái là thành phần giao diện: ngưỡng 3:1.
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(3);
  });

  it('mọi mã màu thuộc palette mẫu 3/trắng/xám/trạng thái đã duyệt', () => {
    const allowed = new Set([
      '#003087', '#212b32', '#4c6272', '#768692', '#d8dde0',
      '#e8edee', '#f0f4f5', '#ffdd00',
      '#ffffff', '#fff', '#000', '#000000',
      '#9ccfe8', '#476274',
      // Cảnh báo/nguy hiểm ngữ nghĩa kèm chữ, ngoài phạm vi S1.
      '#92400e', '#fffbeb', '#fcd34d',
      '#b91c1c', '#fef2f2',
    ]);
    const found = new Set(cssLower.match(/#[0-9a-f]{3,8}\b/g) ?? []);
    for (const hex of found) {
      expect(allowed, `màu ngoài palette: ${hex}`).toContain(hex);
    }
    expect(css).not.toMatch(/(?:linear|radial|conic)-gradient\s*\(/i);
    const opens = (noComments.match(/\{/g) ?? []).length;
    const closes = (noComments.match(/\}/g) ?? []).length;
    expect(opens).toBe(closes);
    expect(opens).toBeGreaterThan(100);
  });
});
