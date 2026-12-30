import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 36 S3 web-base-web: rà CSS mẫu 3 trong globals.css — bỏ
 * chuyển màu và nền xanh nhạt tràn lan của các lớp ocean cũ, một
 * xanh biển đậm duy nhất #003087, trắng/xám chủ đạo, vùng chứa
 * trải hết màn hình, bảng trắng đầu xám nhạt viền mỏng, bo góc
 * nhỏ, bóng bỏ hoặc rất nhẹ. Chỉ khóa lớp cuối tệp (lớp thắng
 * khi hiển thị) và tính toàn vẹn ngoặc/chú thích của cả tệp.
 */
const globals = readFileSync(
  join(process.cwd(), 'src/app/globals.css'),
  'utf8',
);
const marker = globals.indexOf('Vòng 36 S3 web-base-web');
const blockRaw = globals.slice(marker);
// Bỏ chú thích trước khi kiểm tra khai báo thật.
const block = blockRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const noComments = globals.replace(/\/\*[\s\S]*?\*\//g, '');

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

describe('vòng 36 S3 — CSS mẫu 3', () => {
  it('tệp toàn vẹn: ngoặc cân, chú thích đóng đủ, không dấu xung đột', () => {
    expect(marker).toBeGreaterThan(0);
    const opens = noComments.split('{').length - 1;
    const closes = noComments.split('}').length - 1;
    expect(opens).toBe(closes);
    let depth = 0;
    for (const ch of noComments) {
      if (ch === '{') depth += 1;
      if (ch === '}') depth -= 1;
      expect(depth).toBeGreaterThanOrEqual(0);
    }
    expect(depth).toBe(0);
    expect(globals.split('/*').length - 1).toBe(
      globals.split('*/').length - 1,
    );
    expect(globals).not.toContain('<<<<<<<');
    expect(globals).not.toContain('>>>>>>>');
  });

  it('không chuyển màu trong lớp mẫu 3, token cũ trả màu phẳng', () => {
    expect(block).not.toContain('linear-gradient');
    expect(block).not.toContain('radial-gradient');
    for (const token of [
      '--his-gradient-primary: #003087;',
      '--his-gradient-primary-hover: #003087;',
      '--his-gradient-sidebar: #003087;',
      '--his-gradient-thead: #e8edee;',
      '--his-gradient-page: #f0f4f5;',
      '--his-empty-bg: #ffffff;',
    ]) {
      expect(block).toContain(token);
    }
    // Nền trang/thẻ/dải giới thiệu đều phẳng, không ảnh nền.
    expect(block).toContain('background-image: none;');
    expect(block).toContain('.his-home-hero {');
    expect(block).toContain('.his-login-hero {');
    expect(block).toContain('.his-system-page {');
  });

  it('một xanh biển đậm duy nhất, trắng/xám chủ đạo, không xanh nhạt cũ', () => {
    const hexes = new Set(
      [...block.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) =>
        m[0].toLowerCase(),
      ),
    );
    expect([...hexes].sort()).toEqual(
      [
        '#000000',
        '#003087',
        '#212b32',
        '#4c6272',
        '#768692',
        '#d8dde0',
        '#e8edee',
        '#f0f4f5',
        '#ffdd00',
        '#ffffff',
      ].sort(),
    );
    for (const oldBlue of [
      '#073b5c',
      '#0a4d73',
      '#0a5c8c',
      '#1283c3',
      '#7fc3e6',
      '#f4f9fc',
      '#edf5fa',
      '#dceef7',
      '#d7e6ef',
      '#e3f0f8',
    ]) {
      expect(block.toLowerCase()).not.toContain(oldBlue);
    }
    // Token chuẩn mẫu 3 khai một lần ở đầu tệp; bí danh ocean còn lại
    // chỉ trỏ về token đó, không tự mang hex ocean cũ. Bí danh
    // teal/navy đã bị xóa hẳn.
    expect(noComments).toContain('--his-mau3-blue: #003087;');
    for (const alias of [
      '--his-ocean-deep: var(--his-mau3-blue);',
      '--his-ocean-header: var(--his-mau3-blue);',
      '--his-ocean-primary: var(--his-mau3-blue);',
      '--his-ocean-accent: var(--his-mau3-blue);',
    ]) {
      expect(noComments).toContain(alias);
    }
    expect(noComments).not.toContain('--his-teal-');
    expect(noComments).not.toContain('--his-navy-');
    for (const alias of ['--his-info: #003087;', '--his-focus: #003087;']) {
      expect(block).toContain(alias);
    }
  });

  it('vùng chứa trải hết màn hình, không gom giữa', () => {
    expect(block).toContain('.his-shell,');
    expect(block).toContain('.his-main,');
    expect(block).toContain('width: 100%;');
    expect(block).toContain('max-width: none;');
    expect(block).toContain('margin-inline: 0;');
    expect(block).not.toMatch(/max-width:\s*\d/);
    expect(block).not.toContain('margin-inline: auto');
  });

  it('bảng trắng, đầu bảng xám nhạt chữ tối, viền mỏng', () => {
    expect(block).toContain('main table,');
    expect(block).toContain('thead:not(.bg-amber-100) th,');
    expect(block).toContain('.his-crud-table thead th {');
    expect(block).toContain('background-color: #e8edee;');
    expect(block).toContain('color: #212b32;');
    expect(block).toContain('border-bottom: 1px solid #d8dde0;');
    // Liên kết/nút trong đầu bảng không còn chữ trắng trên xám nhạt.
    expect(block).toContain(
      "thead:not(.bg-amber-100) th :where(a, button):not([class*='bg-'])",
    );
    expect(block).toContain('main tbody tr:hover {');
    expect(block).toContain('background-color: #f0f4f5;');
  });

  it('bo góc nhỏ, bóng bỏ hoặc rất nhẹ, thẻ trắng viền xám', () => {
    expect(block).toContain('--his-radius-sm: 2px;');
    expect(block).toContain('--his-radius-md: 4px;');
    expect(block).toContain('--his-radius-lg: 4px;');
    expect(block).toContain('--his-shadow-sm: none;');
    expect(block).toContain(
      '--his-shadow-md: 0 1px 2px rgb(33 43 50 / 0.08);',
    );
    expect(block).toContain(
      '--his-shadow-lg: 0 1px 2px rgb(33 43 50 / 0.08);',
    );
    expect(block).not.toMatch(/border-radius:\s*(?:[5-9]|\d{2,})px/);
    expect(block).toContain('main .bg-white.rounded-2xl,');
    expect(block).toContain('border-color: #d8dde0;');
    expect(block).toContain('box-shadow: none;');
    expect(block).toContain('transform: none;');
  });

  it('tương phản AA cho chữ và viền điều khiển', () => {
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'e8edee')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('giữ tiêu điểm, tương phản cưỡng bức và in ấn', () => {
    expect(block).toContain('outline: 3px solid #003087;');
    expect(block).toContain('outline: 3px solid #ffdd00;');
    expect(block).toContain('@media (forced-colors: active) {');
    expect(block).toContain('background: Canvas;');
    expect(block).toContain('@media print {');
    expect(block).toContain('border-bottom: 1px solid #000000;');
  });
});
