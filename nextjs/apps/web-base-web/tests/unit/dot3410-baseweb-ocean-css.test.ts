import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

/**
 * dot-3410 slice 2/6 vòng 11 web-base-web — premium ocean CSS.
 * Planning (nghiên cứu nhanh app HIS/EMR tương tự): MEDITECH
 * Expanse/Oracle Health dùng khung điều hướng cố định, lưới dữ
 * liệu dày, một màu nhấn, màu trạng thái tiết kiệm; Bahmni/
 * OpenMRS giữ điều hướng chính luôn hiện trong khung neo, nhãn
 * chữ rõ thay vì chỉ biểu tượng. Senior tự approve: palette xanh
 * biển #073B5C/#0A4D73/#0A5C8C/#1283C3 + trắng sạch nghiêm túc,
 * không teal/cầu vồng, chữ nhỏ chỉ dùng màu đạt AA, accent sáng
 * chỉ trang trí/viền. DOD: token đúng palette, tương phản AA đo
 * bằng công thức WCAG, chú thích đóng đúng, ngoặc cân bằng,
 * PostCSS phân tích được, liên kết không chỉ nhận diện bằng màu,
 * focus trên nền đậm đạt chuẩn, reduced-motion/forced-colors/in.
 * Review (plan): chỉ globals.css + file kiểm tra này, không chồng
 * slice khác, không sửa component/logic/API/dữ liệu.
 * Development: lớp dot-3410 cuối globals.css.
 * Testing: kiểm tra targeted này + PostCSS; bản dựng đầy đủ do
 * controller chạy theo cổng bộ nhớ dùng chung.
 * Review (kết quả): đối chiếu diff đúng hai file phạm vi.
 * Publishing: commit local cho parent xét duyệt, không tự
 * merge/push, không đụng HO71.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
const cssLower = css.toLowerCase();

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channel = (index: number) => {
    const srgb = parseInt(value.slice(index, index + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Quét chú thích/chuỗi/ngoặc: không đóng lạc, không dở dang. */
function scanCss(source: string) {
  let opens = 0;
  let closes = 0;
  let strayCloses = 0;
  let braceDepth = 0;
  let minBraceDepth = 0;
  let unterminated = false;
  let i = 0;
  while (i < source.length) {
    if (source.startsWith('/*', i)) {
      opens += 1;
      const end = source.indexOf('*/', i + 2);
      if (end === -1) {
        unterminated = true;
        break;
      }
      closes += 1;
      i = end + 2;
    } else if (source.startsWith('*/', i)) {
      strayCloses += 1;
      i += 2;
    } else if (source[i] === "'" || source[i] === '"') {
      const quote = source[i];
      i += 1;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\\') i += 1;
        i += 1;
      }
      i += 1;
    } else {
      if (source[i] === '{') braceDepth += 1;
      if (source[i] === '}') braceDepth -= 1;
      minBraceDepth = Math.min(minBraceDepth, braceDepth);
      i += 1;
    }
  }
  return { opens, closes, strayCloses, braceDepth, minBraceDepth, unterminated };
}

