import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3344 (slice 2/6 web-base-web): palette ocean xanh biển + trắng,
 * cùng token web-base-hosp (dot-3335). Test targeted CSS/token:
 * token đúng giá trị, tương phản AA, utility legacy teal/slate được
 * nhuộm lại, không còn hex teal, in ấn trả nền trắng.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
// dot-3417: globals.css nay có nhiều khối @media print/forced-colors
// xếp chồng theo vòng; trích mọi khối cân bằng ngoặc thay vì slice từ
// khối cuối (khối cuối là lớp dot-3410, không chứa rule của vòng này).
function mediaBlocks(source: string, query: string): string {
  const blocks: string[] = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf(query, from);
    if (start < 0) break;
    const open = source.indexOf('{', start);
    let depth = 0;
    let end = open;
    for (; end < source.length; end += 1) {
      if (source[end] === '{') depth += 1;
      else if (source[end] === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    blocks.push(source.slice(start, end + 1));
    from = end + 1;
  }
  return blocks.join('\n');
}


const token = (name: string): string => {
  const m = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`thiếu token ${name}`);
  return m[1].trim().toLowerCase();
};

const luminance = (hex: string): number => {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
};

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Vòng 38 S4: token chuẩn là mẫu 3; bí danh ocean/surface/text/focus
// chỉ trỏ về token mẫu 3. resolve() đi theo var(--…) tới hex cuối để
// tính tương phản trên giá trị thật.
const resolve = (name: string): string => {
  let value = token(name);
  for (let hop = 0; hop < 5; hop += 1) {
    const m = value.match(/^var\((--[a-z0-9-]+)\)$/);
    if (!m) return value;
    value = token(m[1]);
  }
  throw new Error(`token ${name} vòng lặp var()`);
};

describe('dot-3344 token mẫu 3 web-base-web (cập nhật vòng 38 S4)', () => {
  it('token mẫu 3 đúng một xanh #003087, trắng/xám; bí danh ocean trỏ về mẫu 3', () => {
    expect(token('--his-mau3-blue')).toBe('#003087');
    expect(token('--his-mau3-bg')).toBe('#f0f4f5');
    expect(token('--his-mau3-surface')).toBe('#ffffff');
    expect(token('--his-mau3-header-grey')).toBe('#e8edee');
    expect(token('--his-mau3-border')).toBe('#d8dde0');
    expect(token('--his-mau3-text')).toBe('#212b32');
    expect(token('--his-mau3-muted')).toBe('#4c6272');
    expect(token('--his-mau3-control-border')).toBe('#768692');
    expect(token('--his-ocean-deep')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-header')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-primary')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-accent')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-bg')).toBe('var(--his-mau3-bg)');
    expect(token('--his-surface')).toBe('var(--his-mau3-surface)');
    expect(token('--his-border')).toBe('var(--his-mau3-border)');
    expect(token('--his-text')).toBe('var(--his-mau3-text)');
    expect(token('--his-text-muted')).toBe('var(--his-mau3-muted)');
    expect(token('--his-focus')).toBe('var(--his-mau3-blue)');
    for (const oldOcean of ['#073b5c', '#0a4d73', '#0a5c8c', '#1283c3', '#f4f9fc']) {
      expect(css.toLowerCase(), oldOcean).not.toContain(oldOcean);
    }
  });

  it('không còn alias legacy teal/navy hay hex teal', () => {
    expect(css).not.toContain('--his-teal-');
    expect(css).not.toContain('--his-navy-');
    for (const tealHex of ['#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6', '#f0fdfa', '#ccfbf1']) {
      expect(css.toLowerCase()).not.toContain(tealHex);
    }
  });

  it('cặp chữ/nền chính đạt WCAG AA >= 4.5:1', () => {
    const pairs: Array<[string, string]> = [
      ['#ffffff', resolve('--his-ocean-deep')],
      ['#ffffff', resolve('--his-ocean-header')],
      ['#ffffff', resolve('--his-ocean-primary')],
      [resolve('--his-text'), resolve('--his-ocean-bg')],
      [resolve('--his-text'), '#ffffff'],
      [resolve('--his-text-muted'), '#ffffff'],
      [resolve('--his-text-muted'), resolve('--his-ocean-bg')],
      [resolve('--his-ocean-primary'), '#ffffff'],
      [resolve('--his-sidebar-text'), resolve('--his-ocean-deep')],
      [resolve('--his-sidebar-muted'), resolve('--his-ocean-deep')],
      [resolve('--his-sidebar-group'), resolve('--his-ocean-deep')],
      [resolve('--his-sidebar-group'), resolve('--his-ocean-header')],
      [resolve('--his-success'), resolve('--his-success-bg')],
      [resolve('--his-warning'), resolve('--his-warning-bg')],
      [resolve('--his-danger'), resolve('--his-danger-bg')],
      [resolve('--his-info'), resolve('--his-info-bg')],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // Viền điều khiển #768692 trên trắng chỉ 3,75:1 nên chỉ làm
    // viền, không làm chữ nhỏ.
    expect(contrast(resolve('--his-mau3-control-border'), '#ffffff')).toBeLessThan(4.5);
    expect(contrast(resolve('--his-mau3-control-border'), '#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('utility legacy teal/slate được nhuộm mẫu 3 sau @tailwind utilities', () => {
    const utilitiesAt = css.indexOf('@tailwind utilities');
    for (const sel of [
      '.bg-teal-700',
      '.hover\\:bg-teal-800:hover',
      '.text-teal-800',
      '.focus\\:ring-teal-600:focus',
      '.bg-slate-50',
      '.border-slate-200',
      'aside.bg-white',
      'aside nav a.hover\\:bg-slate-100:hover',
      'thead:not(.bg-amber-100) th',
    ]) {
      expect(css.indexOf(sel), sel).toBeGreaterThan(utilitiesAt);
    }
    expect(css).toContain('background: var(--his-gradient-sidebar)');
    expect(css).toContain('background: var(--his-gradient-primary)');
    expect(css).toContain('background: var(--his-gradient-thead)');
  });

  it('utility design-system his-* cùng tên web-base-hosp', () => {
    for (const cls of [
      '.his-btn',
      '.his-btn-primary',
      '.his-input',
      '.his-badge',
      '.his-card',
      '.his-table-wrap',
      '.his-page-title',
      '.his-toolbar',
      '.his-alert',
    ]) {
      expect(css, cls).toContain(`:where(${cls}`);
    }
  });

  it('focus mẫu 3, forced-colors và in ấn nền trắng', () => {
    expect(css).toContain('outline: 2px solid var(--his-focus)');
    expect(css).toContain('@media (forced-colors: active)');
    const printTail = mediaBlocks(css, '@media print');
    expect(printTail).toContain('background: #fff');
    expect(printTail).toContain('thead:not(.bg-amber-100) th');
  });
});
