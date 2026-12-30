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

describe('dot-3344 ocean tokens web-base-web', () => {
  it('token ocean đúng palette web-base-hosp', () => {
    expect(token('--his-ocean-deep')).toBe('#073b5c');
    expect(token('--his-ocean-header')).toBe('#0a4d73');
    expect(token('--his-ocean-primary')).toBe('#0a5c8c');
    expect(token('--his-ocean-accent')).toBe('#1283c3');
    expect(token('--his-ocean-bg')).toBe('#f4f9fc');
    expect(token('--his-surface')).toBe('#ffffff');
    expect(token('--his-border')).toBe('#d7e6ef');
    expect(token('--his-text')).toBe('#102a3c');
    expect(token('--his-text-muted')).toBe('#476274');
    expect(token('--his-focus')).toBe('#0a5c8c');
  });

  it('alias legacy teal/navy trỏ về ocean, không còn hex teal', () => {
    expect(token('--his-teal-700')).toBe('#0a5c8c');
    expect(token('--his-teal-800')).toBe('#0a4d73');
    expect(token('--his-teal-900')).toBe('#073b5c');
    expect(token('--his-navy-800')).toBe('#073b5c');
    for (const tealHex of ['#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6', '#f0fdfa', '#ccfbf1']) {
      expect(css.toLowerCase()).not.toContain(tealHex);
    }
  });

  it('cặp chữ/nền chính đạt WCAG AA >= 4.5:1', () => {
    const pairs: Array<[string, string]> = [
      ['#ffffff', token('--his-ocean-deep')],
      ['#ffffff', token('--his-ocean-header')],
      ['#ffffff', token('--his-ocean-primary')],
      [token('--his-text'), token('--his-ocean-bg')],
      [token('--his-text'), '#ffffff'],
      [token('--his-text-muted'), '#ffffff'],
      [token('--his-text-muted'), token('--his-ocean-bg')],
      [token('--his-ocean-primary'), '#ffffff'],
      [token('--his-sidebar-text'), token('--his-ocean-deep')],
      [token('--his-sidebar-muted'), token('--his-ocean-deep')],
      [token('--his-sidebar-group'), token('--his-ocean-deep')],
      [token('--his-sidebar-group'), token('--his-ocean-header')],
      [token('--his-success'), token('--his-success-bg')],
      [token('--his-warning'), token('--his-warning-bg')],
      [token('--his-danger'), token('--his-danger-bg')],
      [token('--his-info'), token('--his-info-bg')],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // Accent sáng chỉ trang trí/chữ lớn: trắng trên accent < AA chữ thường.
    expect(contrast('#ffffff', token('--his-ocean-accent'))).toBeLessThan(4.5);
  });

  it('utility legacy teal/slate được nhuộm ocean sau @tailwind utilities', () => {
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

  it('focus ocean, forced-colors và in ấn nền trắng', () => {
    expect(css).toContain('outline: 2px solid var(--his-focus)');
    expect(css).toContain('@media (forced-colors: active)');
    const printTail = mediaBlocks(css, '@media print');
    expect(printTail).toContain('background: #fff');
    expect(printTail).toContain('thead:not(.bg-amber-100) th');
  });
});
