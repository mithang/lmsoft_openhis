import { describe, expect, it } from 'vitest';
import { tokens } from './tokens.js';

/** Tương phản text trên nền trắng phải >= 4.5:1 (WCAG AA) — kiểm tra bằng công thức sRGB. */
function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
}
function contrast(fg: string, bg = '#ffffff'): number {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('design tokens', () => {
  it('màu chữ chính đạt tương phản >= 4.5:1 trên nền trắng', () => {
    for (const [name, hex] of Object.entries(tokens.colors.text)) {
      if (name === 'inverse') continue;
      expect(contrast(hex), `${name} ${hex}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('màu trạng thái (fg) đạt tương phản >= 4.5:1 trên nền trắng', () => {
    for (const [name, s] of Object.entries(tokens.colors.status)) {
      expect(contrast(s.fg), `status.${name}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('touch target tối thiểu 44px', () => {
    expect(tokens.touchTarget.min).toBe(44);
  });
});
