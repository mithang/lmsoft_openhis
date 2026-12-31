import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 2 S5 web-mrqc — hoàn thiện globals.css mẫu 3 trên nền vòng 1:
 * nhuộm nốt utility slate còn sót trong src về một xanh #003087 /
 * trắng / xám mẫu 3 (không màu mới), kèm forced-colors, print,
 * reduced-motion và chống iOS tự phóng to ở cả thiết bị cảm ứng
 * khổ rộng (iPad) chứ không chỉ khổ hẹp.
 * Màu ngữ nghĩa lỗi/cảnh báo trong component giữ nguyên có chủ đích:
 * đổi chúng về xanh sẽ mất tín hiệu lỗi — slice này không đụng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định về màu chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

const MAU3_HEX = new Set([
  '#003087',
  '#ffffff',
  '#fff',
  '#f0f4f5',
  '#e8edee',
  '#d8dde0',
  '#212b32',
  '#4c6272',
  '#768692',
]);

function mediaBlock(query: string): string {
  const start = code.indexOf(query);
  if (start < 0) return '';
  /* Lấy tới dấu đóng khối ở cột 0 đầu tiên sau điểm bắt đầu. */
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

describe('mrqc vòng 2 S5 — globals.css mẫu 3 hoàn thiện', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('nhuộm nốt slate còn sót: chữ 600 phụ, 700–900 chính, viền/chia/vòng/gạch chân theo token', () => {
    expect(code).toMatch(/\.text-slate-600[^{]*\{[^}]*color:\s*var\(--his-mau3-muted\)/);
    expect(code).toMatch(/\.text-slate-700[^{]*\{[^}]*color:\s*var\(--his-mau3-text\)/);
    expect(code).toMatch(/\.text-slate-800[^{]*\{[^}]*color:\s*var\(--his-mau3-text\)/);
    expect(code).toMatch(/\.text-slate-900[^{]*\{[^}]*color:\s*var\(--his-mau3-text\)/);
    expect(code).toMatch(/\.border-slate-100[^{]*\{[^}]*border-color:\s*var\(--his-mau3-border\)/);
    /* divide-* của Tailwind đặt border-color lên phần tử con kề sau. */
    expect(code).toMatch(
      /\.divide-slate-100\s*>\s*:not\(\[hidden\]\)\s*~\s*:not\(\[hidden\]\)\s*\{[^}]*border-color:\s*var\(--his-mau3-border\)/,
    );
    expect(code).toMatch(/\.ring-slate-300[^{]*\{[^}]*--tw-ring-color:\s*var\(--his-mau3-control-border\)/);
    expect(code).toMatch(
      /\.decoration-slate-300[^{]*\{[^}]*text-decoration-color:\s*var\(--his-mau3-control-border\)/,
    );
    expect(code).toMatch(/\.bg-white[^{]*\{[^}]*background-color:\s*var\(--his-mau3-surface\)/);
  });

  it('placeholder đọc được (muted, opacity 1), disabled rõ trạng thái, chạm không chờ double-tap', () => {
    expect(code).toMatch(/::placeholder\s*\{[^}]*color:\s*var\(--his-mau3-muted\)[^}]*opacity:\s*1/);
    expect(code).toMatch(/:disabled[^{]*\{[^}]*cursor:\s*not-allowed/);
    expect(code).toMatch(/touch-action:\s*manipulation/);
  });

  it('iOS/iPad cảm ứng khổ rộng cũng không tự phóng to khi chạm ô nhập', () => {
    const block = mediaBlock('@media (hover: none) and (pointer: coarse)');
    expect(block).toContain("input:not([type='checkbox']):not([type='radio'])");
    expect(block).toContain('select');
    expect(block).toContain('textarea');
    expect(block).toContain('font-size: 16px');
  });

  it('forced-colors: mục đang chọn, disabled, placeholder, link đã xem theo màu hệ thống', () => {
    const block = mediaBlock('@media (forced-colors: active)');
    expect(block).toMatch(/header/);
    expect(block).toMatch(/\bnav\b/);
    expect(block).toMatch(/footer/);
    expect(block).toMatch(/\[aria-current='page'\][^{]*\{[^}]*background:\s*Highlight[^}]*color:\s*HighlightText/);
    expect(block).toMatch(/:disabled[^{]*\{[^}]*color:\s*GrayText/);
    expect(block).toMatch(/::placeholder\s*\{[^}]*color:\s*GrayText/);
    expect(block).toMatch(/a:visited\s*\{[^}]*color:\s*VisitedText/);
    expect(block).toMatch(/accent-color:\s*Highlight/);
    expect(block).toMatch(/\bhr\b[^{]*\{[^}]*border-color:\s*CanvasText/);
  });

  it('reduced-motion: bỏ cả độ trễ chuyển động, không chỉ rút ngắn thời lượng', () => {
    const block = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(block).toContain('animation-delay: 0s !important');
    expect(block).toContain('transition-delay: 0s !important');
  });

  it('print: ẩn điều hướng, chữ chính theo token, không ép in nền, tránh dòng mồ côi', () => {
    const block = code.slice(code.indexOf('@media print'));
    expect(block).toMatch(/\n {2}nav,/);
    expect(block).toMatch(/body\s*\{[^}]*color:\s*var\(--his-mau3-text\)/);
    expect(block).toContain('print-color-adjust: economy');
    expect(block).toMatch(/orphans:\s*3/);
    expect(block).toMatch(/widows:\s*3/);
  });

  it('ngoặc và chú thích cân bằng', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
  });
});
