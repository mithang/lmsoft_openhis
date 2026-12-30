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
 * hàm gradient nào và các token --his-gradient-* cũ chỉ còn trả
 * màu phẳng. Nội dung full màn hình: main/footer trải w-full,
 * không max-w gom giữa, không mx-auto trong Shell.
 *
 * Residual trung thực: các lớp legacy trước vòng 35 trong
 * globals.css vẫn còn khai báo gradient cũ (sidebar/hero/topbar/
 * footer/login/system) nhưng đều bị lớp mẫu 3 cuối tệp ghi đè
 * bằng background-image: none / content: none nên không hiển
 * thị; test này khóa lớp hiển thị thật, không khẳng định cả tệp
 * sạch gradient — dọn lớp legacy là việc của slice CSS riêng.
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
    // Token chuyển màu cũ chỉ còn trả màu phẳng một màu.
    for (const token of [
      '--his-gradient-primary: #003087;',
      '--his-gradient-primary-hover: #003087;',
      '--his-gradient-sidebar: #003087;',
      '--his-gradient-thead: #e8edee;',
      '--his-gradient-page: #f0f4f5;',
    ]) {
      expect(mau3Block).toContain(token);
    }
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