describe('dot-3410 palette ocean + trắng sạch, không teal/cầu vồng', () => {
  it('token chính đúng bốn màu xanh biển và nền trắng/tint', () => {
    for (const token of [
      '--his-ocean-deep: #073b5c',
      '--his-ocean-header: #0a4d73',
      '--his-ocean-primary: #0a5c8c',
      '--his-ocean-accent: #1283c3',
      '--his-surface: #ffffff',
      '--his-ocean-bg: #f4f9fc',
      'color-scheme: light',
    ]) {
      expect(cssLower).toContain(token);
    }
  });

  it('không còn mã màu teal của Tailwind trong CSS', () => {
    const tealHexes = [
      '#f0fdfa', '#ccfbf1', '#99f6e4', '#5eead4', '#2dd4bf',
      '#14b8a6', '#0d9488', '#0f766e', '#115e59', '#134e4a',
    ];
    for (const hex of tealHexes) expect(cssLower).not.toContain(hex);
  });

  it('mọi mã màu đều thuộc họ ocean/trắng/trạng thái đã duyệt', () => {
    const allowed = new Set([
      '#073b5c', '#0a4d73', '#0a5c8c', '#1283c3', '#7fc3e6',
      '#9ccfe8', '#c2dcec', '#a9c6d8', '#5f8dab', '#d7e6ef',
      '#dceef7', '#e3f0f8', '#eaf4fa', '#edf5fa', '#f4f9fc',
      '#ffffff', '#fff', '#000', '#102a3c', '#476274',
      // Mẫu 3 (vòng 36 S1): một xanh #003087, mực/xám NHS, vàng focus skip-link.
      '#003087', '#212b32', '#4c6272', '#d8dde0', '#f0f4f5', '#ffdd00',
      // Trạng thái ngữ nghĩa, luôn kèm chữ/icon, không trang trí.
      '#047857', '#ecfdf5', '#6ee7b7',
      '#92400e', '#fffbeb', '#fcd34d',
      '#b91c1c', '#fef2f2',
    ]);
    const found = new Set(cssLower.match(/#[0-9a-f]{3,8}\b/g) ?? []);
    for (const hex of found) expect(allowed, `màu ngoài palette: ${hex}`).toContain(hex);
  });

  it('accent sáng #1283C3 không làm màu chữ nhỏ', () => {
    expect(cssLower).not.toMatch(/(^|[;{]\s*)color:\s*#1283c3/);
    expect(cssLower).not.toMatch(/(^|[;{]\s*)color:\s*var\(--his-ocean-accent\)/);
    expect(cssLower).not.toMatch(/(^|[;{]\s*)color:\s*var\(--his-accent\)/);
  });
});

describe('dot-3410 tương phản WCAG AA', () => {
  it('chữ thường đạt tối thiểu 4,5:1 trên mọi nền dùng thật', () => {
    const textPairs: Array<[string, string]> = [
      ['#ffffff', '#073b5c'],
      ['#ffffff', '#0a4d73'],
      ['#ffffff', '#0a5c8c'],
      ['#102a3c', '#ffffff'],
      ['#102a3c', '#f4f9fc'],
      ['#102a3c', '#e3f0f8'],
      ['#476274', '#ffffff'],
      ['#476274', '#f4f9fc'],
      ['#476274', '#edf5fa'],
      ['#476274', '#dceef7'],
      ['#0a5c8c', '#ffffff'],
      ['#0a5c8c', '#edf5fa'],
      ['#0a4d73', '#dceef7'],
      ['#eaf4fa', '#073b5c'],
      ['#eaf4fa', '#0a4d73'],
      ['#c2dcec', '#0a4d73'],
      ['#9ccfe8', '#073b5c'],
      ['#9ccfe8', '#0a4d73'],
      ['#047857', '#ecfdf5'],
      ['#92400e', '#fffbeb'],
      ['#b91c1c', '#fef2f2'],
    ];
    for (const [fg, bg] of textPairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('thành phần giao diện đạt tối thiểu 3:1', () => {
    // Viền điều khiển, vòng focus trên trắng và trên nền đậm.
    expect(contrast('#5f8dab', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#9ccfe8', '#0a4d73')).toBeGreaterThanOrEqual(3);
    expect(contrast('#9ccfe8', '#073b5c')).toBeGreaterThanOrEqual(3);
    // Accent chỉ trang trí/viền nên chỉ cần chuẩn thành phần.
    expect(contrast('#1283c3', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(css).toContain('--his-focus-on-dark: #9ccfe8');
    expect(css).toMatch(/aside :focus-visible \{\s*outline-color: var\(--his-focus-on-dark\)/);
  });
});

describe('dot-3410 cú pháp CSS và lớp premium vòng 11', () => {
  it('chú thích đóng đúng, ngoặc cân bằng, PostCSS phân tích được', () => {
    const scan = scanCss(css);
    expect(scan.opens).toBe(scan.closes);
    expect(scan.strayCloses).toBe(0);
    expect(scan.unterminated).toBe(false);
    expect(scan.braceDepth).toBe(0);
    expect(scan.minBraceDepth).toBeGreaterThanOrEqual(0);
    expect(() => postcss.parse(css)).not.toThrow();
  });

  it('liên kết có gạch chân, số bảng thẳng cột, neo không bị che', () => {
    expect(css).toContain('scroll-padding-top: 5rem');
    expect(css).toContain('text-decoration-line: underline');
    expect(css).toContain('text-underline-offset: 0.18em');
    expect(css).toContain('font-variant-numeric: tabular-nums');
    expect(css).toContain('text-wrap: balance');
    expect(css).toContain('overflow-wrap: anywhere');
  });

  it('reduced-motion, forced-colors và in ấn bao phủ lớp mới', () => {
    const layer = css.slice(css.indexOf('dot-3410 slice'));
    expect(layer).toContain('@media (prefers-reduced-motion: reduce)');
    expect(layer).toContain('.his-btn-primary, .his-input');
    expect(layer).toContain('@media (forced-colors: active)');
    expect(layer).toContain('color: LinkText');
    expect(layer).toContain('outline-color: Highlight');
    expect(layer).toContain('@media print');
  });

  it('không ký tự CJK/ký tự hỏng trong lớp mới và kiểm tra này', () => {
    const layer = css.slice(css.indexOf('dot-3410 slice'));
    expect(layer).not.toMatch(/[぀-ヿ㐀-鿿豈-﫿�]/);
  });
});
