import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S6 web-base-web: globals.css + layout.tsx đồng bộ mẫu 3.
 * Token chuẩn --his-mau3-* (một xanh #003087, trắng/xám), xóa giá
 * trị ocean cũ, bí danh legacy teal/navy/accent và lớp nhuộm teal
 * sang ocean ở đầu tệp. Bí danh --his-ocean-* chỉ còn giữ vì
 * ngoài globals.css vẫn còn nơi dùng var(--his-ocean-*) trong src
 * (danh sách đếm trên nền c0f2e81b0 ghi ở đầu globals.css); mỗi
 * bí danh trỏ thẳng về token mẫu 3. themeColor của layout đổi
 * sang #003087.
 */
const root = process.cwd();
const globals = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
const layout = readFileSync(join(root, 'src/app/layout.tsx'), 'utf8');
const noComments = globals.replace(/\/\*[\s\S]*?\*\//g, '');

const OLD_OCEAN_VALUES = [
  '#073b5c',
  '#0a4d73',
  '#0a5c8c',
  '#1283c3',
  '#f4f9fc',
];

const MAU3_TOKENS: Record<string, string> = {
  '--his-mau3-blue': '#003087',
  '--his-mau3-bg': '#f0f4f5',
  '--his-mau3-surface': '#ffffff',
  '--his-mau3-header-grey': '#e8edee',
  '--his-mau3-border': '#d8dde0',
  '--his-mau3-text': '#212b32',
  '--his-mau3-muted': '#4c6272',
  '--his-mau3-control-border': '#768692',
};

// Bí danh ocean còn lại -> token mẫu 3 tương ứng.
const OCEAN_ALIASES: Record<string, string> = {
  '--his-ocean-deep': '--his-mau3-blue',
  '--his-ocean-header': '--his-mau3-blue',
  '--his-ocean-primary': '--his-mau3-blue',
  '--his-ocean-accent': '--his-mau3-blue',
  '--his-ocean-accent-soft': '--his-mau3-surface',
  '--his-ocean-bg': '--his-mau3-bg',
  '--his-ocean-tint': '--his-mau3-bg',
  '--his-ocean-tint-strong': '--his-mau3-header-grey',
  '--his-ocean-border': '--his-mau3-border',
  '--his-ocean-text': '--his-mau3-text',
  '--his-ocean-text-muted': '--his-mau3-muted',
};

function definitions(name: string): string[] {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...noComments.matchAll(new RegExp(`${escaped}:\\s*([^;]+);`, 'g'))].map(
    (m) => m[1].trim(),
  );
}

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

describe('vòng 37 S6 — globals/layout mẫu 3', () => {
  it('không còn giá trị ocean cũ trong globals.css và layout.tsx', () => {
    for (const old of OLD_OCEAN_VALUES) {
      expect(globals.toLowerCase(), old).not.toContain(old);
      expect(layout.toLowerCase(), old).not.toContain(old);
    }
  });

  it('token chuẩn mẫu 3 khai đúng một lần với đúng giá trị', () => {
    for (const [name, value] of Object.entries(MAU3_TOKENS)) {
      expect(definitions(name), name).toEqual([value]);
    }
  });

  it('bí danh ocean còn lại trỏ thẳng về token mẫu 3, khai một lần', () => {
    for (const [alias, target] of Object.entries(OCEAN_ALIASES)) {
      expect(definitions(alias), alias).toEqual([`var(${target})`]);
    }
    // Danh sách nơi dùng còn lại được ghi rõ ở đầu tệp.
    expect(globals).toContain('420 lần dùng var(--his-ocean-*)');
    expect(globals).toContain('22 tệp src');
  });

  it('mọi var(--his-ocean-*) dùng ngoài globals.css đều có bí danh', () => {
    const srcRoot = join(root, 'src');
    const used = new Set<string>();
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(path);
        } else if (/\.(css|ts|tsx)$/.test(entry.name)) {
          if (relative(srcRoot, path) === join('app', 'globals.css')) continue;
          const text = readFileSync(path, 'utf8');
          for (const m of text.matchAll(/var\((--his-ocean-[a-z0-9-]+)/g)) {
            used.add(m[1]);
          }
        }
      }
    };
    walk(srcRoot);
    for (const token of used) {
      expect(OCEAN_ALIASES, token).toHaveProperty(token);
    }
  });

  it('đã xóa bí danh legacy teal/navy/accent và lớp nhuộm teal đầu tệp', () => {
    expect(noComments).not.toMatch(/--his-(teal|navy|accent)[a-z0-9-]*\s*:/);
    const finalLayerAt = noComments.indexOf('.bg-teal-50');
    expect(finalLayerAt).toBeGreaterThan(0);
    const beforeFinalLayer = noComments.slice(0, finalLayerAt);
    for (const earlyDye of [
      '.bg-teal-50 {',
      '.text-teal-700 {',
      '.border-teal-200 {',
      '.focus\\:ring-teal-600:focus {',
    ]) {
      expect(beforeFinalLayer, earlyDye).not.toContain(earlyDye);
    }
    // Class teal còn sót qua AppButton vẫn được lớp mẫu 3 cuối tệp
    // nhuộm thẳng sang xanh phẳng, không vỡ nút chính.
    expect(noComments).toContain('.bg-teal-700,');
    expect(noComments).toContain('.hover\\:bg-teal-800:hover,');
  });

  it('nền trang phẳng mẫu 3, token chuyển màu cũ trả màu phẳng', () => {
    expect(noComments).toContain('background-color: var(--his-mau3-bg);');
    expect(definitions('--his-gradient-primary')).toContain(
      'var(--his-mau3-blue)',
    );
    expect(definitions('--his-gradient-page')).toContain('var(--his-mau3-bg)');
    expect(definitions('--his-surface-muted')).toContain('var(--his-mau3-bg)');
    expect(definitions('--his-border')).toContain('var(--his-mau3-border)');
    expect(definitions('--his-text')).toContain('var(--his-mau3-text)');
    expect(definitions('--his-focus')).toContain('var(--his-mau3-blue)');
  });

  it('layout themeColor đồng bộ mẫu 3 #003087', () => {
    expect(layout).toContain("themeColor: '#003087',");
    expect(layout).toContain('themeColor #003087 là xanh biển đậm mẫu 3');
  });

  it('ngoặc CSS cân bằng, chú thích đóng đủ, không dấu xung đột', () => {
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

  it('tương phản AA cho cặp chữ/nền mẫu 3', () => {
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'e8edee')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'ffffff')).toBeGreaterThanOrEqual(3);
  });
});
