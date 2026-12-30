import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { viewport } from '../../src/app/layout';

/**
 * dot-3422 slice 6 vòng 12 web-base-web — khung giao diện xanh
 * biển và khả năng tiếp cận. Quy trình sáu bước ghi ở
 * docs/round12-s6-workflow.md. Kiểm tra này khóa: vùng bấm của
 * khung tối thiểu 44px và điều hướng nhanh 56px, vòng tiêu điểm
 * rõ trên nền sáng và nền đậm, bảo vệ tràn ngang điện thoại,
 * vùng an toàn thật qua viewportFit cover, tương phản AA của
 * chữ khung, CSS ngoặc cân bằng và chú thích đóng đúng.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const layer = css.slice(css.indexOf('dot-3422 slice'));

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

describe('dot-3422 vùng bấm và điều hướng khung', () => {
  it('liên kết bỏ qua điều hướng và đường dẫn phân cấp đạt 44px', () => {
    expect(shell).toContain('focus:min-h-[44px]');
    expect(shell).toContain('inline-flex min-h-[44px] items-center font-medium text-[#003087]');
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(shell).toContain('title={current.label}');
  });

  it('thương hiệu bấm về trang chủ kèm nhãn đọc màn hình', () => {
    expect(shell).toContain('aria-label="Viet HIS — Base Web, về trang chủ"');
    expect(shell).toContain('focus-visible:ring-inset focus-visible:ring-white');
  });

  it('điều hướng nhanh 56px, nhãn 12px, mục hiện tại rõ', () => {
    expect(shell).toContain('min-h-[56px]');
    expect(shell).toContain('text-center text-xs leading-tight');
    expect(shell).toContain('aria-label="Điều hướng nhanh"');
    expect(layer).toContain("--his-shell-bottom-target: 56px");
    expect(layer).toContain(".his-bottom-nav a[aria-current='page']");
  });

  it('lớp CSS bảo vệ chiều cao tối thiểu của mọi vùng bấm khung', () => {
    expect(layer).toContain('--his-shell-target: 44px');
    expect(layer).toContain('.his-sidebar nav a');
    expect(layer).toContain('.his-nav-details > summary');
    expect(layer).toContain('.his-topbar nav a');
    expect(layer).toContain('min-height: var(--his-shell-target)');
    expect(layer).toContain('min-height: var(--his-shell-bottom-target)');
  });
});

describe('dot-3422 tràn ngang, vùng an toàn và tiêu điểm', () => {
  it('không tràn ngang cấp khung mà vẫn giữ thanh dính', () => {
    expect(layer).toContain('overflow-x: clip');
    expect(layer).toContain('max-width: 100%');
    expect(layer).toContain('@media (max-width: 480px)');
    expect(shell).toContain('overflow-x-clip');
    expect(shell).toContain('grid grid-cols-5');
  });

  it('viewportFit cover để vùng an toàn có tác dụng thật', () => {
    expect(viewport.viewportFit).toBe('cover');
    expect(viewport.maximumScale).toBeUndefined();
    expect(viewport.userScalable).toBeUndefined();
    expect(layer).toContain('env(safe-area-inset-right)');
    expect(layer).toContain('env(safe-area-inset-left)');
    expect(css).toContain('env(safe-area-inset-bottom)');
  });

  it('vòng tiêu điểm 3px rõ trên nền sáng và nền xanh biển đậm', () => {
    expect(layer).toContain('--his-shell-focus-width: 3px');
    expect(layer).toContain('outline: var(--his-shell-focus-width) solid var(--his-focus-on-dark)');
    expect(layer).toContain('outline: var(--his-shell-focus-width) solid var(--his-ocean-primary)');
    expect(layer).toContain('outline-offset: -3px');
    expect(contrast('#9ccfe8', '#073b5c')).toBeGreaterThanOrEqual(3);
    expect(contrast('#9ccfe8', '#0a4d73')).toBeGreaterThanOrEqual(3);
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('giảm chuyển động, tương phản cưỡng bức và in ấn bao phủ', () => {
    expect(layer).toContain('@media (prefers-reduced-motion: reduce)');
    expect(layer).toContain('@media (forced-colors: active)');
    expect(layer).toContain('outline-color: Highlight');
    expect(layer).toContain('@media print');
  });
});

describe('dot-3422 tương phản AA và cú pháp CSS', () => {
  it('chữ khung đạt AA trên nền dùng thật', () => {
    const pairs: Array<[string, string]> = [
      ['#ffffff', '#073b5c'],
      ['#ffffff', '#0a4d73'],
      ['#ffffff', '#0a5c8c'],
      ['#eaf4fa', '#073b5c'],
      ['#c2dcec', '#0a4d73'],
      ['#9ccfe8', '#073b5c'],
      ['#073b5c', '#ffffff'],
      ['#073b5c', '#f4f9fc'],
      ['#0a5c8c', '#ffffff'],
      ['#0a5c8c', '#edf5fa'],
      ['#476274', '#ffffff'],
      ['#476274', '#f4f9fc'],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('chú thích đóng đúng, ngoặc cân bằng, PostCSS phân tích được', () => {
    const scan = scanCss(css);
    expect(scan.opens).toBe(scan.closes);
    expect(scan.strayCloses).toBe(0);
    expect(scan.unterminated).toBe(false);
    expect(scan.braceDepth).toBe(0);
    expect(scan.minBraceDepth).toBeGreaterThanOrEqual(0);
    expect(() => postcss.parse(css)).not.toThrow();
    expect(css).not.toMatch(/^(<{7}|={7}|>{7})/m);
  });

  it('lớp CSS từ dot-3422 tới mẫu 3 không ký tự lạ, chỉ màu đã duyệt', () => {
    expect(layer).not.toMatch(/[぀-ヿ㐀-鿿豈-﫿�]/);
    // Màu lớp cũ còn trong globals (báo defect) + mẫu 3/trắng/xám.
    const allowed = new Set([
      '#073b5c', '#0a4d73', '#0a5c8c', '#1283c3',
      '#ffffff', '#f4f9fc', '#fff', '#000', '#003087', '#212b32',
      '#4c6272', '#b91c1c', '#d8dde0', '#f0f4f5', '#fef2f2', '#ffdd00',
    ]);
    const found = new Set(layer.toLowerCase().match(/#[0-9a-f]{3,8}\b/g) ?? []);
    for (const hex of found) expect(allowed, `màu ngoài palette: ${hex}`).toContain(hex);
  });
});
