import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 54 S2 web-base-web — trang chủ/hero/brand (src/app, trừ
 * Shell.tsx và globals.css): tràn chữ, tương phản, full màn hình.
 *
 * Lỗi thật đã sửa: JSX cắt khoảng trắng chứa xuống dòng giữa biểu
 * thức lời chào và câu tiếp theo nên hero hiện dính
 * "cơ sở.Danh mục"; nay có khoảng trắng tường minh {' '}. Tên
 * người dùng dài không khoảng trắng, huy hiệu trạng thái, huy
 * hiệu/thẻ trang giới thiệu thêm break-words + min-w-0/max-w-full
 * chống tràn/clip trên màn hình hẹp và khi phóng to.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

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

describe('vòng 54 S2 — trang chủ/hero/brand web-base-web', () => {
  const home = read('src/app/page.tsx');
  const about = read('src/app/gioi-thieu/page.tsx');
  const layout = read('src/app/layout.tsx');
  const manifest = read('src/app/manifest.ts');
  const icon = read('src/app/icon.svg');

  it('hero không dính chữ sau lời chào, tên dài không tràn', () => {
    expect(home).toContain(")}{' '}");
    expect(home).not.toMatch(/\)\}\s*\n\s*Danh mục điều hướng/);
    expect(home).toContain(
      'className="mt-2 w-full max-w-none break-words text-sm leading-relaxed text-[#42525E]"',
    );
    expect(home).toContain('<strong className="break-words text-[#1F2A33]">');
    expect(home).toContain(
      'className="mt-4 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm', // vòng 73 S2: hết chip co cụm
    );
    expect(home).toContain(
      '<span className="mt-1 block break-words text-xs font-medium text-[#003087]">',
    );
  });

  it('trang giới thiệu: huy hiệu, thẻ và ghi chú chống tràn chữ', () => {
    expect(about).toContain('max-w-full items-center gap-2 break-words rounded-sm');
    // Vòng 73 S2: 3 mục điểm chính hết chip, thành hàng hết ngang max-w-none;
    // nhãn eyebrow còn lại là max-w-full duy nhất.
    expect(about.match(/max-w-full items-center gap-2 break-words/g)).toHaveLength(1);
    expect(about.match(/max-w-none items-center gap-2 break-words/g)).toHaveLength(3);
    expect(about).toContain('className="min-w-0 rounded-sm border border-[#D0D7DE] border-t-2');
    expect(about).toContain('className="mt-4 break-words text-lg font-bold');
    expect(about).toContain('className="mt-2 break-words text-[15px] leading-7');
    expect(about).toContain('<span className="min-w-0 break-words">');
  });

  it('full màn hình: không gom giữa, không giới hạn cột nội dung', () => {
    for (const src of [home, about]) {
      expect(src).not.toMatch(/\bmx-auto\b/);
      expect(src).not.toMatch(/\bmax-w-(?:sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
      expect(src).toContain('w-full max-w-none');
      expect(src).not.toMatch(/gradient/i);
    }
    expect(layout).toContain('className="min-h-screen w-full bg-white bg-none text-[#212b32]"');
  });

  it('tương phản hero/brand đạt AA trên nền trắng, một xanh duy nhất', () => {
    // Chữ thường ≥ 4,5:1; viền điều khiển #768692 ≥ 3:1 (phi chữ).
    for (const fg of ['003087', '1f2a33', '42525e', '5a6b76', 'b91c1c', '212b32']) {
      expect(contrast(fg, 'ffffff'), fg).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('5a6b76', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    // Thương hiệu đồng bộ mẫu 3: xanh biển đậm + trắng.
    expect(manifest).toContain("theme_color: '#003087'");
    expect(manifest).toContain("background_color: '#FFFFFF'");
    expect(icon).toContain('fill="#003087"');
    expect(icon).toContain('fill="#FFFFFF"');
    expect(layout).toContain("themeColor: '#003087'");
  });
});
