import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 40 S3b web-base-web: hợp nhất token xám mẫu 3 trong
 * globals.css. Trước đây tệp có 7 khối :root rải rác: khối đầu
 * khai token mẫu 3, các khối giữa còn giá trị xám/xanh gần nhau
 * bị lớp cuối ghi đè (--his-control-border #5f8dab,
 * --his-table-row-hover #e3f0f8, --his-focus-on-dark #9ccfe8),
 * khối cuối (~dòng 2126) định nghĩa lại bằng hex trùng giá trị.
 * Nay chỉ còn một khối :root ở đầu tệp, mọi token khai đúng một
 * lần và trỏ về 8 token mẫu 3, giá trị phẳng không chuyển màu,
 * giữ nguyên tên cùng giá trị hiệu lực cuối cùng của cả 81 token
 * (zebra trắng, hover #f0f4f5, viền điều khiển #768692, vàng
 * tiêu điểm trên nền xanh đậm #ffdd00).
 */
const globals = readFileSync(
  join(process.cwd(), 'src/app/globals.css'),
  'utf8',
);
const noComments = globals.replace(/\/\*[\s\S]*?\*\//g, '');

const definitions = new Map<string, string[]>();
for (const m of noComments.matchAll(/(--his-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
  definitions.set(m[1], [...(definitions.get(m[1]) ?? []), m[2].trim()]);
}

// Toàn bộ 81 tên token có trước khi hợp nhất — không được mất tên
// nào nơi khác (selector trong tệp, component) đang dùng.
const EXPECTED_TOKENS = [
  '--his-border', '--his-border-strong', '--his-bottom-nav-height',
  '--his-btn-primary-bg', '--his-btn-primary-bg-hover',
  '--his-control-border', '--his-danger', '--his-danger-bg',
  '--his-dialog-danger-bg', '--his-dialog-danger-text',
  '--his-dialog-info-bg', '--his-dialog-info-text', '--his-empty-bg',
  '--his-focus', '--his-focus-on-dark', '--his-focus-ring',
  '--his-gradient-page', '--his-gradient-primary',
  '--his-gradient-primary-hover', '--his-gradient-sidebar',
  '--his-gradient-thead', '--his-info', '--his-info-bg',
  '--his-input-border', '--his-input-border-focus', '--his-link',
  '--his-link-hover', '--his-mau3-bg', '--his-mau3-blue',
  '--his-mau3-border', '--his-mau3-control-border',
  '--his-mau3-header-grey', '--his-mau3-muted', '--his-mau3-surface',
  '--his-mau3-text', '--his-ocean-accent', '--his-ocean-accent-soft',
  '--his-ocean-bg', '--his-ocean-border', '--his-ocean-deep',
  '--his-ocean-header', '--his-ocean-primary', '--his-ocean-text',
  '--his-ocean-text-muted', '--his-ocean-tint',
  '--his-ocean-tint-strong', '--his-radius-lg', '--his-radius-md',
  '--his-radius-pill', '--his-radius-sm', '--his-scrollbar-thumb',
  '--his-scrollbar-thumb-hover', '--his-scrollbar-track',
  '--his-shadow-lg', '--his-shadow-md', '--his-shadow-sm',
  '--his-shell-bottom-target', '--his-shell-focus-width',
  '--his-shell-target', '--his-sidebar-group', '--his-sidebar-muted',
  '--his-sidebar-text', '--his-space-1', '--his-space-2',
  '--his-space-3', '--his-space-4', '--his-space-5', '--his-space-6',
  '--his-success', '--his-success-bg', '--his-surface',
  '--his-surface-muted', '--his-surface-tint', '--his-table-header-bg',
  '--his-table-row-focus', '--his-table-row-hover',
  '--his-table-row-zebra', '--his-text', '--his-text-muted',
  '--his-warning', '--his-warning-bg',
];

// Token hợp nhất từ các khối giữa/cuối -> token mẫu 3 tương ứng,
// đúng giá trị hiệu lực cuối cùng trước khi hợp nhất.
const CONSOLIDATED: Record<string, string> = {
  '--his-control-border': 'var(--his-mau3-control-border)',
  '--his-table-header-bg': 'var(--his-mau3-header-grey)',
  '--his-table-row-zebra': 'var(--his-mau3-surface)',
  '--his-table-row-hover': 'var(--his-mau3-bg)',
  '--his-table-row-focus': 'var(--his-mau3-header-grey)',
  '--his-input-border': 'var(--his-mau3-control-border)',
  '--his-input-border-focus': 'var(--his-mau3-blue)',
  '--his-btn-primary-bg': 'var(--his-mau3-blue)',
  '--his-btn-primary-bg-hover': 'var(--his-mau3-blue)',
  '--his-empty-bg': 'var(--his-mau3-surface)',
  '--his-link': 'var(--his-mau3-blue)',
  '--his-link-hover': 'var(--his-mau3-blue)',
  '--his-dialog-info-text': 'var(--his-mau3-blue)',
  '--his-dialog-info-bg': 'var(--his-mau3-bg)',
  '--his-focus-on-dark': '#ffdd00',
  '--his-shell-target': '44px',
  '--his-shell-bottom-target': '56px',
  '--his-shell-focus-width': '3px',
  '--his-bottom-nav-height': '56px',
};

describe('vòng 40 S3b — hợp nhất token xám mẫu 3', () => {
  it('chỉ còn một khối :root và mỗi token khai đúng một lần', () => {
    expect(noComments.match(/^:root \{/gm)).toHaveLength(1);
    expect([...definitions.keys()].sort()).toEqual(
      [...EXPECTED_TOKENS].sort(),
    );
    for (const [name, values] of definitions) {
      expect(values, name).toHaveLength(1);
    }
    expect(noComments).toContain('color-scheme: light;');
  });

  it('8 token chuẩn mẫu 3 giữ đúng giá trị', () => {
    expect(Object.fromEntries(
      [...definitions].filter(([name]) => name.startsWith('--his-mau3-')),
    )).toEqual({
      '--his-mau3-blue': ['#003087'],
      '--his-mau3-bg': ['#f0f4f5'],
      '--his-mau3-surface': ['#ffffff'],
      '--his-mau3-header-grey': ['#e8edee'],
      '--his-mau3-border': ['#d8dde0'],
      '--his-mau3-text': ['#212b32'],
      '--his-mau3-muted': ['#4c6272'],
      '--his-mau3-control-border': ['#768692'],
    });
  });

  it('token từ khối giữa/cuối đã về khối đầu, trỏ về mẫu 3', () => {
    for (const [name, value] of Object.entries(CONSOLIDATED)) {
      expect(definitions.get(name), name).toEqual([value]);
    }
    // Giá trị xám/xanh gần nhau bị ghi đè trước đây không còn
    // trong khai báo token (và hai giá trị đầu biến mất khỏi tệp).
    const declared = [...definitions.values()].flat().join(' ');
    for (const stale of ['#5f8dab', '#e3f0f8', '#9ccfe8']) {
      expect(declared, stale).not.toContain(stale);
    }
    expect(globals.toLowerCase()).not.toContain('#5f8dab');
    expect(globals.toLowerCase()).not.toContain('#e3f0f8');
  });

  it('giá trị phẳng, không chuyển màu; ngoặc/chú thích cân bằng', () => {
    expect(noComments).not.toContain('linear-gradient');
    expect(noComments).not.toContain('radial-gradient');
    let depth = 0;
    let minDepth = 0;
    for (const ch of noComments) {
      if (ch === '{') depth += 1;
      if (ch === '}') depth -= 1;
      minDepth = Math.min(minDepth, depth);
    }
    expect(minDepth).toBeGreaterThanOrEqual(0);
    expect(depth).toBe(0);
    expect(globals.split('/*').length - 1).toBe(
      globals.split('*/').length - 1,
    );
    expect(globals).not.toContain('<<<<<<<');
    expect(globals).not.toContain('>>>>>>>');
  });
});
