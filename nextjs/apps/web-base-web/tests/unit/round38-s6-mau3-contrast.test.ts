import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 38 S6 web-base-web: khóa tương phản mẫu 3 và khung phẳng
 * full màn hình. Một xanh biển đậm duy nhất #003087: chữ #003087
 * trên nền trắng và chữ trắng trên nền #003087 đều đạt AA chữ
 * thường (WCAG 1.4.3, ngưỡng 4,5:1; đo thực tế khoảng 11,85:1,
 * đạt cả AAA). Shell không có gradient; lớp mẫu 3 cuối
 * globals.css (lớp thắng khi hiển thị, từ vòng 35) không khai
 * hàm gradient nào. Nội dung full màn hình: main/footer trải
 * w-full, không max-w gom giữa, không mx-auto trong Shell.
 *
 * Vòng 41 S1 cập nhật theo vòng 39 (xóa gradient legacy) và
 * vòng 40 S3b (gộp 7 khối :root thành một khối duy nhất ở đầu
 * tệp): các token --his-gradient-* cũ nay khai một lần trong
 * :root duy nhất và trỏ về token mẫu 3, giá trị phẳng hiệu lực
 * không đổi; lớp mẫu 3 cuối tệp không khai lại token. Guard khóa
 * token tại :root kèm hex của token mẫu 3 đích, thay cho bản
 * sao hex ở cuối tệp trước đây.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shellRaw = read('src/components/Shell.tsx');
const globals = read('src/app/globals.css');
// Bỏ chú thích trước khi kiểm tra, để chữ trong chú thích (ví dụ
// nhắc "cấm gradient", "không mx-auto") không bị tính là lớp thật.
const strip = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const shell = strip(shellRaw);
const globalsCode = globals.replace(/\/\*[\s\S]*?\*\//g, '');
const mau3Marker = globals.indexOf('Vòng 35 S1 web-base-web MẪU 3');
// Lớp mẫu 3 thắng khi hiển thị: từ khối khung vòng 35 tới cuối
// tệp (gồm lớp vòng 36), bỏ chú thích trước khi kiểm tra.
const mau3Block = globals
  .slice(mau3Marker)
  .replace(/\/\*[\s\S]*?\*\//g, '');
// Khối :root duy nhất ở đầu tệp (vòng 40 S3b): nơi khai mọi token.
const rootBlock = globalsCode.match(/^:root \{[\s\S]*?^\}/m)?.[0] ?? '';

function tokenHex(name: string): string {
  const match = globalsCode.match(
    new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`),
  );
  if (!match) throw new Error(`Thiếu token ${name}`);
  return match[1].toLowerCase();
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 38 S6 — tương phản mẫu 3, không gradient, full màn hình', () => {
  it('#003087 trên trắng và trắng trên #003087 đều đạt AA', () => {
    const blue = tokenHex('--his-mau3-blue');
    const white = tokenHex('--his-mau3-surface');
    expect(blue).toBe('#003087');
    expect(white).toBe('#ffffff');
    // AA chữ thường: tối thiểu 4,5:1 ở cả hai chiều chữ/nền.
    expect(contrast(blue, white)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(white, blue)).toBeGreaterThanOrEqual(4.5);
    // Shell thật sự dùng cả hai cặp: thanh trên nền xanh chữ
    // trắng; menu/nút/chân trang nền trắng chữ xanh biển đậm.
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toMatch(/bg-white[^"]*text-\[#003087\]/);
    expect(shell).toContain('font-bold text-[#003087]');
  });

  it('không gradient trong Shell và lớp mẫu 3 của globals.css', () => {
    expect(mau3Marker).toBeGreaterThan(0);
    expect(shell).not.toContain('gradient');
    expect(mau3Block).not.toMatch(/(?:linear|radial|conic)-gradient\(/);
    // Token chuyển màu cũ chỉ còn trả màu phẳng một màu: khai một
    // lần trong :root duy nhất, trỏ về token mẫu 3 mà hex đích
    // khóa đúng màu hiệu lực cũ; lớp cuối không khai lại token.
    expect(globalsCode.match(/^:root \{/gm)).toHaveLength(1);
    expect(rootBlock).not.toBe('');
    for (const token of [
      '--his-gradient-primary: var(--his-mau3-blue);',
      '--his-gradient-primary-hover: var(--his-mau3-blue);',
      '--his-gradient-sidebar: var(--his-mau3-blue);',
      '--his-gradient-thead: var(--his-mau3-header-grey);',
      '--his-gradient-page: var(--his-mau3-bg);',
      '--his-mau3-blue: #003087;',
      '--his-mau3-header-grey: #e8edee;',
      '--his-mau3-bg: #f0f4f5;',
    ]) {
      expect(rootBlock).toContain(token);
    }
    expect(mau3Block).not.toContain('--his-gradient-');
    // Khung/nội dung phẳng tường minh, ghi đè lớp legacy.
    expect(mau3Block).toContain('background-color: #003087;');
    expect(mau3Block).toContain('background-image: none;');
  });

  it('nội dung full màn hình: không max-w gom giữa, không mx-auto ở Shell', () => {
    expect(shell).toContain(
      'his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6',
    );
    expect(shell).toContain('his-footer w-full bg-white');
    expect(shell).not.toContain('mx-auto');
    // Không lớp max-w gom nội dung vào giữa; max-w duy nhất được
    // phép là chặn danh mục thả xuống không vượt mép màn hình.
    for (const centered of [
      'max-w-5xl',
      'max-w-6xl',
      'max-w-7xl',
      'max-w-screen',
      'max-w-[1200px]',
      'max-w-[1280px]',
      'max-w-[1440px]',
      'max-w-[1600px]',
    ]) {
      expect(shell, centered).not.toContain(centered);
    }
    expect(shell).not.toMatch(/his-main[^"]*max-w/);
    expect(shell).toContain('max-w-[calc(100vw-2rem)]');
    // Lớp mẫu 3 giữ vùng chứa trải hết chiều ngang.
    expect(mau3Block).toContain('.his-main {');
    expect(mau3Block).toContain('width: 100%;');
    expect(mau3Block).toContain('max-width: none;');
    expect(mau3Block).toContain('margin-inline: 0;');
    expect(mau3Block).not.toContain('margin-inline: auto');
  });
});
