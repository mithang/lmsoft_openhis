import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 49 S2 web-base-web — giao diện mẫu 3 trắng trong nghiêm
 * túc: thanh trên xanh đậm #003087, menu ngang, không thanh bên,
 * nội dung trải hết màn hình không gom giữa, không chuyển màu,
 * không thẻ nhiều màu. Phạm vi rà: Shell, globals.css, trang chủ.
 *
 * Lệch chuẩn đã sửa: chấm trạng thái phiên ở chân trang trắng
 * còn xanh lá của lớp cũ, trong khi chấm đang kết nối ở trang
 * chủ là xanh mẫu 3 và chấm trên thanh trên là trắng — cùng một
 * ý "đang hoạt động" mà ba màu. Nay chấm mặc định là một xanh
 * #003087, luôn kèm chữ nên không dựa vào màu đơn độc; chấm
 * trên thanh trên xanh đậm giữ trắng. Vòng 53 S1 bỏ hẳn mã xanh
 * lá khỏi globals.css (token, nền chấm và chú thích).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');
const css = read('src/app/globals.css');

const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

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

describe('vòng 49 S2 — khung mẫu 3 Shell/globals/trang chủ', () => {
  it('thanh trên xanh đậm phẳng, menu ngang trắng, không thanh bên', () => {
    const code = strip(shell);
    expect(code).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(code).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(code).toContain('Điều hướng chính Base Web');
    expect(code).not.toMatch(/<aside\b/);
    expect(code).not.toMatch(/his-sidebar/);
    expect(code).not.toMatch(/gradient/i);
  });

  it('nội dung trải hết màn hình, không gom giữa ở Shell và trang chủ', () => {
    for (const src of [shell, home]) {
      const code = strip(src);
      expect(code).not.toMatch(/\bmx-auto\b/);
      expect(code).not.toMatch(/\bmax-w-(?:sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
      expect(code).not.toMatch(/gradient/i);
    }
    expect(shell).toContain('his-main w-full min-w-0 flex-1');
    expect(home).toContain('w-full max-w-none');
    // Lớp mẫu 3 trong globals giữ nội dung không trần chiều rộng.
    expect(css).toMatch(/\.his-main \{\n  width: 100%;\n  max-width: none;/);
  });

  it('globals không còn hàm chuyển màu và ngoặc nhọn cân bằng', () => {
    expect(css).not.toMatch(/(?:linear|radial|conic)-gradient\s*\(/i);
    const opens = (css.match(/\{/g) ?? []).length;
    const closes = (css.match(/\}/g) ?? []).length;
    expect(opens).toBe(closes);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('--his-mau3-bg: #f0f4f5;');
    expect(css).toContain('--his-mau3-surface: #ffffff;');
  });

  it('chấm trạng thái phiên một xanh mẫu 3, chấm trên thanh trên giữ trắng', () => {
    // Vòng 53 S1: không còn mã xanh lá; quy tắc vòng 49 ở cuối
    // tệp vẫn là lớp chấm mặc định cuối cùng, sau lớp nền token.
    expect(css.toLowerCase()).not.toContain('#047857');
    const lastDot = css.lastIndexOf('.his-status-dot {');
    expect(lastDot).toBeGreaterThan(
      css.indexOf('background-color: var(--his-mau3-blue);'),
    );
    expect(css.slice(lastDot)).toContain('background-color: #003087;');
    // Selector nặng hơn giữ chấm trắng trên nền xanh đậm.
    expect(css).toMatch(
      /\.his-topbar \.his-status-dot \{\n  background-color: #ffffff;\n\}/,
    );
    // Chấm luôn kèm chữ, không dựa vào màu đơn độc.
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
  });

  it('trang chủ trắng/xám một xanh, thẻ phẳng không bóng mềm', () => {
    const code = strip(home);
    expect(code).toContain('bg-white');
    expect(code).not.toMatch(/\bshadow-(?:md|lg|xl|2xl)\b/);
    expect(code).not.toMatch(
      /\bbg-(?:red|yellow|amber|green|blue|sky|teal|emerald|rose|orange|pink|purple|violet|indigo|cyan|lime|fuchsia)-(?:50|100|200)\b/,
    );
    const hexes = new Set(
      [...code.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()),
    );
    // Chỉ xanh mẫu 3, thang xám đã khóa của cổng và đỏ lỗi thật.
    for (const hex of hexes) {
      expect(
        [
          '#003087',
          '#ffffff',
          '#f0f4f5',
          '#d0d7de',
          '#1f2a33',
          '#42525e',
          '#5a6b76',
          '#768692',
          '#b91c1c',
        ],
        hex,
      ).toContain(hex);
    }
  });
});
